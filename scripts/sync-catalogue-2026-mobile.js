const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

function buildHdRange(prefix, preferredFirst, totalCount) {
  const list = [...preferredFirst];
  for (let i = 1; i <= totalCount; i++) {
    const url = `/images/hd-venues/${prefix}-hd-${i}.jpg`;
    if (!list.includes(url)) {
      list.push(url);
    }
  }
  return list;
}

const DEFAULT_VENUE_IMAGES = {
  'tang-2': buildHdRange('tang-2', ['/images/hd-venues/tang-2-hd-15.jpg', '/images/hd-venues/tang-2-hd-1.jpg'], 31),
  'tang-3': buildHdRange('tang-3', ['/images/hd-venues/tang-3-hd-1.jpg', '/images/hd-venues/tang-3-hd-2.jpg', '/images/hd-venues/tang-3-hd-3.jpg'], 30),
  'tang-4': buildHdRange('tang-4', ['/images/hd-venues/tang-4-hd-7.jpg', '/images/hd-venues/tang-4-hd-10.jpg', '/images/hd-venues/tang-4-hd-15.jpg'], 18),
  'quay-bar': buildHdRange('quay-bar', ['/images/hd-venues/quay-bar-hd-14.jpg', '/images/hd-venues/quay-bar-hd-20.jpg', '/images/hd-venues/quay-bar-hd-15.jpg'], 26),
};

const ENTERTAINMENT_TIE_BREAK = [
  'Nhạc công Keyboard',
  'Ca sĩ (Hát 3 bài)',
  'Người dẫn chương trình (MC)',
  'Thiên thần dẫn đường',
  'Thiên thần đàn violin dẫn đường',
  'Ban nhạc Saxophone',
  'Ban nhạc tứ tấu',
  'Múa lân sung hỷ',
];

const ACCESSORY_TIE_BREAK = [
  'Tưới cây hạnh phúc',
  'Vòng ánh sáng laser trao nhẫn',
  'Rót gạo / Tranh cát',
  'Bóng bay kích nổ (Làm từ 4 quả)',
  'Flycam trao nhẫn cưới',
  'Bướm dẫn đường cô dâu',
  'Photobooth Gói 1 (1.5 giờ, 200 ảnh nhỏ/100 ảnh to)',
  'Photobooth Gói 2 (2 giờ, Không giới hạn ảnh)',
  'Photobooth Gói 3 (3 giờ, Không giới hạn ảnh)',
  'Thêm Trang Trí Theo Yêu Cầu',
];

function isEntertainment(cat) {
  return String(cat || '').toLowerCase().includes('giải trí');
}

function sortGroup(list, tieBreakList) {
  return [...list].sort((a, b) => {
    const pa = Number(a.price) || 0;
    const pb = Number(b.price) || 0;
    const aHasPrice = pa > 0;
    const bHasPrice = pb > 0;
    if (aHasPrice !== bHasPrice) return aHasPrice ? -1 : 1;
    if (aHasPrice && pb !== pa) return pa - pb;
    const ia = tieBreakList.indexOf(a.name);
    const ib = tieBreakList.indexOf(b.name);
    if (ia !== -1 && ib !== -1 && ia !== ib) return ia - ib;
    if (ia !== -1 && ib === -1) return -1;
    if (ib !== -1 && ia === -1) return 1;
    return String(a.name || '').localeCompare(String(b.name || ''), 'vi');
  });
}

