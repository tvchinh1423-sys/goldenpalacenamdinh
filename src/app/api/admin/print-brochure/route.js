import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { revalidatePath } from 'next/cache';
import prisma from '@/lib/prisma';
import { authOptions } from '@/lib/auth-options';
import { syncVenuePricingsWithPromo } from '@/lib/venue-sync';
import { mergeStudioConfig } from '@/lib/print-studio-defaults';
import { getBrochureLiveData } from '@/lib/brochure-data';
import { groupAndSortAddOns } from '@/lib/addon-utils';
import { DEFAULT_SITE_CONFIG } from '@/lib/site-config-defaults';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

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
      const nextDecorPolicy =
        v.decorPolicy !== undefined
          ? String(v.decorPolicy || '').trim()
          : existingVenue.decorPolicy || '';
      const nextServicesSummary =
        v.servicesSummary !== undefined
          ? String(v.servicesSummary || '').trim()
          : existingVenue.servicesSummary || '';

      const nextPkgName = String(v.fixedPackageName || '');
      const nextItemsJson = JSON.stringify(normalizedItems);

      // Tách biệt tuyệt đối: Lưu đồng bộ KHÔNG BAO GIỜ động vào cột images của sảnh
      const changed =
        existingVenue.name !== nextName ||
        (existingVenue.floorTag || '') !== (nextFloor || '') ||
        existingVenue.minGuests !== nextMin ||
        existingVenue.maxGuests !== nextMax ||
        (existingVenue.decorPolicy || '') !== nextDecorPolicy ||
        (existingVenue.servicesSummary || '') !== nextServicesSummary ||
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
          decorPolicy: nextDecorPolicy,
          servicesSummary: nextServicesSummary,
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

    // Chuẩn hóa lại displayOrder tăng dần theo giá (mục "Liên hệ" = 0 cuối mỗi nhóm)
    if (addonCount > 0) {
      const latestAddOns = await prisma.addOnService.findMany();
      const { orderedAll } = groupAndSortAddOns(latestAddOns);
      for (let i = 0; i < orderedAll.length; i++) {
        if (orderedAll[i].displayOrder !== i + 1) {
          await prisma.addOnService.update({
            where: { id: orderedAll[i].id },
            data: { displayOrder: i + 1 },
          });
        }
      }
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

    // 5. SiteConfig (Single Source of Truth toàn Website & AI)
    if (siteConfig && typeof siteConfig === 'object') {
      const hotlineVal = String(siteConfig.hotline || DEFAULT_SITE_CONFIG.hotline).trim();
      const hotlineDisp = String(siteConfig.hotlineDisplay || hotlineVal).trim();
      const addressVal = String(
        siteConfig.address || DEFAULT_SITE_CONFIG.address
      ).trim();
      const nextProgramTitle = String(
        siteConfig.programTitle ||
          printStudioConfig?.texts?.coverTitle ||
          DEFAULT_SITE_CONFIG.programTitle
      ).trim();
      const yearMatch = nextProgramTitle.match(/\b(20\d{2})\b/);
      const nextCatalogueTitle = String(
        siteConfig.catalogueTitle ||
          (yearMatch ? `Catalogue Tiệc Cưới ${yearMatch[1]}` : DEFAULT_SITE_CONFIG.catalogueTitle)
      ).trim();

      const cleanedAddonsNotes = Array.isArray(siteConfig.addonsNotes)
        ? siteConfig.addonsNotes.map((s) => String(s || '').trim()).filter(Boolean)
        : [
            printStudioConfig?.texts?.addonsPolicy1,
            printStudioConfig?.texts?.addonsPolicy2,
          ]
            .map((s) => String(s || '').trim())
            .filter(Boolean);

      const nextVatNote = String(siteConfig.vatNote || DEFAULT_SITE_CONFIG.vatNote).trim();
      const rawCoverNotes = Array.isArray(siteConfig.coverNotes) ? siteConfig.coverNotes : [];
      const syncedCoverNotes = rawCoverNotes.map((line) => {
        const txt = String(line || '').trim();
        return /vat|thuế/i.test(txt) ? nextVatNote : txt;
      });
      const rawMenuNotes = Array.isArray(siteConfig.menuStandardNotes)
        ? siteConfig.menuStandardNotes
        : [];
      const syncedMenuNotes = rawMenuNotes.map((line) => {
        const txt = String(line || '').trim();
        return /thuế giá trị gia tăng|\bvat\b/i.test(txt)
          ? `Thuế giá trị gia tăng (VAT): ${nextVatNote}`
          : txt;
      });

      const rawBookingSteps = Array.isArray(siteConfig.bookingSteps)
        ? siteConfig.bookingSteps
        : DEFAULT_SITE_CONFIG.bookingSteps;
      const cleanedBookingSteps = rawBookingSteps
        .map((st, idx) => ({
          step: String(st?.step || String(idx + 1).padStart(2, '0')).trim(),
          timing: String(st?.timing || '').trim(),
          title: String(st?.title || '').trim(),
          items: Array.isArray(st?.items)
            ? st.items.map((x) => String(x || '').trim()).filter(Boolean)
            : [],
        }))
        .filter((st) => st.title || st.items.length > 0);

      const updatePayload = {
        brandName: String(siteConfig.brandName || DEFAULT_SITE_CONFIG.brandName).trim(),
        brandSubtitle: String(
          siteConfig.brandSubtitle || DEFAULT_SITE_CONFIG.brandSubtitle
        ).trim(),
        programTitle: nextProgramTitle,
        catalogueTitle: nextCatalogueTitle,
        promoPeriod: String(siteConfig.promoPeriod || DEFAULT_SITE_CONFIG.promoPeriod).trim(),
        address: addressVal,
        hotline: hotlineVal,
        hotlineDisplay: hotlineDisp,
        websiteUrl: String(siteConfig.websiteUrl || DEFAULT_SITE_CONFIG.websiteUrl).trim(),
        openHours: String(siteConfig.openHours || DEFAULT_SITE_CONFIG.openHours).trim(),
        vatNote: nextVatNote,
        coverImageUrl: String(
          siteConfig.coverImageUrl || DEFAULT_SITE_CONFIG.coverImageUrl
        ).trim(),
        coverNotes: JSON.stringify(syncedCoverNotes),
        bookingSteps: JSON.stringify(
          cleanedBookingSteps.length > 0 ? cleanedBookingSteps : DEFAULT_SITE_CONFIG.bookingSteps
        ),
        addonsNotes: JSON.stringify(cleanedAddonsNotes),
        menuSubNote: String(
          siteConfig.menuSubNote ??
            printStudioConfig?.texts?.menuSubNote ??
            DEFAULT_SITE_CONFIG.menuSubNote
        ).trim(),
        menuStandardNotes: JSON.stringify(syncedMenuNotes),
        drinksSubNote: String(
          siteConfig.drinksSubNote ??
            printStudioConfig?.texts?.drinksSubNote ??
            DEFAULT_SITE_CONFIG.drinksSubNote
        ).trim(),
        drinksNote: String(
          siteConfig.drinksNote ??
            printStudioConfig?.texts?.drinksNoteBody ??
            DEFAULT_SITE_CONFIG.drinksNote
        ).trim(),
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

    // 6. PrintStudioConfig (Đồng bộ ngược các text chung từ SiteConfig để không lệch nhau)
    if (printStudioConfig && typeof printStudioConfig === 'object') {
      const mergedLayout = mergeStudioConfig(printStudioConfig);
      if (siteConfig && typeof siteConfig === 'object') {
        if (siteConfig.programTitle) {
          mergedLayout.texts.coverTitle = String(siteConfig.programTitle).trim();
        }
        if (Array.isArray(siteConfig.addonsNotes)) {
          if (siteConfig.addonsNotes[0] !== undefined) {
            mergedLayout.texts.addonsPolicy1 = String(siteConfig.addonsNotes[0]).trim();
          }
          if (siteConfig.addonsNotes[1] !== undefined) {
            mergedLayout.texts.addonsPolicy2 = String(siteConfig.addonsNotes[1]).trim();
          }
        }
        if (siteConfig.menuSubNote !== undefined) {
          mergedLayout.texts.menuSubNote = String(siteConfig.menuSubNote).trim();
        }
        if (siteConfig.drinksSubNote !== undefined) {
          mergedLayout.texts.drinksSubNote = String(siteConfig.drinksSubNote).trim();
        }
        if (siteConfig.drinksNote !== undefined) {
          mergedLayout.texts.drinksNoteBody = String(siteConfig.drinksNote).trim();
        }
      }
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

    // Revalidate toàn bộ layout & các route trọng yếu để cập nhật tức thì trên Vercel
    try {
      revalidatePath('/', 'layout');
    } catch {}
    const pathsToRevalidate = [
      '/admin/print-brochure',
      '/catalogue-tiec-cuoi',
      '/brochure-online',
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
