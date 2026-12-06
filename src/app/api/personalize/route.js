import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth-options';
import { randomUUID } from 'crypto';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function mapDbRowToProfile(row) {
  let parsed = {};
  try {
    parsed = JSON.parse(row.payload || '{}');
  } catch {
    parsed = {};
  }
  return {
    ...parsed,
    id: row.id,
    dbLeadId: row.leadId || parsed.dbLeadId || null,
    phone: row.phone || parsed.phone || '',
    partyTitle: row.partyTitle || parsed.partyTitle || 'Lễ Thành Hôn',
    groomName: row.groomName || parsed.groomName || '',
    brideName: row.brideName || parsed.brideName || '',
    eventDate: row.eventDate || parsed.eventDate || '',
    eventTime: row.eventTime || parsed.eventTime || '11:00 AM',
    floorId: row.venueFloor || parsed.floorId || 'FLOOR_3',
    driveLink: row.driveLink ?? parsed.driveLink ?? '',
    ledTemplateId: row.ledTemplate || parsed.ledTemplateId || 'led-video-sao-roi',
    ledFont: row.ledFont || parsed.ledFont || 'ballet',
    createdAt: row.createdAt ? row.createdAt.toISOString() : parsed.createdAt,
    updatedAt: row.updatedAt ? row.updatedAt.toISOString() : parsed.updatedAt,
  };
}

async function cleanExpiredProfiles() {
  const now = new Date();
  const todayMs = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

  const rows = await prisma.personalizeProfile.findMany({
    orderBy: { updatedAt: 'desc' },
  });

  const activeRows = [];
  const expiredIds = [];

  for (const row of rows) {
    if (!row.eventDate) {
      activeRows.push(row);
      continue;
    }
    const evTime = new Date(row.eventDate).getTime();
    if (!isNaN(evTime) && todayMs - evTime > SEVEN_DAYS_MS) {
      expiredIds.push(row.id);
    } else {
      activeRows.push(row);
    }
  }

  if (expiredIds.length > 0) {
    await prisma.personalizeProfile.deleteMany({
      where: { id: { in: expiredIds } },
    });
  }

  return activeRows.map(mapDbRowToProfile);
}

