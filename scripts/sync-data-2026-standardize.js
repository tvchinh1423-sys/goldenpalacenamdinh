const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const NEW_ADDRESS = '98 Đường Đông A, Phường Nam Định, Tỉnh Ninh Bình';

function replaceAddress(str) {
  if (!str) return str;
  return str
    .replace(/98 Đường Đông A,\s*KĐT Hòa Vượng,\s*TP\.?\s*Nam Định/gi, NEW_ADDRESS)
    .replace(/98 Đông A,\s*KĐT Hòa Vượng,\s*TP\.?\s*Nam Định/gi, NEW_ADDRESS)
    .replace(/98 Đông A,\s*TP\.?\s*Nam Định/gi, NEW_ADDRESS)
    .replace(/98 Đông A,\s*Nam Định/gi, NEW_ADDRESS);
}

function replaceThienThan(str) {
  if (!str) return str;
  return str
    .replace(/Thiên thần\s*\(1 cặp\)[^0-9]*1\.000\.000[^\n]*/gi, 'Thiên thần dẫn đường (kèm đàn violin): **1.000.000 - 1.500.000 VNĐ**')
    .replace(/Thiên thần\s*\(1 cặp\)/gi, 'Thiên thần dẫn đường (kèm đàn violin)');
}

async function main() {
  // 1. Update SET MENU TIỆC 4: Món 03 -> Cá trắm chiên riềng, Món 09 -> Canh chua hải sản
  const setMenus = await prisma.menuCombo.findMany({
    where: { category: 'SET_TIEC' },
    orderBy: { displayOrder: 'asc' },
  });
  const set4 = setMenus.find((m) => m.displayOrder === 4 || m.name === 'SET MENU TIỆC 4') || setMenus[3];
  if (set4) {
    const dishes = JSON.parse(set4.dishes || '[]');
    if (dishes[2]) dishes[2] = { type: dishes[2].type || 'Món chính', name: 'Cá trắm chiên riềng' };
    if (dishes[8]) dishes[8] = { type: dishes[8].type || 'Canh', name: 'Canh chua hải sản' };
    const updatedSet4 = await prisma.menuCombo.update({
      where: { id: set4.id },
      data: { dishes: JSON.stringify(dishes) },
    });
    console.log('✅ Updated SET MENU TIỆC 4:', JSON.parse(updatedSet4.dishes).slice(0, 10));
  } else {
    console.warn('⚠️ SET MENU TIỆC 4 not found');
  }

  // 2. Update Thiên thần dẫn đường (kèm đàn violin)
  const addOns = await prisma.addOnService.findMany({ orderBy: { displayOrder: 'asc' } });
  const thienThan = addOns.find((a) => a.name.toLowerCase().includes('thiên thần'));
  if (thienThan) {
    const updatedAddon = await prisma.addOnService.update({
      where: { id: thienThan.id },
      data: {
        name: 'Thiên thần dẫn đường (kèm đàn violin)',
        category: 'Giải trí nâng cao',
        price: 1000000,
        unit: 'cặp',
        priceLabel: '1.000.000 - 1.500.000 VNĐ',
        description: '1.000.000 - 1.500.000 VNĐ / cặp (kèm đàn violin)',
      },
    });
    console.log('✅ Updated AddOnService:', {
      name: updatedAddon.name,
      priceLabel: updatedAddon.priceLabel,
      description: updatedAddon.description,
    });
  } else {
    console.warn('⚠️ Thiên thần AddOnService not found');
  }

  // 3. Update Address & Thiên thần in AiRule
  const rules = await prisma.aiRule.findMany();
  let updatedRulesCount = 0;
  for (const r of rules) {
    const nextAnswer = replaceThienThan(replaceAddress(r.answer));
    if (nextAnswer !== r.answer) {
      await prisma.aiRule.update({
        where: { id: r.id },
        data: { answer: nextAnswer },
      });
      updatedRulesCount++;
    }
  }
  console.log(`✅ Updated ${updatedRulesCount} AiRule rows`);

  // 4. Update Address in AiSystemConfig
  const configs = await prisma.aiSystemConfig.findMany();
  let updatedConfigCount = 0;
  for (const c of configs) {
    const nextPrompt = replaceThienThan(replaceAddress(c.systemPrompt));
    if (nextPrompt !== c.systemPrompt) {
      await prisma.aiSystemConfig.update({
        where: { id: c.id },
        data: { systemPrompt: nextPrompt },
      });
      updatedConfigCount++;
    }
  }
  console.log(`✅ Updated ${updatedConfigCount} AiSystemConfig rows`);
}

main()
  .catch((err) => {
    console.error('❌ Standardization failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
