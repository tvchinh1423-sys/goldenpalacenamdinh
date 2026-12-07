const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  // 1. Update Venue fixedPackageName (2026 -> 2027)
  const venues = await prisma.venue.findMany({ orderBy: { displayOrder: 'asc' } });
  for (const v of venues) {
    const pkgName = String(v.fixedPackageName || '');
    if (pkgName.includes('2026')) {
      const nextPkgName = pkgName.replace(/2026/g, '2027');
      await prisma.venue.update({
        where: { id: v.id },
        data: { fixedPackageName: nextPkgName },
      });
    }
  }

  // 2. Update SiteConfig promoPeriod -> 2027
  await prisma.siteConfig.upsert({
    where: { id: 'default' },
    update: { promoPeriod: '01/01/2027 - 31/12/2027' },
    create: { id: 'default', promoPeriod: '01/01/2027 - 31/12/2027' },
  });

  // 3. Update PrintStudioConfig texts.coverTitle -> 2027 (preserve all other saved settings)
  const psc = await prisma.printStudioConfig.findUnique({ where: { id: 'default' } });
  if (psc && psc.layout) {
    try {
      const parsed = JSON.parse(psc.layout);
      if (parsed && typeof parsed === 'object') {
        parsed.texts = parsed.texts && typeof parsed.texts === 'object' ? parsed.texts : {};
        parsed.texts.coverTitle = String(
          parsed.texts.coverTitle || 'CHƯƠNG TRÌNH QUÀ TẶNG TIỆC CƯỚI 2027'
        ).replace(/2026/g, '2027');
        if (!parsed.texts.coverTitle.includes('2027')) {
          parsed.texts.coverTitle = 'CHƯƠNG TRÌNH QUÀ TẶNG TIỆC CƯỚI 2027';
        }
        await prisma.printStudioConfig.update({
          where: { id: 'default' },
          data: { layout: JSON.stringify(parsed) },
        });
      }
    } catch (e) {
      console.error('Failed to parse PrintStudioConfig layout:', e);
    }
  }

  // 4. Update AiRule & AiSystemConfig
  const rules = await prisma.aiRule.findMany();
  for (const r of rules) {
    let nextAns = String(r.answer || '');
    nextAns = nextAns.replace(
      /Thiên thần dẫn đường \(1\.000\.000 VNĐ\) & Thiên thần đàn violin dẫn đường \(1\.500\.000 VNĐ\):\s*\*\*1\.000\.000\s*-\s*1\.500\.000\s*VNĐ\*\*/gi,
      'Thiên thần dẫn đường **1.000.000đ** | Thiên thần đàn violin dẫn đường **1.500.000đ**'
    );
    nextAns = nextAns.replace(
      /\*\*\[E-Brochure 2026\]\(\/brochure-online\)\*\*/gi,
      '**[Catalogue Tiệc Cưới 2027](/catalogue-tiec-cuoi)**'
    );
    nextAns = nextAns.replace(/Chương trình Quà tặng 2026/gi, 'Chương trình Quà tặng 2027');
    nextAns = nextAns.replace(/Catalogue Tiệc Cưới 2026/gi, 'Catalogue Tiệc Cưới 2027');
    nextAns = nextAns.replace(/E-Brochure 2026/gi, 'E-Brochure 2027');
    nextAns = nextAns.replace(/2026/g, '2027');

    if (nextAns !== r.answer) {
      await prisma.aiRule.update({
        where: { id: r.id },
        data: { answer: nextAns },
      });
    }
  }

  const sysConfigs = await prisma.aiSystemConfig.findMany();
  for (const s of sysConfigs) {
    const nextPrompt = String(s.systemPrompt || '').replace(/2026/g, '2027');
    if (nextPrompt !== s.systemPrompt) {
      await prisma.aiSystemConfig.update({
        where: { id: s.id },
        data: { systemPrompt: nextPrompt },
      });
    }
  }

  // Verification readout
  const finalVenues = await prisma.venue.findMany({
    where: { isWeddingVenue: true, slug: { not: 'phong-vip' } },
    orderBy: { displayOrder: 'asc' },
  });
  console.log('=== VENUES ===');
  finalVenues.forEach((v) => console.log(v.slug, '|', v.fixedPackageName));

  const finalCfg = await prisma.siteConfig.findUnique({ where: { id: 'default' } });
  console.log('=== SITE CONFIG ===', finalCfg?.promoPeriod);

  const finalPsc = await prisma.printStudioConfig.findUnique({ where: { id: 'default' } });
  const finalPscObj = JSON.parse(finalPsc?.layout || '{}');
  console.log('=== PRINT STUDIO COVER TITLE ===', finalPscObj?.texts?.coverTitle);

  const finalRule = await prisma.aiRule.findUnique({
    where: { id: '13980d7e-a3b1-4b78-aada-27808445bb96' },
  });
  console.log('=== AI RULE ===', finalRule?.answer);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