async function syncLeadAndTableMenu(profileData) {
  try {
    const cleanPhone = (profileData.phone || '').replace(/[^0-9]/g, '');
    let existingLead = null;

    if (profileData.dbLeadId) {
      existingLead = await prisma.lead.findUnique({ where: { id: profileData.dbLeadId } });
    }
    if (!existingLead && cleanPhone.length >= 8) {
      existingLead = await prisma.lead.findFirst({
        where: { phone: { contains: cleanPhone } },
      });
    }

    const isVuQuy = (profileData.partyTitle || '').toLowerCase().includes('vu quy');
    const bgNamesFormatted = isVuQuy
      ? `${profileData.brideName || ''} & ${profileData.groomName || ''}`
      : `${profileData.groomName || ''} & ${profileData.brideName || ''}`;

    let targetLead = null;
    if (existingLead) {
      targetLead = await prisma.lead.update({
        where: { id: existingLead.id },
        data: {
          name: `${profileData.partyTitle} (${bgNamesFormatted})`,
          phone: profileData.phone || existingLead.phone,
          brideGroomNames: bgNamesFormatted,
          notes: profileData.partyTitle,
        },
      });
    } else {
      const code = `GP-${Date.now().toString().slice(-6)}-${Math.floor(1000 + Math.random() * 9000)}`;
      targetLead = await prisma.lead.create({
        data: {
          code,
          linkToken: randomUUID(),
          name: `${profileData.partyTitle} (${bgNamesFormatted})`,
          phone: profileData.phone || '0000000000',
          brideGroomNames: bgNamesFormatted,
          notes: profileData.partyTitle,
        },
      });
    }

    if (
      targetLead &&
      (profileData.khaiViText !== undefined ||
        profileData.monChinhText !== undefined ||
        profileData.doUongText !== undefined ||
        profileData.trangMiengText !== undefined)
    ) {
      const splitArr = (txt) => (txt ? txt.split('\n').map((s) => s.trim()).filter(Boolean) : []);
      const jsonStr = (txt) => JSON.stringify(splitArr(txt));

      const existingMenu = await prisma.tableMenu.findFirst({
        where: { leadId: targetLead.id },
      });

      const menuData = {
        title: profileData.partyTitle || 'WEDDING MENU',
        brideGroomNames: `${profileData.groomName} & ${profileData.brideName}`,
        eventDate: profileData.eventDate || '',
        khaiVi: jsonStr(profileData.khaiViText),
        monChinh: jsonStr(profileData.monChinhText),
        trangMieng: jsonStr(profileData.trangMiengText),
        doUong: jsonStr(profileData.doUongText),
        footerText: 'Chúc Quý Khách Ngon Miệng!',
        notes: profileData.customNotes || '',
      };

      if (existingMenu) {
        await prisma.tableMenu.update({ where: { id: existingMenu.id }, data: menuData });
      } else {
        await prisma.tableMenu.create({ data: { leadId: targetLead.id, ...menuData } });
      }
    }

    return targetLead?.id || null;
  } catch (err) {
    console.error('Error syncing Lead/TableMenu for personalize profile:', err);
    return profileData.dbLeadId || null;
  }
}

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const phone = searchParams.get('phone');
    const profiles = await cleanExpiredProfiles();

    if (phone) {
      const cleanPhone = phone.replace(/[^0-9]/g, '');
      if (cleanPhone.length >= 8) {
        const found = profiles.find((p) => p.phone && p.phone.replace(/[^0-9]/g, '') === cleanPhone);
        if (found) {
          return NextResponse.json(
            { success: true, profile: found },
            { headers: { 'Cache-Control': 'no-store, max-age=0' } }
          );
        }
      }
      return NextResponse.json(
        { success: false, message: 'Chưa có hồ sơ nào với SĐT này' },
        { headers: { 'Cache-Control': 'no-store, max-age=0' } }
      );
    }

    return NextResponse.json(
      { success: true, profiles },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    );
  } catch (error) {
    console.error('GET /api/personalize error:', error);
    return NextResponse.json({ success: false, profiles: [] }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const body = await req.json();
    const {
      id,
      partyTitle,
      groomName,
      brideName,
      phone,
      eventDate,
      eventTime,
      floorId,
      driveLink,
      ledStatus,
      musicStatus,
      ledTemplateId,
      ledBgVideo,
      ledFont,
      ledBrideGroomFontSize,
      ledTitleFontSize,
      ledDateFontSize,
      showRings,
      selectedMusic,
      youtubeLinks,
      customNotes,
      khaiViText,
      monChinhText,
      trangMiengText,
      doUongText,
    } = body;

    const cleanInputPhone = (phone || '').replace(/[^0-9]/g, '');

    let existingRow = null;
    if (id) {
      existingRow = await prisma.personalizeProfile.findUnique({ where: { id } });
    }
    if (!existingRow && cleanInputPhone.length >= 8) {
      existingRow = await prisma.personalizeProfile.findFirst({
        where: { phone: { contains: cleanInputPhone } },
      });
    }

    const old = existingRow ? mapDbRowToProfile(existingRow) : {};
    const venueName =
      (floorId || old.floorId) === 'FLOOR_1'
        ? 'Tầng 1'
        : (floorId || old.floorId) === 'FLOOR_2'
        ? 'Tầng 2'
        : (floorId || old.floorId) === 'FLOOR_4'
        ? 'Tầng 4'
        : 'Tầng 3';

    const profileData = {
      ...old,
      partyTitle: partyTitle || old.partyTitle || `LỄ THÀNH HÔN ${groomName || ''} & ${brideName || ''}`.trim(),
      groomName: groomName || old.groomName || '',
      brideName: brideName || old.brideName || '',
      phone: phone || old.phone || '',
      eventDate: eventDate || old.eventDate || new Date().toISOString().split('T')[0],
      eventTime: eventTime || old.eventTime || '11:00 AM',
      floorId: floorId || old.floorId || 'FLOOR_3',
      venueName,
      driveLink: driveLink !== undefined && driveLink !== '' ? driveLink : old.driveLink || '',
      ledStatus: ledStatus || old.ledStatus || 'Tự động tạo phông LED mặc định',
      ledTemplateId:
        ledTemplateId && ledTemplateId !== 'led-cosmic-milkyway'
          ? ledTemplateId
          : old.ledTemplateId && old.ledTemplateId !== 'led-cosmic-milkyway'
          ? old.ledTemplateId
          : 'led-video-sao-roi',
      ledBgVideo: ledBgVideo !== undefined ? ledBgVideo : old.ledBgVideo || '',
      ledFont: ledFont || old.ledFont || 'ballet',
      ledBrideGroomFontSize: ledBrideGroomFontSize ?? old.ledBrideGroomFontSize ?? 59,
      ledTitleFontSize: ledTitleFontSize ?? old.ledTitleFontSize ?? 32,
      ledDateFontSize: ledDateFontSize ?? old.ledDateFontSize ?? 24,
      showRings: showRings !== undefined ? showRings : old.showRings ?? false,
      musicStatus:
        musicStatus ||
        old.musicStatus ||
        (selectedMusic && selectedMusic.length > 0 ? 'Đã chọn danh sách nhạc' : 'Không có yêu cầu gì'),
      selectedMusic:
        Array.isArray(selectedMusic) && selectedMusic.length > 0 ? selectedMusic : old.selectedMusic || [],
      youtubeLinks:
        youtubeLinks && typeof youtubeLinks === 'object' && Object.values(youtubeLinks).some(Boolean)
          ? youtubeLinks
          : old.youtubeLinks || {},
      customNotes: customNotes ? customNotes : old.customNotes || '',
      khaiViText: khaiViText ? khaiViText : old.khaiViText || '',
      monChinhText: monChinhText ? monChinhText : old.monChinhText || '',
      trangMiengText: trangMiengText ? trangMiengText : old.trangMiengText || '',
      doUongText: doUongText ? doUongText : old.doUongText || '',
    };

    const leadId = await syncLeadAndTableMenu(profileData);
    profileData.dbLeadId = leadId;

    const dbPayload = {
      leadId,
      phone: cleanInputPhone || profileData.phone,
      partyTitle: profileData.partyTitle,
      groomName: profileData.groomName,
      brideName: profileData.brideName,
      eventDate: profileData.eventDate,
      eventTime: profileData.eventTime,
      venueFloor: profileData.floorId,
      driveLink: profileData.driveLink,
      ledTemplate: profileData.ledTemplateId,
      ledFont: profileData.ledFont,
      musicSelections: JSON.stringify({
        selectedMusic: profileData.selectedMusic,
        youtubeLinks: profileData.youtubeLinks,
      }),
      payload: JSON.stringify(profileData),
    };

    const saved = existingRow
      ? await prisma.personalizeProfile.update({ where: { id: existingRow.id }, data: dbPayload })
      : await prisma.personalizeProfile.create({ data: dbPayload });

    return NextResponse.json({
      success: true,
      profile: mapDbRowToProfile(saved),
      message: 'Đã lưu cấu hình tiệc cưới thành công vào Database!',
    });
  } catch (error) {
    console.error('Error saving personalization profile:', error);
    return NextResponse.json({ success: false, message: 'Có lỗi xảy ra khi lưu cấu hình' }, { status: 500 });
  }
}

