import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { revalidatePath } from 'next/cache';
import prisma from '@/lib/prisma';
import { authOptions } from '@/lib/auth-options';
import { syncVenuePricingsWithPromo } from '@/lib/venue-sync';
import { mergeStudioConfig } from '@/lib/print-studio-defaults';
import { getBrochureLiveData } from '@/lib/brochure-data';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function parsePriceNumeric(label, fallback = 0) {
  const raw = String(label || '');
  if (raw.toLowerCase().includes('liên hệ')) return 0;
  const str = raw.replace(/\./g, '').replace(/,/g, '');
  const m = str.match(/\d+/);
  return m ? Number(m[0]) : Number(fallback) || 0;
}

function safeParseArray(str) {
  try {
    const parsed = typeof str === 'string' ? JSON.parse(str) : str;
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function fmtDot(n) {
  return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
    }
    if (session.user?.role !== 'ADMIN' && session.user?.role !== 'STAFF') {
      return NextResponse.json({ error: 'Không có quyền truy cập' }, { status: 403 });
    }

    const data = await getBrochureLiveData();
    return NextResponse.json({ success: true, data });
  } catch (err) {
    console.error('GET /api/admin/print-brochure error:', err);
    return NextResponse.json(
      { error: err.message || 'Lỗi tải dữ liệu bản in' },
      { status: 500 }
    );
  }
}

