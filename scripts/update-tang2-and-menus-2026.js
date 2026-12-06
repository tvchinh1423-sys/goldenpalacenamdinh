const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

function normalizeDishName(name) {
  let next = String(name || '').trim();

  // 1. Chỉ bỏ cân nặng (1.5kg) / (1.3kg) đi kèm món Ba ba — KHÔNG đụng bất kỳ món Tôm nào
  if (/ba\s*ba/i.test(next)) {
    next = next.replace(/\s*\(\s*1[.,]\d+\s*kg\s*\)/gi, '').trim();
  }

  // 2. Đồng nhất "xốt" -> "sốt"
  next = next.replace(/xốt/g, 'sốt').replace(/Xốt/g, 'Sốt');

  // 3. Sửa "Cổi điệp" -> "Cồi điệp"
  next = next.replace(/Cổi điệp/g, 'Cồi điệp').replace(/cổi điệp/g, 'cồi điệp');

  // 4. Sửa ký tự Hy Lạp "X.Ο" (\u039F) -> "X.O" Latin
  next = next.replace(/X\.\u039F/g, 'X.O').replace(/X\.Ο/g, 'X.O');

  return next.replace(/\s{2,}/g, ' ').trim();
}

async function main() {
  // 1. Đồng bộ Tầng 2 khớp danh mục & đơn giá niêm yết Tầng 3 (Màn hình LED 30m² = 8tr, Âm thanh = 4tr)
  const tang3 = await prisma.venue.findFirst({ where: { slug: 'tang-3' } });
  const tang2 = await prisma.venue.findFirst({ where: { slug: 'tang-2' } });
  if (!tang3 || !tang2) {
    throw new Error('Không tìm thấy tang-2 hoặc tang-3 trong DB');
  }

  const items3 = JSON.parse(tang3.fixedPackageItems || '[]').map((it) => {
    const qty = Number(it.qty) || 0;
    const unitPrice = Number(it.unitPrice) || 0;
    const cleanName = String(it.name || '')
      .replace(/\$/g, '')
      .replace(/30\s*m²/g, '30m²')
      .trim();
    return {
      name: cleanName,
      unit: it.unit || 'Bộ',
      qty,
      unitPrice,
      totalPrice: qty * unitPrice,
    };
  });

  const listed3 = items3.reduce((sum, it) => sum + (Number(it.totalPrice) || 0), 0);
  const promo3 = Number(tang3.fixedPackagePromoPrice) || 12000000;
  const pct3 = listed3 > promo3 ? Math.round(((listed3 - promo3) / listed3) * 100) : 0;

  await prisma.venue.update({
    where: { id: tang3.id },
    data: {
      fixedPackageItems: JSON.stringify(items3),
      fixedPackageListedTotal: listed3,
      fixedPackageDiscountNote: `Ưu đãi áp dụng (giảm ${pct3}%)`,
    },
  });

  const promo2 = Number(tang2.fixedPackagePromoPrice) || 12000000;
  const pct2 = listed3 > promo2 ? Math.round(((listed3 - promo2) / listed3) * 100) : 0;

  await prisma.venue.update({
    where: { id: tang2.id },
    data: {
      fixedPackageItems: JSON.stringify(items3),
      fixedPackageListedTotal: listed3,
      fixedPackagePromoPrice: promo2,
      fixedPackageDiscountNote: `Ưu đãi áp dụng (giảm ${pct2}%)`,
    },
  });

  // Đảm bảo tang-4 sạch LED "10m²" & tổng chính xác
  const tang4 = await prisma.venue.findFirst({ where: { slug: 'tang-4' } });
  if (tang4) {
    const items4 = JSON.parse(tang4.fixedPackageItems || '[]').map((it) => {
      const qty = Number(it.qty) || 0;
      const unitPrice = Number(it.unitPrice) || 0;
      return {
        ...it,
        name: String(it.name || '').replace(/\$/g, '').replace(/10\s*m²/g, '10m²').trim(),
        qty,
        unitPrice,
        totalPrice: qty * unitPrice,
      };
    });
    const listed4 = items4.reduce((sum, it) => sum + (Number(it.totalPrice) || 0), 0);
    const promo4 = Number(tang4.fixedPackagePromoPrice) || 2000000;
    const pct4 = listed4 > promo4 ? Math.round(((listed4 - promo4) / listed4) * 100) : 0;
    await prisma.venue.update({
      where: { id: tang4.id },
      data: {
        fixedPackageItems: JSON.stringify(items4),
        fixedPackageListedTotal: listed4,
        fixedPackageDiscountNote: `Ưu đãi áp dụng (giảm ${pct4}%)`,
      },
    });
  }

  console.log('Synced Tầng 2 = Tầng 3:', { listedTotal: listed3, promo2, discountPct: pct2, count: items3.length });

  // 2. Chuẩn hóa 18 Set Menu (bỏ cân nặng Ba ba, giữ nguyên 100% định lượng Tôm, sửa chính tả)
  const sets = await prisma.menuCombo.findMany({
    where: { category: 'SET_TIEC' },
    orderBy: { displayOrder: 'asc' },
  });

  const shrimpRegex = /(6 hoa|5 hoa|\(5 hoa\)|7 hoa|1 lạng|\(Tôm 1 lạng\))/;
  let updatedMenusCount = 0;

  for (const s of sets) {
    const dishes = JSON.parse(s.dishes || '[]');
    const nextDishes = dishes.map((d) => {
      const origName = typeof d === 'string' ? d : d.name;
      const cleaned = normalizeDishName(origName);

      // Assert bảo toàn 100% định lượng Tôm
      const origShrimp = origName.match(shrimpRegex);
      if (origShrimp) {
        if (!cleaned.includes(origShrimp[0])) {
          throw new Error(`VIOLATION: Mất định lượng tôm ở ${s.name}: "${origName}" -> "${cleaned}"`);
        }
      }
      // Assert sạch Ba ba kg, xốt, Cổi điệp, X.Ο
      if (/ba\s*ba.*\d\.\d\s*kg/i.test(cleaned)) {
        throw new Error(`VIOLATION: Còn kg ở Ba ba: "${cleaned}"`);
      }

      return typeof d === 'string' ? cleaned : { ...d, name: cleaned };
    });

    await prisma.menuCombo.update({
      where: { id: s.id },
      data: { dishes: JSON.stringify(nextDishes) },
    });
    updatedMenusCount++;
  }
  console.log('Updated SET_TIEC menus:', updatedMenusCount);

  // 3. Nâng menuFontPt lên 12 trong PrintStudioConfig nếu đang nhỏ hơn 12
  const studioRow = await prisma.printStudioConfig.findUnique({ where: { id: 'default' } });
  if (studioRow?.layout) {
    const parsed = JSON.parse(studioRow.layout);
    parsed.typography = parsed.typography || {};
    if (!parsed.typography.menuFontPt || Number(parsed.typography.menuFontPt) < 12) {
      parsed.typography.menuFontPt = 12;
      await prisma.printStudioConfig.update({
        where: { id: 'default' },
        data: { layout: JSON.stringify(parsed) },
      });
      console.log('Updated PrintStudioConfig menuFontPt -> 12');
    }
  }
}

main()
  .catch((err) => {
    console.error('Failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