function replaceTextTokens(text) {
  if (!text) return text;
  let next = String(text);
  next = next.replace(/0228\s*659\s*5959/g, '02286 595959');
  next = next.replace(/17\s+Dịch vụ bổ sung/gi, '18 Dịch vụ bổ sung');
  next = next.replace(
    /Thiên thần dẫn đường \(kèm đàn violin\)\*\*:\s*\*\*1\.000\.000\s*-\s*1\.500\.000\s*VNĐ\*\*/gi,
    'Thiên thần dẫn đường**: **1.000.000 VNĐ**\n👼 **Thiên thần đàn violin dẫn đường**: **1.500.000 VNĐ**'
  );
  next = next.replace(
    /Thiên thần dẫn đường \(kèm đàn violin\)\s*:\s*1\.000\.000\s*-\s*1\.500\.000\s*VNĐ/gi,
    'Thiên thần dẫn đường: 1.000.000 VNĐ; Thiên thần đàn violin dẫn đường: 1.500.000 VNĐ'
  );
  next = next.replace(
    /Thiên thần dẫn đường \(kèm đàn violin\)/gi,
    'Thiên thần dẫn đường (1.000.000 VNĐ) & Thiên thần đàn violin dẫn đường (1.500.000 VNĐ)'
  );
  return next;
}

