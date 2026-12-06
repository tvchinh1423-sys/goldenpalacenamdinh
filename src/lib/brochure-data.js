import prisma from '@/lib/prisma';
import { getSiteConfig } from '@/lib/site-config';
import { getPrintStudioConfig } from '@/lib/print-studio-config';
import { groupAndSortAddOns } from '@/lib/addon-utils';

const WEDDING_VENUE_ORDER = ['tang-2', 'tang-3', 'tang-4', 'quay-bar'];

const DEFAULT_VENUE_IMAGES_BY_SLUG = {
  'tang-2': ['/images/hd-venues/tang-2-hd-15.jpg', '/images/hd-venues/tang-2-hd-1.jpg', '/images/hd-venues/tang-2-hd-2.jpg'],
  'tang-3': ['/images/hd-venues/tang-3-hd-1.jpg', '/images/hd-venues/tang-3-hd-2.jpg', '/images/hd-venues/tang-3-hd-3.jpg'],
  'tang-4': ['/images/hd-venues/tang-4-hd-7.jpg', '/images/hd-venues/tang-4-hd-10.jpg', '/images/hd-venues/tang-4-hd-15.jpg'],
  'quay-bar': ['/images/hd-venues/quay-bar-hd-14.jpg', '/images/hd-venues/quay-bar-hd-20.jpg', '/images/hd-venues/quay-bar-hd-15.jpg'],
};

function safeParseJson(str, fallback = []) {
  try {
    const parsed = typeof str === 'string' ? JSON.parse(str) : str;
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Giữ lại 3 slot ảnh chính của bản in (0..2) và các URL ảnh HD;
 * loại bỏ các chuỗi base64 khổng lồ ở thư viện mở rộng (>=3) để tránh vượt giới hạn 4.5MB của Vercel.
 */
function sanitizeBrochureImages(images) {
  if (!Array.isArray(images)) return [];
  return images.filter((img, idx) => {
    if (typeof img !== 'string' || !img.trim()) return false;
    if (idx < 3) return true;
    return !img.startsWith('data:');
  });
}

export async function getBrochureLiveData() {
  // Chạy tuần tự để tránh P2024 connection pool timeout khi DATABASE_URL có connection_limit=1
  const venuesRaw = await prisma.venue.findMany({
    where: {
      status: { in: ['PUBLISHED', 'ACTIVE'] },
      isWeddingVenue: true,
      slug: { not: 'phong-vip' },
    },
    include: {
      pricings: {
        where: { status: { in: ['PUBLISHED', 'ACTIVE'] } },
        orderBy: { guestRangeMin: 'asc' },
      },
    },
    orderBy: { displayOrder: 'asc' },
  });

  const menusRaw = await prisma.menuCombo.findMany({
    where: { status: { in: ['PUBLISHED', 'ACTIVE'] }, category: 'SET_TIEC' },
    orderBy: { displayOrder: 'asc' },
  });

  const beveragesRaw = await prisma.beverageItem.findMany({
    where: { status: { in: ['PUBLISHED', 'ACTIVE'] } },
    orderBy: [{ isCorkageFee: 'asc' }, { displayOrder: 'asc' }],
  });

  const addOnsRaw = await prisma.addOnService.findMany({
    where: { status: { in: ['PUBLISHED', 'ACTIVE'] }, isAvailable: true },
    orderBy: { displayOrder: 'asc' },
  });

  const venues = venuesRaw
    .map((v) => {
      const sanitizedImgs = sanitizeBrochureImages(safeParseJson(v.images, []));
      const fallbackImgs = DEFAULT_VENUE_IMAGES_BY_SLUG[v.slug] || [];
      return {
        id: v.id,
        name: v.name,
        slug: v.slug || v.id,
        subTitle: v.subTitle || '',
        floorTag: v.floorTag || '',
        badgeTag: v.badgeTag || '',
        category: v.category || 'LARGE',
        purpose: v.purpose || 'Tiệc',
        ledHighlight: v.ledHighlight || '',
        servicesSummary: v.servicesSummary || '',
        decorPolicy: v.decorPolicy || '',
        bestFor: v.bestFor || '',
        description: v.description || '',
        minGuests: v.minGuests,
        maxGuests: v.maxGuests,
        images: sanitizedImgs.length > 0 ? sanitizedImgs : fallbackImgs,
        features: safeParseJson(v.features, []),
        fixedPackageName: v.fixedPackageName || `Gói cố định ${v.name}`,
        fixedPackageDesc: v.fixedPackageDesc || '',
        fixedPackageItems: safeParseJson(v.fixedPackageItems, []),
        fixedPackageListedTotal: v.fixedPackageListedTotal ? Number(v.fixedPackageListedTotal) : 0,
        fixedPackagePromoPrice: v.fixedPackagePromoPrice ? Number(v.fixedPackagePromoPrice) : 0,
        fixedPackageDiscountNote: v.fixedPackageDiscountNote || '',
        pricings: (v.pricings || []).map((p) => ({
          id: p.id,
          guestRangeMin: p.guestRangeMin,
          guestRangeMax: p.guestRangeMax,
          price: Number(p.price),
        })),
      };
    })
    .sort((a, b) => {
      const ia = WEDDING_VENUE_ORDER.indexOf(a.slug);
      const ib = WEDDING_VENUE_ORDER.indexOf(b.slug);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return 0;
    });

  const setMenus = menusRaw.map((m, idx) => ({
    id: m.id,
    index: idx + 1,
    name: m.name,
    pricePerGuest: Number(m.estimatedPrice) || 0,
    pricePerTable: (Number(m.estimatedPrice) || 0) * 10,
    priceLabel:
      m.priceLabel ||
      `${new Intl.NumberFormat('vi-VN').format(Number(m.estimatedPrice) || 0)} VNĐ / 1 KHÁCH`,
    dishes: safeParseJson(m.dishes, []),
  }));

  const drinks = beveragesRaw
    .filter((b) => !b.isCorkageFee)
    .map((b) => ({
      id: b.id,
      name: b.name,
      category: b.category,
      price: Number(b.price) || 0,
      unit: b.unit || '',
      priceLabel: b.priceLabel || 'Liên hệ',
    }));

  const corkageFees = beveragesRaw
    .filter((b) => b.isCorkageFee)
    .map((b) => ({
      id: b.id,
      name: b.name,
      price: Number(b.price) || 0,
      unit: b.unit || '',
      priceLabel: b.priceLabel || '',
    }));

  const addOns = groupAndSortAddOns(
    addOnsRaw.map((a) => ({
      id: a.id,
      name: a.name,
      category: a.category || 'Phụ kiện nâng cao',
      price: Number(a.price) || 0,
      unit: a.unit || '',
      priceLabel: a.priceLabel || a.description || 'Liên hệ',
      description: a.description,
      displayOrder: a.displayOrder || 0,
    }))
  ).orderedAll;

  const siteConfig = await getSiteConfig();
  const printStudioConfig = await getPrintStudioConfig();

  return { venues, setMenus, drinks, corkageFees, addOns, siteConfig, printStudioConfig };
}
