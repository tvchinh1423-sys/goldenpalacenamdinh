const fs = require('fs');
const path = require('path');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  // 1. Create public Supabase Storage bucket 'venue-images' & permissive RLS policies for admin API
  await prisma.$executeRawUnsafe(`
    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    VALUES (
      'venue-images',
      'venue-images',
      true,
      10485760,
      ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
    )
    ON CONFLICT (id) DO UPDATE SET
      public = true,
      file_size_limit = 10485760;
  `);

  await prisma.$executeRawUnsafe(`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'venue_images_public_read'
      ) THEN
        CREATE POLICY "venue_images_public_read"
          ON storage.objects FOR SELECT
          USING (bucket_id = 'venue-images');
      END IF;

      IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'venue_images_api_insert'
      ) THEN
        CREATE POLICY "venue_images_api_insert"
          ON storage.objects FOR INSERT
          WITH CHECK (bucket_id = 'venue-images');
      END IF;

      IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'venue_images_api_update'
      ) THEN
        CREATE POLICY "venue_images_api_update"
          ON storage.objects FOR UPDATE
          USING (bucket_id = 'venue-images')
          WITH CHECK (bucket_id = 'venue-images');
      END IF;

      IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'venue_images_api_delete'
      ) THEN
        CREATE POLICY "venue_images_api_delete"
          ON storage.objects FOR DELETE
          USING (bucket_id = 'venue-images');
      END IF;
    END $$;
  `);

  // 2. Additive columns on site_configs (zero data loss)
  await prisma.$executeRawUnsafe(`
    ALTER TABLE site_configs
      ADD COLUMN IF NOT EXISTS program_title TEXT NOT NULL DEFAULT 'CHƯƠNG TRÌNH QUÀ TẶNG TIỆC CƯỚI 2027',
      ADD COLUMN IF NOT EXISTS catalogue_title TEXT NOT NULL DEFAULT 'Catalogue Tiệc Cưới 2027',
      ADD COLUMN IF NOT EXISTS addons_notes TEXT NOT NULL DEFAULT '[]',
      ADD COLUMN IF NOT EXISTS menu_sub_note TEXT NOT NULL DEFAULT 'Thực phẩm có thể điều chỉnh theo thời giá • Chưa gồm VAT 8%',
      ADD COLUMN IF NOT EXISTS drinks_sub_note TEXT NOT NULL DEFAULT 'Chốt theo số lượng thực tế sử dụng sau tiệc',
      ADD COLUMN IF NOT EXISTS drinks_note TEXT NOT NULL DEFAULT 'Nhà hàng không bán đồ uống theo thùng cố định — tiền đồ uống tính theo số lượng thực tế sử dụng sau tiệc. Phí mang vào đã bao gồm đá lạnh, ly cốc, nậm sứ đựng rượu mạnh và nhân viên phục vụ tận bàn (Chưa gồm 10% VAT đồ uống, 8% VAT nước lọc).';
  `);

  // 3. Backfill new site_configs columns from current PrintStudioConfig texts (preserving existing user edits)
  const pscRow = await prisma.$queryRawUnsafe(`SELECT layout FROM print_studio_configs WHERE id = 'default' LIMIT 1`);
  let studioTexts = {};
  if (Array.isArray(pscRow) && pscRow[0]?.layout) {
    try {
      const parsed = JSON.parse(pscRow[0].layout);
      studioTexts = parsed?.texts || {};
    } catch {}
  }

  const addonsNotesArr = [studioTexts.addonsPolicy1, studioTexts.addonsPolicy2]
    .map((s) => String(s || '').trim())
    .filter(Boolean);
  const finalAddonsNotes =
    addonsNotesArr.length > 0
      ? addonsNotesArr
      : [
          'Vòng ánh sáng laser trao nhẫn: TẶNG MIỄN PHÍ cho tiệc cưới chốt từ 400 khách trở lên.',
          'Toàn bộ dịch vụ Photobooth đã bao gồm 01 kỹ thuật viên túc trực, file mềm ảnh gốc, phụ kiện check-in & sổ lưu giữ kỷ niệm.',
        ];

  const rawTitle = String(studioTexts.coverTitle || 'CHƯƠNG TRÌNH QUÀ TẶNG TIỆC CƯỚI 2027').replace(/2026/g, '2027');
  const menuSubNote = String(
    studioTexts.menuSubNote || 'Thực phẩm có thể điều chỉnh theo thời giá • Chưa gồm VAT 8%'
  ).trim();
  const drinksSubNote =
    studioTexts.drinksSubNote !== undefined
      ? String(studioTexts.drinksSubNote).trim()
      : 'Chốt theo số lượng thực tế sử dụng sau tiệc';
  const drinksNote = String(
    studioTexts.drinksNoteBody ||
      'Nhà hàng không bán đồ uống theo thùng cố định — tiền đồ uống tính theo số lượng thực tế sử dụng sau tiệc. Phí mang vào đã bao gồm đá lạnh, ly cốc, nậm sứ đựng rượu mạnh và nhân viên phục vụ tận bàn (Chưa gồm 10% VAT đồ uống, 8% VAT nước lọc).'
  ).trim();

  await prisma.$executeRawUnsafe(
    `UPDATE site_configs
     SET program_title = $1,
         catalogue_title = $2,
         addons_notes = $3,
         menu_sub_note = $4,
         drinks_sub_note = $5,
         drinks_note = $6
     WHERE id = 'default'`,
    rawTitle,
    'Catalogue Tiệc Cưới 2027',
    JSON.stringify(finalAddonsNotes),
    menuSubNote,
    drinksSubNote,
    drinksNote
  );

  // Sync PrintStudioConfig coverTitle 2026 -> 2027 if needed
  if (Array.isArray(pscRow) && pscRow[0]?.layout) {
    try {
      const parsed = JSON.parse(pscRow[0].layout);
      if (parsed?.texts?.coverTitle?.includes('2026')) {
        parsed.texts.coverTitle = parsed.texts.coverTitle.replace(/2026/g, '2027');
        await prisma.printStudioConfig.update({
          where: { id: 'default' },
          data: { layout: JSON.stringify(parsed) },
        });
      }
    } catch {}
  }

  // 4. Append-only restore of the 10 missing tang-2 HD photos from public/images/hd-venues (NEVER drop/overwrite existing!)
  const tang2 = await prisma.venue.findFirst({ where: { slug: 'tang-2' } });
  if (tang2) {
    let curImgs = [];
    try {
      curImgs = JSON.parse(tang2.images || '[]');
    } catch {
      curImgs = [];
    }
    const hdDir = path.join(process.cwd(), 'public', 'images', 'hd-venues');
    const diskTang2 = fs
      .readdirSync(hdDir)
      .filter((f) => f.startsWith('tang-2-hd-') && /\.(jpg|jpeg|png|webp)$/i.test(f))
      .sort((a, b) => {
        const na = parseInt(a.match(/(\d+)/)?.[1] || '0', 10);
        const nb = parseInt(b.match(/(\d+)/)?.[1] || '0', 10);
        return na - nb;
      })
      .map((f) => `/images/hd-venues/${f}`);

    const missing = diskTang2.filter((u) => !curImgs.includes(u));
    if (missing.length > 0) {
      const merged = [...curImgs, ...missing];
      await prisma.venue.update({
        where: { id: tang2.id },
        data: { images: JSON.stringify(merged) },
      });
      console.log(`Restored ${missing.length} missing tang-2 photos. Total tang-2 photos: ${merged.length}`);
    } else {
      console.log(`tang-2 already has all ${curImgs.length} photos.`);
    }
  }

  // Verification output
  const buckets = await prisma.$queryRawUnsafe(`SELECT id, name, public FROM storage.buckets`);
  console.log('Buckets:', buckets);
  const sc = await prisma.$queryRawUnsafe(
    `SELECT program_title, catalogue_title, addons_notes, menu_sub_note, drinks_sub_note, drinks_note FROM site_configs WHERE id = 'default'`
  );
  console.log('SiteConfig new cols:', sc);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
