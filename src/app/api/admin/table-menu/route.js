import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

async function getProfilesFromDb() {
  try {
    const rows = await prisma.personalizeProfile.findMany({
      orderBy: { updatedAt: 'desc' }
    });
    return rows.map((row) => {
      let parsed = {};
      try {
        parsed = JSON.parse(row.payload || '{}');
      } catch {}
      return {
        ...parsed,
        id: row.id,
        dbLeadId: row.leadId || parsed.dbLeadId || null,
        phone: row.phone || parsed.phone || '',
        partyTitle: row.partyTitle || parsed.partyTitle || 'Lễ Thành Hôn',
        groomName: row.groomName || parsed.groomName || '',
        brideName: row.brideName || parsed.brideName || '',
        eventDate: row.eventDate || parsed.eventDate || '',
      };
    });
  } catch (e) {
    console.error('Error loading personalize profiles:', e);
    return [];
  }
}

const noCacheHeaders = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0'
};

// GET /api/admin/table-menu?leadId=...
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const leadId = searchParams.get('leadId');

    if (!leadId) {
      return NextResponse.json({ error: 'leadId là bắt buộc' }, { status: 400, headers: noCacheHeaders });
    }

    // 1. Fetch lead by ID or by internalNotes / phone matching leadId
    let lead = await prisma.lead.findUnique({
      where: { id: leadId },
      include: {
        proposals: { orderBy: { version: 'desc' }, take: 1 },
        tableMenus: { orderBy: { updatedAt: 'desc' }, take: 1 }
      }
    });

    if (!lead) {
      const cleanP = leadId.replace(/[^0-9]/g, '');
      const searchConditions = [
        { internalNotes: { contains: leadId } }
      ];
      if (cleanP.length >= 8) searchConditions.push({ phone: { contains: cleanP } });

      const matches = await prisma.lead.findMany({
        where: { OR: searchConditions },
        include: {
          proposals: { orderBy: { version: 'desc' }, take: 1 },
          tableMenus: { orderBy: { updatedAt: 'desc' }, take: 1 }
        },
        take: 1
      });
      if (matches.length > 0) lead = matches[0];
    }

    // Direct profile extraction from lead.internalNotes if available
    let profileFromLead = null;
    if (lead?.internalNotes && lead.internalNotes.includes('[PERSONALIZE_PROFILE]')) {
      try {
        const match = lead.internalNotes.match(/\[PERSONALIZE_PROFILE\]([\s\S]*)/);
        if (match && match[1]) {
          profileFromLead = JSON.parse(match[1].trim());
        }
      } catch (e) {}
    }

    // 2. Fetch profile from DB / cache store
    const profiles = await getProfilesFromDb();
    const cleanLId = leadId.replace(/[^0-9]/g, '');
    const foundProfile = profileFromLead || profiles.find(p => (
      p.id === leadId ||
      p.dbLeadId === leadId ||
      (lead && (p.id === lead.id || p.dbLeadId === lead.id)) ||
      (cleanLId && cleanLId.length >= 8 && p.phone && p.phone.replace(/[^0-9]/g, '') === cleanLId)
    ));

    const savedMenu = lead?.tableMenus?.[0] || null;
    const latestProposal = lead?.proposals?.[0];

    // Format event date
    let formattedDate = '';
    if (latestProposal?.eventDate) {
      formattedDate = new Date(latestProposal.eventDate).toLocaleDateString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });
    }

    const splitText = (txt) => txt ? txt.split('\n').map(s => s.trim()).filter(Boolean) : [];
    const safeParseArray = (jsonStr) => {
      try {
        const parsed = JSON.parse(jsonStr || '[]');
        return Array.isArray(parsed) ? parsed : [];
      } catch (e) {
        return [];
      }
    };

    const savedKhaiVi = safeParseArray(savedMenu?.khaiVi);
    const savedMonChinh = safeParseArray(savedMenu?.monChinh);
    const savedTrangMieng = safeParseArray(savedMenu?.trangMieng);
    const savedDoUong = safeParseArray(savedMenu?.doUong);

    const profileKhaiVi = foundProfile ? splitText(foundProfile.khaiViText) : [];
    const profileMonChinh = foundProfile ? splitText(foundProfile.monChinhText) : [];
    const profileTrangMieng = foundProfile ? splitText(foundProfile.trangMiengText) : [];
    const profileDoUong = foundProfile ? splitText(foundProfile.doUongText) : [];

    const brideGroomFinal = savedMenu?.brideGroomNames
      || (foundProfile?.groomName && foundProfile?.brideName ? `${foundProfile.groomName} & ${foundProfile.brideName}` : null)
      || lead?.brideGroomNames
      || lead?.name
      || 'Chú Rể & Cô Dâu';

    const responseData = {
      leadId: lead?.id || leadId,
      code: lead?.code || 'GP-PROFILE',
      name: lead?.name || foundProfile?.partyTitle || 'Khách Đặt Tiệc',
      brideGroomNames: brideGroomFinal,
      eventDate: savedMenu?.eventDate || foundProfile?.eventDate || formattedDate || '',
      title: savedMenu?.title || foundProfile?.partyTitle || 'Lễ Thành Hôn',
      khaiVi: savedKhaiVi.length > 0 ? savedKhaiVi : profileKhaiVi,
      monChinh: savedMonChinh.length > 0 ? savedMonChinh : profileMonChinh,
      trangMieng: savedTrangMieng.length > 0 ? savedTrangMieng : profileTrangMieng,
      doUong: savedDoUong.length > 0 ? savedDoUong : profileDoUong,
      footerText: savedMenu?.footerText || 'Chúc Quý Khách Ngon Miệng!',
      notes: savedMenu?.notes || '',
      updatedAt: savedMenu?.updatedAt || null
    };

    return NextResponse.json(responseData, { headers: noCacheHeaders });

  } catch (error) {
    console.error('Error fetching table menu:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500, headers: noCacheHeaders });
  }
}

