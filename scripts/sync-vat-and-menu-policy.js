const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const CANONICAL_VAT_NOTE =
  'Báo giá chưa bao gồm thuế GTGT (VAT). Thuế suất VAT được áp dụng theo quy định hiện hành của Nhà nước tại thời điểm xuất hóa đơn.';
const CANONICAL_MENU_SUB_NOTE =
  'Thực phẩm có thể điều chỉnh theo thời giá • Báo giá chưa bao gồm thuế GTGT (VAT)';
const CANONICAL_DRINKS_NOTE =
  'Nhà hàng không bán đồ uống theo thùng cố định — tiền đồ uống tính theo số lượng thực tế sử dụng sau tiệc. Phí mang vào đã bao gồm đá lạnh, ly cốc, nậm sứ đựng rượu mạnh và nhân viên phục vụ tận bàn. Báo giá chưa bao gồm thuế GTGT (VAT). Thuế suất VAT được áp dụng theo quy định hiện hành của Nhà nước tại thời điểm xuất hóa đơn.';

function safeJsonArray(str) {
  try {
    const parsed = typeof str === 'string' ? JSON.parse(str) : str;
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function main() {
  // 1. Update SiteConfig ONLY (never touches venues or ai_rules/ai_system_configs)
  const sc = await prisma.siteConfig.findUnique({ where: { id: 'default' } });
  if (!sc) throw new Error('SiteConfig default not found');

  const oldCoverNotes = safeJsonArray(sc.coverNotes);
  const nextCoverNotes = oldCoverNotes.map((line) => {
    const txt = String(line || '');
    if (/vat|thuế/i.test(txt)) {
      return CANONICAL_VAT_NOTE;
    }
    return txt;
  });

  const oldMenuNotes = safeJsonArray(sc.menuStandardNotes);
  const nextMenuNotes = oldMenuNotes.map((line) => {
    const txt = String(line || '');
    if (/vat|thuế giá trị gia tăng/i.test(txt)) {
      return `Thuế giá trị gia tăng (VAT): ${CANONICAL_VAT_NOTE}`;
    }
    return txt;
  });

  await prisma.siteConfig.update({
    where: { id: 'default' },
    data: {
      vatNote: CANONICAL_VAT_NOTE,
      coverNotes: JSON.stringify(nextCoverNotes),
      menuSubNote: CANONICAL_MENU_SUB_NOTE,
      menuStandardNotes: JSON.stringify(nextMenuNotes),
      drinksNote: CANONICAL_DRINKS_NOTE,
    },
  });
  console.log('[1] SiteConfig updated cleanly with canonical VAT wording.');

  // 2. Update PrintStudioConfig.texts ONLY
  const psc = await prisma.printStudioConfig.findUnique({ where: { id: 'default' } });
  if (psc?.layout) {
    const layout = JSON.parse(psc.layout);
    layout.texts = {
      ...(layout.texts || {}),
      hallUnitNote: 'Đơn vị tính: VNĐ (Chưa gồm thuế GTGT / VAT)',
      addonsVatTag: 'Báo giá chưa bao gồm thuế GTGT (VAT)',
      menuSubNote: CANONICAL_MENU_SUB_NOTE,
      drinksNoteBody: CANONICAL_DRINKS_NOTE,
    };
    await prisma.printStudioConfig.update({
      where: { id: 'default' },
      data: { layout: JSON.stringify(layout) },
    });
    console.log('[2] PrintStudioConfig.texts updated cleanly.');
  }

  // 3. Verify zero hardcoded VAT percentages in SiteConfig/PrintStudioConfig + preserved AI & tang-2
  const scAfter = await prisma.siteConfig.findUnique({ where: { id: 'default' } });
  const pscAfter = await prisma.printStudioConfig.findUnique({ where: { id: 'default' } });
  const checkVatPercent = (val) => /\b(8|10)\s*%/.test(String(val || '')) && !String(val).includes('10% mâm dự phòng');

  if (
    checkVatPercent(scAfter.vatNote) ||
    checkVatPercent(scAfter.coverNotes) ||
    checkVatPercent(scAfter.menuSubNote) ||
    checkVatPercent(scAfter.menuStandardNotes) ||
    checkVatPercent(scAfter.drinksNote) ||
    checkVatPercent(pscAfter.layout)
  ) {
    throw new Error('Verification failed: 8%/10% VAT percentage still present in SiteConfig or PrintStudioConfig!');
  }

  const t2 = await prisma.venue.findUnique({ where: { slug: 'tang-2' }, select: { images: true } });
  const t2Imgs = safeJsonArray(t2?.images);
  const aiVatRule = await prisma.aiRule.findFirst({
    where: { isActive: true, keywords: { contains: 'vat', mode: 'insensitive' } },
  });

  console.log('[3] Verify tang-2 photos preserved:', t2Imgs.length);
  console.log('[3] Verify AI VAT rule preserved:', Boolean(aiVatRule?.answer?.includes('8%')));
}

main()
  .catch((err) => {
    console.error('SYNC FAILED:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