async function main() {
  // 1. Standardize AddOnService
  const allAddOns = await prisma.addOnService.findMany({ orderBy: { displayOrder: 'asc' } });

  const angelExisting = allAddOns.find(
    (a) =>
      a.id === 'ae206a75-1dcc-4be4-87f9-1bbe3ea3619a' ||
      a.name.includes('Thiên thần dẫn đường')
  );

  if (angelExisting) {
    await prisma.addOnService.update({
      where: { id: angelExisting.id },
      data: {
        name: 'Thiên thần dẫn đường',
        category: 'Giải trí nâng cao',
        price: 1000000,
        unit: 'cặp',
        priceLabel: '1.000.000 VNĐ',
        description: '1.000.000 VNĐ',
        isAvailable: true,
        status: 'PUBLISHED',
      },
    });
  } else {
    await prisma.addOnService.create({
      data: {
        name: 'Thiên thần dẫn đường',
        category: 'Giải trí nâng cao',
        price: 1000000,
        unit: 'cặp',
        priceLabel: '1.000.000 VNĐ',
        description: '1.000.000 VNĐ',
        isAvailable: true,
        status: 'PUBLISHED',
        displayOrder: 4,
      },
    });
  }

  const violinExisting = await prisma.addOnService.findFirst({
    where: { name: 'Thiên thần đàn violin dẫn đường' },
  });

  if (violinExisting) {
    await prisma.addOnService.update({
      where: { id: violinExisting.id },
      data: {
        category: 'Giải trí nâng cao',
        price: 1500000,
        unit: 'cặp',
        priceLabel: '1.500.000 VNĐ',
        description: '1.500.000 VNĐ',
        isAvailable: true,
        status: 'PUBLISHED',
      },
    });
  } else {
    await prisma.addOnService.create({
      data: {
        name: 'Thiên thần đàn violin dẫn đường',
        category: 'Giải trí nâng cao',
        price: 1500000,
        unit: 'cặp',
        priceLabel: '1.500.000 VNĐ',
        description: '1.500.000 VNĐ',
        isAvailable: true,
        status: 'PUBLISHED',
        displayOrder: 5,
      },
    });
  }

  const customDecor = await prisma.addOnService.findFirst({
    where: {
      OR: [
        { id: '76ab5f97-4eb2-4391-bd58-0491b49a9c05' },
        { name: 'Thêm Trang Trí Theo Yêu Cầu' },
      ],
    },
  });

  if (customDecor) {
    await prisma.addOnService.update({
      where: { id: customDecor.id },
      data: {
        category: 'Phụ kiện nâng cao',
        price: 0,
        unit: 'Gói',
        priceLabel: 'Liên hệ',
        description: 'Liên hệ',
        isAvailable: true,
        status: 'PUBLISHED',
      },
    });
  }

  // Normalize all categories into strictly 2 canonical groups & compute ascending displayOrder
  const refreshedAddOns = await prisma.addOnService.findMany();
  for (const a of refreshedAddOns) {
    const canonicalCat = isEntertainment(a.category)
      ? 'Giải trí nâng cao'
      : 'Phụ kiện nâng cao';
    if (a.category !== canonicalCat) {
      await prisma.addOnService.update({
        where: { id: a.id },
        data: { category: canonicalCat },
      });
      a.category = canonicalCat;
    }
  }

  const entGroup = sortGroup(
    refreshedAddOns.filter((a) => isEntertainment(a.category)),
    ENTERTAINMENT_TIE_BREAK
  );
  const accGroup = sortGroup(
    refreshedAddOns.filter((a) => !isEntertainment(a.category)),
    ACCESSORY_TIE_BREAK
  );
  const ordered = [...entGroup, ...accGroup];

  for (let i = 0; i < ordered.length; i++) {
    await prisma.addOnService.update({
      where: { id: ordered[i].id },
      data: { displayOrder: i + 1 },
    });
  }

  // 2. Restore Venue images if empty & standardize decorPolicy
  const venues = await prisma.venue.findMany({ orderBy: { displayOrder: 'asc' } });
  for (const v of venues) {
    if (v.slug === 'phong-vip' || v.isWeddingVenue === false) continue;

    let currentImgs = [];
    try {
      const parsed = JSON.parse(v.images || '[]');
      if (Array.isArray(parsed)) currentImgs = parsed;
    } catch {
      currentImgs = [];
    }

    const nextImgs =
      currentImgs.length > 0
        ? currentImgs
        : DEFAULT_VENUE_IMAGES[v.slug] || [];

    const nextDecorPolicy =
      v.slug === 'quay-bar'
        ? 'Sử dụng gói dịch vụ cố định của sảnh; trang trí phát sinh bên ngoài không thu phụ phí.'
        : 'Sử dụng gói dịch vụ cố định của sảnh; trang trí phát sinh bên ngoài có phụ phí tùy mức độ.';

    await prisma.venue.update({
      where: { id: v.id },
      data: {
        images: JSON.stringify(nextImgs),
        decorPolicy: nextDecorPolicy,
      },
    });
  }

  // 3. SiteConfig hotline standardization
  await prisma.siteConfig.upsert({
    where: { id: 'default' },
    update: {
      hotline: '02286 595959',
      hotlineDisplay: '02286 595959',
    },
    create: {
      id: 'default',
      hotline: '02286 595959',
      hotlineDisplay: '02286 595959',
    },
  });

  // 4. AiRule & AiSystemConfig sync
  const rules = await prisma.aiRule.findMany();
  for (const r of rules) {
    const nextAnswer = replaceTextTokens(r.answer);
    if (nextAnswer !== r.answer) {
      await prisma.aiRule.update({
        where: { id: r.id },
        data: { answer: nextAnswer },
      });
    }
  }

  const sysConfigs = await prisma.aiSystemConfig.findMany();
  for (const s of sysConfigs) {
    const nextPrompt = replaceTextTokens(s.systemPrompt);
    if (nextPrompt !== s.systemPrompt) {
      await prisma.aiSystemConfig.update({
        where: { id: s.id },
        data: { systemPrompt: nextPrompt },
      });
    }
  }

  // Verification readout
  const finalAddOns = await prisma.addOnService.findMany({ orderBy: { displayOrder: 'asc' } });
  console.log(`=== FINAL ADDONS (${finalAddOns.length}) ===`);
  finalAddOns.forEach((a) =>
    console.log(
      `${String(a.displayOrder).padStart(2, '0')} | [${a.category}] ${a.name} | price=${Number(a.price)} | label=${a.priceLabel}`
    )
  );

  const finalVenues = await prisma.venue.findMany({
    where: { isWeddingVenue: true, slug: { not: 'phong-vip' } },
    orderBy: { displayOrder: 'asc' },
  });
  console.log(`=== FINAL WEDDING VENUES (${finalVenues.length}) ===`);
  finalVenues.forEach((v) => {
    const imgs = JSON.parse(v.images || '[]');
    console.log(`${v.slug} | imgs=${imgs.length} (${imgs[0]}) | decorPolicy=${v.decorPolicy}`);
  });

  const finalCfg = await prisma.siteConfig.findUnique({ where: { id: 'default' } });
  console.log('=== SITE CONFIG HOTLINE ===', finalCfg?.hotline, '|', finalCfg?.hotlineDisplay);
}

main()
  .catch((err) => {
    console.error('Migration error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