export async function PUT(req) {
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

    // Đọc trạng thái hiện tại theo lô tuần tự để diff — giảm ~88 query xuống chỉ vài query thực sự thay đổi
    const existingVenues = await prisma.venue.findMany({
      where: { isWeddingVenue: true, slug: { not: 'phong-vip' } },
    });
    const venueMap = new Map(existingVenues.map((v) => [v.id, v]));

    const existingAddOns = await prisma.addOnService.findMany();
    const addonMap = new Map(existingAddOns.map((a) => [a.id, a]));

    const existingMenus = await prisma.menuCombo.findMany({
      where: { category: 'SET_TIEC' },
    });
    const menuMap = new Map(existingMenus.map((m) => [m.id, m]));

    const existingBeverages = await prisma.beverageItem.findMany();
    const bevMap = new Map(existingBeverages.map((b) => [b.id, b]));

    // 1. Venues (chỉ update những sảnh có thay đổi thực tế)
    for (const v of venues) {
      if (!v?.id) continue;
      const existingVenue = venueMap.get(v.id);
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
      const autoDiscountNote =
        discountPct > 0
          ? `Ưu đãi áp dụng (giảm ${discountPct}%)`
          : 'Giá trị ưu đãi áp dụng';
      const incomingNote =
        v.fixedPackageDiscountNote !== undefined && String(v.fixedPackageDiscountNote).trim()
          ? String(v.fixedPackageDiscountNote).trim()
          : autoDiscountNote;

      const nextName = String(v.name || '').trim();
      const nextFloor =
        v.floorTag !== undefined ? String(v.floorTag || '').trim() : existingVenue.floorTag;

      // Bảo toàn toàn bộ mảng images gốc trong DB nếu client không gửi images hoặc chỉ cập nhật từng slot
      let nextImagesJson = existingVenue.images || '[]';
      if (v.imageSlotUpdates && typeof v.imageSlotUpdates === 'object') {
        const currentImgs = safeParseArray(existingVenue.images);
        for (const [idxStr, imgUrl] of Object.entries(v.imageSlotUpdates)) {
          const slotIdx = Number(idxStr);
          if (Number.isInteger(slotIdx) && slotIdx >= 0 && typeof imgUrl === 'string' && imgUrl.trim()) {
            currentImgs[slotIdx] = imgUrl;
          }
        }
        nextImagesJson = JSON.stringify(currentImgs);
      } else if (Array.isArray(v.images)) {
        nextImagesJson = JSON.stringify(v.images);
      }

      const nextPkgName = String(v.fixedPackageName || '');
      const nextItemsJson = JSON.stringify(normalizedItems);

      const changed =
        existingVenue.name !== nextName ||
        (existingVenue.floorTag || '') !== (nextFloor || '') ||
        existingVenue.minGuests !== nextMin ||
        existingVenue.maxGuests !== nextMax ||
        (existingVenue.images || '[]') !== nextImagesJson ||
        (existingVenue.fixedPackageName || '') !== nextPkgName ||
        (existingVenue.fixedPackageItems || '[]') !== nextItemsJson ||
        Number(existingVenue.fixedPackageListedTotal || 0) !== computedListedTotal ||
        Number(existingVenue.fixedPackagePromoPrice || 0) !== nextPromo ||
        (existingVenue.fixedPackageDiscountNote || '') !== incomingNote;

      if (!changed) continue;

      await prisma.venue.update({
        where: { id: v.id },
        data: {
          name: nextName,
          floorTag: nextFloor,
          minGuests: nextMin,
          maxGuests: nextMax,
          images: nextImagesJson,
          fixedPackageName: nextPkgName,
          fixedPackageItems: nextItemsJson,
          fixedPackageListedTotal: computedListedTotal,
          fixedPackagePromoPrice: nextPromo,
          fixedPackageDiscountNote: incomingNote,
        },
      });

      const pricingRelevantChanged =
        Number(existingVenue.fixedPackagePromoPrice || 0) !== nextPromo ||
        existingVenue.minGuests !== nextMin ||
        existingVenue.maxGuests !== nextMax;

      if (
        pricingRelevantChanged &&
        existingVenue.isWeddingVenue !== false &&
        existingVenue.slug !== 'phong-vip'
      ) {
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

    // 2. AddOnService (Xóa + Thêm mới + Update chỉ khi thay đổi)
    if (Array.isArray(deletedAddOnIds) && deletedAddOnIds.length > 0) {
      const validIds = deletedAddOnIds.filter((id) => id && !String(id).startsWith('new-'));
      if (validIds.length > 0) {
        await prisma.addOnService.deleteMany({
          where: { id: { in: validIds } },
        });
        addonCount += validIds.length;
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

      const existingAddon = addonMap.get(a.id);
      if (!existingAddon) continue;

      const oldDesc = String(existingAddon.description || '').trim();
      const oldLabel = String(existingAddon.priceLabel || '').trim();
      const incomingDesc = String(a.description || '').trim();
      const nextDesc =
        !oldDesc || oldDesc === oldLabel || oldDesc === incomingDesc
          ? nextPriceLabel || incomingDesc
          : incomingDesc || oldDesc;

      const changed =
        existingAddon.name !== cleanName ||
        (existingAddon.priceLabel || '') !== nextPriceLabel ||
        Number(existingAddon.price || 0) !== numericPrice ||
        (existingAddon.description || '') !== nextDesc;

      if (!changed) continue;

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

    // 3. MenuCombo (18 Set Menu SET_TIEC dùng chung — chỉ update Set thay đổi)
    for (const m of setMenus) {
      if (!m?.id) continue;
      const existingMenu = menuMap.get(m.id);
      if (!existingMenu) continue;

      const nextName = String(m.name || '').trim();
      const est = Number(m.estimatedPrice ?? m.pricePerGuest) || 0;
      const nextPriceLabel = `${fmtDot(est)} VNĐ / 1 KHÁCH`;
      const cleanedDishes = (Array.isArray(m.dishes) ? m.dishes : [])
        .map((d) =>
          typeof d === 'string'
            ? { name: d.trim(), type: 'Món chính' }
            : { name: String(d?.name || '').trim(), type: d?.type || 'Món chính' }
        )
        .filter((d) => d.name.length > 0);
      const nextDishesJson = JSON.stringify(cleanedDishes);

      const changed =
        existingMenu.name !== nextName ||
        Number(existingMenu.estimatedPrice || 0) !== est ||
        (existingMenu.priceLabel || '') !== nextPriceLabel ||
        (existingMenu.dishes || '[]') !== nextDishesJson;

      if (!changed) continue;

      await prisma.menuCombo.update({
        where: { id: m.id },
        data: {
          name: nextName,
          estimatedPrice: est,
          priceLabel: nextPriceLabel,
          dishes: nextDishesJson,
        },
      });
      menuCount++;
    }

    // 4. BeverageItem (Xóa + Thêm mới + Update chỉ khi thay đổi)
    if (Array.isArray(deletedBeverageIds) && deletedBeverageIds.length > 0) {
      const validIds = deletedBeverageIds.filter((id) => id && !String(id).startsWith('new-'));
      if (validIds.length > 0) {
        await prisma.beverageItem.deleteMany({
          where: { id: { in: validIds } },
        });
        bevCount += validIds.length;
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
            category: b._isCorkage
              ? 'Phí mang vào'
              : String(b.category || 'Nước lọc & Nước ngọt'),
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

      const existingBev = bevMap.get(b.id);
      if (!existingBev) continue;

      const changed =
        existingBev.name !== cleanName ||
        (existingBev.priceLabel || '') !== nextPriceLabel ||
        Number(existingBev.price || 0) !== numericPrice;

      if (!changed) continue;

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

    // 5. SiteConfig (Nhóm E)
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

    // 6. PrintStudioConfig (Lưu vĩnh viễn toàn bộ văn bản fieldKey, cỡ chữ, màu, khoảng cách, crop, custom boxes)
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

    // Revalidate tất cả trang liên quan để Website, Catalogue Online, Dự toán cập nhật ngay
    const pathsToRevalidate = [
      '/admin/print-brochure',
      '/catalogue-tiec-cuoi',
      '/thuc-don',
      '/khong-gian',
      '/du-toan-chi-phi',
      '/du-toan-chi-phi/venues',
      '/du-toan-chi-phi/services',
      '/du-toan-chi-phi/menu',
      '/du-toan-chi-phi/estimate',
      '/',
    ];
    for (const p of pathsToRevalidate) {
      try {
        revalidatePath(p);
      } catch {}
    }

    const freshData = await getBrochureLiveData();

    return NextResponse.json({
      success: true,
      savedAt: new Date().toISOString(),
      synced: {
        venues: venueCount,
        addOns: addonCount,
        setMenus: menuCount,
        beverages: bevCount,
        siteConfig: configSynced,
        printStudioConfig: studioSynced,
      },
      data: freshData,
    });
  } catch (err) {
    console.error('PUT /api/admin/print-brochure error:', err);
    return NextResponse.json(
      { error: err.message || 'Lỗi khi đồng bộ dữ liệu' },
      { status: 500 }
    );
  }
}
