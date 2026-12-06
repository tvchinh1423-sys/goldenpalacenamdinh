import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import prisma from '@/lib/prisma';
import { authOptions } from '@/lib/auth-options';
import { syncVenuePricingsWithPromo } from '@/lib/venue-sync';
import { mergeStudioConfig } from '@/lib/print-studio-defaults';

function parsePriceNumeric(label, fallback = 0) {
  const raw = String(label || '');
  if (raw.toLowerCase().includes('liên hệ')) return 0;
  const str = raw.replace(/\./g, '').replace(/,/g, '');
  const m = str.match(/\d+/);
  return m ? Number(m[0]) : Number(fallback) || 0;
}

function fmtDot(n) {
  return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export async function POST(req) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
    }
    if (session.user?.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Chỉ tài khoản ADMIN mới có quyền lưu đồng bộ toàn hệ thống' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const {
      venues = [],
      addOns = [],
      deletedAddOnIds = [],
      setMenus = [],
      drinks = [],
      corkageFees = [],
      deletedBeverageIds = [],
      siteConfig = null,
      printStudioConfig = null,
    } = body || {};

    let venueCount = 0;
    let addonCount = 0;
    let menuCount = 0;
    let bevCount = 0;
    let configSynced = false;
    let studioSynced = false;

    // 1. Venues (Tầng 2, Tầng 3, Tầng 4 - tuyệt đối tuần tự cho Supabase connection_limit=1)
    for (const v of venues) {
      if (!v?.id) continue;
      const existingVenue = await prisma.venue.findUnique({
        where: { id: v.id },
        select: {
          slug: true,
          isWeddingVenue: true,
          minGuests: true,
          maxGuests: true,
          fixedPackagePromoPrice: true,
        },
      });
      if (!existingVenue) continue;

      const normalizedItems = (Array.isArray(v.fixedPackageItems) ? v.fixedPackageItems : [])
        .filter((it) => String(it?.name || '').trim().length > 0)
        .map((it) => {
          const qty = Number(it.qty) || 0;
          const unitPrice = Number(it.unitPrice) || 0;
          const totalPrice = qty * unitPrice;
          return {
            name: String(it.name || '').trim(),
            unit: String(it.unit || 'Bộ').trim(),
            qty,
            unitPrice,
            totalPrice,
          };
        });

      const computedListedTotal = normalizedItems.reduce(
        (sum, it) => sum + (Number(it.totalPrice) || 0),
        0
      );
      const nextPromo = Number(v.fixedPackagePromoPrice) || 0;
      const nextMin = Number(v.minGuests) || 0;
      const nextMax = Number(v.maxGuests) || 0;
      const discountPct =
        computedListedTotal > nextPromo && computedListedTotal > 0
          ? Math.round(((computedListedTotal - nextPromo) / computedListedTotal) * 100)
          : 0;
      const discountNote =
        v.fixedPackageDiscountNote !== undefined && String(v.fixedPackageDiscountNote).trim()
          ? String(v.fixedPackageDiscountNote).trim()
          : discountPct > 0
          ? `Ưu đãi áp dụng (giảm ${discountPct}%)`
          : 'Giá trị ưu đãi áp dụng';

      await prisma.venue.update({
        where: { id: v.id },
        data: {
          name: String(v.name || '').trim(),
          ...(v.floorTag !== undefined ? { floorTag: String(v.floorTag || '').trim() } : {}),
          minGuests: nextMin,
          maxGuests: nextMax,
          images: JSON.stringify(Array.isArray(v.images) ? v.images : []),
          fixedPackageName: String(v.fixedPackageName || ''),
          fixedPackageItems: JSON.stringify(normalizedItems),
          fixedPackageListedTotal: computedListedTotal,
          fixedPackagePromoPrice: nextPromo,
          fixedPackageDiscountNote: discountNote,
        },
      });

      if (existingVenue.isWeddingVenue !== false && existingVenue.slug !== 'phong-vip') {
        await syncVenuePricingsWithPromo(
          prisma,
          v.id,
          existingVenue,
          nextPromo,
          nextMin,
          nextMax
        );
      }
      venueCount++;
    }

    // 2. AddOnService (Xóa + Thêm mới + Cập nhật)
    if (Array.isArray(deletedAddOnIds) && deletedAddOnIds.length > 0) {
      const validIds = deletedAddOnIds.filter((id) => id && !String(id).startsWith('new-'));
      if (validIds.length > 0) {
        await prisma.addOnService.deleteMany({
          where: { id: { in: validIds } },
        });
      }
    }

    for (let idx = 0; idx < addOns.length; idx++) {
      const a = addOns[idx];
      const cleanName = String(a?.name || '').trim();
      if (!a || !cleanName) continue;
      const nextPriceLabel = String(a.priceLabel || 'Liên hệ').trim();
      const numericPrice = parsePriceNumeric(nextPriceLabel, a.price);

      if (String(a.id || '').startsWith('new-')) {
        await prisma.addOnService.create({
          data: {
            name: cleanName,
            category: String(a.category || 'Phụ kiện nâng cao'),
            price: numericPrice,
            unit: String(a.unit || 'lần'),
            priceLabel: nextPriceLabel,
            description: String(a.description || nextPriceLabel),
            isAvailable: true,
            status: 'PUBLISHED',
            displayOrder: idx + 1,
          },
        });
        addonCount++;
        continue;
      }

      const existingAddon = await prisma.addOnService.findUnique({
        where: { id: a.id },
        select: { priceLabel: true, description: true },
      });
      if (!existingAddon) continue;

      const oldDesc = String(existingAddon.description || '').trim();
      const oldLabel = String(existingAddon.priceLabel || '').trim();
      const incomingDesc = String(a.description || '').trim();
      const nextDesc =
        !oldDesc || oldDesc === oldLabel || oldDesc === incomingDesc
          ? nextPriceLabel || incomingDesc
          : incomingDesc || oldDesc;

      await prisma.addOnService.update({
        where: { id: a.id },
        data: {
          name: cleanName,
          priceLabel: nextPriceLabel,
          price: numericPrice,
          description: nextDesc,
        },
      });
      addonCount++;
    }

    // 3. MenuCombo (18 Set Menu SET_TIEC dùng chung)
    for (const m of setMenus) {
      if (!m?.id) continue;
      const est = Number(m.estimatedPrice ?? m.pricePerGuest) || 0;
      const cleanedDishes = (Array.isArray(m.dishes) ? m.dishes : [])
        .map((d) =>
          typeof d === 'string'
            ? { name: d.trim(), type: 'Món chính' }
            : { name: String(d?.name || '').trim(), type: d?.type || 'Món chính' }
        )
        .filter((d) => d.name.length > 0);

      await prisma.menuCombo.update({
        where: { id: m.id },
        data: {
          name: String(m.name || '').trim(),
          estimatedPrice: est,
          priceLabel: `${fmtDot(est)} VNĐ / 1 KHÁCH`,
          dishes: JSON.stringify(cleanedDishes),
        },
      });
      menuCount++;
    }

    // 4. BeverageItem (Xóa + Thêm mới + Cập nhật Đồ uống & Phí mang vào)
    if (Array.isArray(deletedBeverageIds) && deletedBeverageIds.length > 0) {
      const validIds = deletedBeverageIds.filter((id) => id && !String(id).startsWith('new-'));
      if (validIds.length > 0) {
        await prisma.beverageItem.deleteMany({
          where: { id: { in: validIds } },
        });
      }
    }

    const allBevRows = [
      ...drinks.map((d, i) => ({ ...d, _isCorkage: false, _order: i + 1 })),
      ...corkageFees.map((f, i) => ({ ...f, _isCorkage: true, _order: i + 1 })),
    ];

    for (const b of allBevRows) {
      const cleanName = String(b?.name || '').trim();
      if (!b || !cleanName) continue;
      const nextPriceLabel = String(b.priceLabel || 'Liên hệ').trim();
      const numericPrice = parsePriceNumeric(nextPriceLabel, b.price);

      if (String(b.id || '').startsWith('new-')) {
        await prisma.beverageItem.create({
          data: {
            name: cleanName,
            category: b._isCorkage ? 'Phí mang vào' : String(b.category || 'Nước lọc & Nước ngọt'),
            price: numericPrice,
            unit: String(b.unit || (b._isCorkage ? 'người' : 'lon')),
            priceLabel: nextPriceLabel,
            isCorkageFee: Boolean(b._isCorkage),
            status: 'PUBLISHED',
            displayOrder: b._order,
          },
        });
        bevCount++;
        continue;
      }

      await prisma.beverageItem.update({
        where: { id: b.id },
        data: {
          name: cleanName,
          priceLabel: nextPriceLabel,
          price: numericPrice,
        },
      });
      bevCount++;
    }

    // 5. SiteConfig (Nhóm E: Thời gian áp dụng, Địa chỉ, Hotline, VAT, Ghi chú)
    if (siteConfig && typeof siteConfig === 'object') {
      const hotlineVal = String(siteConfig.hotline || '02286 595959').trim();
      const hotlineDisp = String(siteConfig.hotlineDisplay || hotlineVal).trim();
      const addressVal = String(
        siteConfig.address || '98 Đường Đông A, Phường Nam Định, Tỉnh Ninh Bình'
      ).trim();

      const updatePayload = {
        brandName: String(siteConfig.brandName || 'GOLDEN PALACE NAM ĐỊNH').trim(),
        brandSubtitle: String(
          siteConfig.brandSubtitle || 'Trung tâm hội nghị, tiệc cưới & nhà hàng'
        ).trim(),
        promoPeriod: String(siteConfig.promoPeriod || '01/09/2026 - 31/12/2026').trim(),
        address: addressVal,
        hotline: hotlineVal,
        hotlineDisplay: hotlineDisp,
        websiteUrl: String(siteConfig.websiteUrl || 'goldenpalacenamdinh.com').trim(),
        openHours: String(siteConfig.openHours || '8h00 – 21h00').trim(),
        vatNote: String(
          siteConfig.vatNote ||
            'Báo giá chưa bao gồm thuế VAT (8% đối với Đồ ăn, Phí hội trường, Nước lọc; 10% đối với Đồ uống: Bia, Nước ngọt, Rượu).'
        ).trim(),
        coverImageUrl: String(
          siteConfig.coverImageUrl || '/images/hd-venues/tang-2-hd-15.jpg'
        ).trim(),
        coverNotes: JSON.stringify(
          Array.isArray(siteConfig.coverNotes) ? siteConfig.coverNotes : []
        ),
        menuStandardNotes: JSON.stringify(
          Array.isArray(siteConfig.menuStandardNotes)
            ? siteConfig.menuStandardNotes
            : []
        ),
      };

      await prisma.siteConfig.upsert({
        where: { id: 'default' },
        update: updatePayload,
        create: {
          id: 'default',
          ...updatePayload,
        },
      });
      configSynced = true;
    }

    // 6. PrintStudioConfig (PPT-style Typography, Colors, Spacing, Crops, Custom Boxes, Block Order)
    if (printStudioConfig && typeof printStudioConfig === 'object') {
      const mergedLayout = mergeStudioConfig(printStudioConfig);
      await prisma.printStudioConfig.upsert({
        where: { id: 'default' },
        update: { layout: JSON.stringify(mergedLayout) },
        create: {
          id: 'default',
          layout: JSON.stringify(mergedLayout),
        },
      });
      studioSynced = true;
    }

    return NextResponse.json({
      success: true,
      synced: {
        venues: venueCount,
        addOns: addonCount,
        setMenus: menuCount,
        beverages: bevCount,
        siteConfig: configSynced,
        printStudioConfig: studioSynced,
      },
    });
  } catch (err) {
    console.error('Print brochure sync error:', err);
    return NextResponse.json(
      { error: err.message || 'Lỗi khi đồng bộ dữ liệu' },
      { status: 500 }
    );
  }
}