// POST /api/admin/table-menu
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (session && session.user?.role === 'MEMBER') {
      return NextResponse.json({ error: 'Tài khoản Kỹ Thuật không có quyền sửa thực đơn!' }, { status: 403, headers: noCacheHeaders });
    }

    const body = await request.json();
    const { leadId, title, brideGroomNames, eventDate, khaiVi, monChinh, trangMieng, doUong, footerText, notes } = body;

    if (!leadId) {
      return NextResponse.json({ error: 'leadId là bắt buộc' }, { status: 400, headers: noCacheHeaders });
    }

    const khaiViJson = JSON.stringify(Array.isArray(khaiVi) ? khaiVi : []);
    const monChinhJson = JSON.stringify(Array.isArray(monChinh) ? monChinh : []);
    const trangMiengJson = JSON.stringify(Array.isArray(trangMieng) ? trangMieng : []);
    const doUongJson = JSON.stringify(Array.isArray(doUong) ? doUong : []);

    let targetLeadId = leadId;

    // Check if leadId exists as DB ID or matching lead
    let lead = await prisma.lead.findUnique({ where: { id: leadId } });
    if (!lead) {
      const isPhoneLike = /^[0-9+ ]{8,15}$/.test(leadId.trim());
      const searchConditions = [{ internalNotes: { contains: leadId } }];
      if (isPhoneLike) {
        const cleanP = leadId.replace(/[^0-9]/g, '');
        if (cleanP.length >= 8) searchConditions.push({ phone: { contains: cleanP } });
      }

      const matches = await prisma.lead.findMany({ where: { OR: searchConditions }, take: 1 });
      if (matches.length > 0) {
        lead = matches[0];
        targetLeadId = lead.id;
      }
    }

    // Auto-create Lead record if it does not exist in DB to satisfy Foreign Key Constraint
    if (!lead) {
      const isVuQuy = (title || '').toLowerCase().includes('vu quy');
      const bgParts = (brideGroomNames || '').split(/&|và|\+/);
      const groomName = isVuQuy ? (bgParts[1] || '').trim() : (bgParts[0] || '').trim();
      const brideName = isVuQuy ? (bgParts[0] || '').trim() : (bgParts[1] || '').trim();

      const profileObj = {
        id: leadId,
        partyTitle: title || 'Lễ Thành Hôn',
        groomName,
        brideName,
        eventDate: eventDate || '',
        khaiViText: (Array.isArray(khaiVi) ? khaiVi : []).join('\n'),
        monChinhText: (Array.isArray(monChinh) ? monChinh : []).join('\n'),
        trangMiengText: (Array.isArray(trangMieng) ? trangMieng : []).join('\n'),
        doUongText: (Array.isArray(doUong) ? doUong : []).join('\n'),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      const code = `GP-${Date.now().toString().slice(-6)}-${Math.floor(1000 + Math.random() * 9000)}`;
      lead = await prisma.lead.create({
        data: {
          code,
          name: `${title || 'Lễ Thành Hôn'} (${brideGroomNames})`,
          phone: '0000000000',
          brideGroomNames: brideGroomNames || '',
          notes: title || 'Lễ Thành Hôn',
          internalNotes: `[PERSONALIZE_PROFILE] ${JSON.stringify(profileObj)}`
        }
      });
      targetLeadId = lead.id;
    }

    const existingMenu = await prisma.tableMenu.findFirst({
      where: { leadId: targetLeadId }
    });

    const menuData = {
      title: title || 'Lễ Thành Hôn',
      brideGroomNames: brideGroomNames || '',
      eventDate: eventDate || '',
      khaiVi: khaiViJson,
      monChinh: monChinhJson,
      trangMieng: trangMiengJson,
      doUong: doUongJson,
      footerText: footerText || 'Chúc Quý Khách Ngon Miệng!',
      notes: notes || ''
    };

    let saved;
    if (existingMenu) {
      saved = await prisma.tableMenu.update({
        where: { id: existingMenu.id },
        data: menuData
      });
    } else {
      saved = await prisma.tableMenu.create({
        data: {
          leadId: targetLeadId,
          ...menuData
        }
      });
    }

    // Also sync to personalizeProfile in PostgreSQL if linked
    try {
      const prof = await prisma.personalizeProfile.findFirst({
        where: { OR: [{ leadId: targetLeadId }, { id: leadId }] }
      });
      if (prof) {
        let payloadObj = {};
        try { payloadObj = JSON.parse(prof.payload || '{}'); } catch {}
        payloadObj.khaiViText = (Array.isArray(khaiVi) ? khaiVi : []).join('\n');
        payloadObj.monChinhText = (Array.isArray(monChinh) ? monChinh : []).join('\n');
        payloadObj.trangMiengText = (Array.isArray(trangMieng) ? trangMieng : []).join('\n');
        payloadObj.doUongText = (Array.isArray(doUong) ? doUong : []).join('\n');
        payloadObj.partyTitle = title || payloadObj.partyTitle;
        await prisma.personalizeProfile.update({
          where: { id: prof.id },
          data: {
            partyTitle: title || prof.partyTitle,
            payload: JSON.stringify(payloadObj)
          }
        });
      }
    } catch (e) {}

    return NextResponse.json({ success: true, data: saved }, { headers: noCacheHeaders });

  } catch (error) {
    console.error('Error saving table menu:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500, headers: noCacheHeaders });
  }
}