export async function PUT(req) {
  try {
    const session = await getServerSession(authOptions);
    if (session && session.user.role === 'MEMBER') {
      return NextResponse.json(
        { success: false, message: 'Tài khoản Kỹ Thuật không có quyền sửa bản ghi!' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { id, ...updates } = body;
    if (!id) {
      return NextResponse.json({ success: false, message: 'Thiếu ID hồ sơ' }, { status: 400 });
    }

    const existing = await prisma.personalizeProfile.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ success: false, message: 'Không tìm thấy hồ sơ' }, { status: 404 });
    }

    const merged = { ...mapDbRowToProfile(existing), ...updates };
    const leadId = await syncLeadAndTableMenu(merged);
    merged.dbLeadId = leadId;

    const updated = await prisma.personalizeProfile.update({
      where: { id },
      data: {
        leadId,
        phone: (merged.phone || '').replace(/[^0-9]/g, '') || merged.phone,
        partyTitle: merged.partyTitle,
        groomName: merged.groomName,
        brideName: merged.brideName,
        eventDate: merged.eventDate,
        eventTime: merged.eventTime,
        venueFloor: merged.floorId,
        driveLink: merged.driveLink,
        ledTemplate: merged.ledTemplateId,
        ledFont: merged.ledFont,
        musicSelections: JSON.stringify({
          selectedMusic: merged.selectedMusic || [],
          youtubeLinks: merged.youtubeLinks || {},
        }),
        payload: JSON.stringify(merged),
      },
    });

    return NextResponse.json({
      success: true,
      profile: mapDbRowToProfile(updated),
      message: 'Đã cập nhật hồ sơ thành công!',
    });
  } catch (e) {
    console.error('Error updating profile:', e);
    return NextResponse.json({ success: false, message: 'Lỗi server' }, { status: 500 });
  }
}

export async function DELETE(req) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ success: false, message: 'Chưa đăng nhập' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ success: false, message: 'Thiếu ID hồ sơ cần xóa' }, { status: 400 });
    }

    const target = await prisma.personalizeProfile.findUnique({ where: { id } });
    if (target) {
      await prisma.personalizeProfile.delete({ where: { id } });
    }

    return NextResponse.json({ success: true, message: 'Đã xóa hồ sơ thành công!' });
  } catch (e) {
    console.error('Error deleting profile:', e);
    return NextResponse.json({ success: false, message: 'Lỗi server' }, { status: 500 });
  }
}
