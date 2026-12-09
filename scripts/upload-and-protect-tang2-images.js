const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const SOURCE_DIR = '/Users/vanchiinh_/Downloads/Đặt tiệc - Golden Palace/ảnh tầng 2 mới';
const BUCKET = 'venue-images';
const FOLDER = 'tang-2-new';

async function main() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL or Supabase key in .env');
  }
  if (!fs.existsSync(SOURCE_DIR)) {
    throw new Error(`Source directory not found: ${SOURCE_DIR}`);
  }

  const TMP_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'gp-tang2-upload-'));

  const files = fs
    .readdirSync(SOURCE_DIR)
    .filter((f) => /\.(jpe?g|png|webp)$/i.test(f) && !f.startsWith('.'))
    .sort((a, b) => a.localeCompare(b, 'en'));

  if (files.length === 0) {
    throw new Error(`No image files found in ${SOURCE_DIR}`);
  }

  console.log(`[1] Found ${files.length} source files in "${SOURCE_DIR}" (tmp=${TMP_DIR})`);

  const uploadedUrls = [];
  const uploadedPaths = [];

  try {
    // Resize & upload sequentially
    for (let i = 0; i < files.length; i++) {
      const fileName = files[i];
      const srcPath = path.join(SOURCE_DIR, fileName);
      const baseLower = path.parse(fileName).name.toLowerCase().replace(/[^a-z0-9-_]/g, '-');
      const idxStr = String(i + 1).padStart(2, '0');
      const outName = `tang-2-new-${idxStr}-${baseLower}.jpg`;
      const outPath = path.join(TMP_DIR, outName);

      fs.mkdirSync(TMP_DIR, { recursive: true });
      const sipsOut = execFileSync(
        'sips',
        ['-Z', '1800', '-s', 'format', 'jpeg', '-s', 'formatOptions', '86', srcPath, '--out', outPath],
        { encoding: 'utf8' }
      );
      if (!fs.existsSync(outPath)) {
        throw new Error(`sips did not produce ${outPath}. output=${sipsOut}`);
      }

      const fileBuffer = fs.readFileSync(outPath);
      const objectPath = `${FOLDER}/${outName}`;

      const uploadRes = await fetch(`${supabaseUrl}/storage/v1/object/${BUCKET}/${objectPath}`, {
        method: 'POST',
        headers: {
          apikey: supabaseKey,
          Authorization: `Bearer ${supabaseKey}`,
          'Content-Type': 'image/jpeg',
          'Cache-Control': '31536000',
          'x-upsert': 'true',
        },
        body: fileBuffer,
      });

      if (!uploadRes.ok) {
        const errText = await uploadRes.text();
        throw new Error(`Upload failed for ${objectPath} (${uploadRes.status}): ${errText}`);
      }

      const publicUrl = `${supabaseUrl}/storage/v1/object/public/${BUCKET}/${objectPath}`;
      const verifyRes = await fetch(publicUrl, { method: 'HEAD' });
      const contentType = verifyRes.headers.get('content-type') || '';
      if (!verifyRes.ok || !contentType.startsWith('image/jpeg')) {
        throw new Error(`Public verify failed for ${publicUrl}: status=${verifyRes.status}, type=${contentType}`);
      }

      uploadedUrls.push(publicUrl);
      uploadedPaths.push(objectPath);
      console.log(
        `  [${idxStr}/${files.length}] Uploaded ${(fileBuffer.length / 1024).toFixed(0)} KB -> ${publicUrl}`
      );
    }

    // 5. Update DB tang-2: prepend 19 new URLs before existing ones (deduplicated)
    const tang2 = await prisma.venue.findUnique({ where: { slug: 'tang-2' } });
    if (!tang2) throw new Error('Venue tang-2 not found in DB');

    let existingImgs = [];
    try {
      const parsed = JSON.parse(tang2.images || '[]');
      if (Array.isArray(parsed)) existingImgs = parsed;
    } catch {
      existingImgs = [];
    }

    const mergedImgs = [
      ...uploadedUrls,
      ...existingImgs.filter((url) => !uploadedUrls.includes(url)),
    ];

    await prisma.venue.update({
      where: { id: tang2.id },
      data: { images: JSON.stringify(mergedImgs) },
    });
    console.log(`[2] Updated venues(tang-2): ${uploadedUrls.length} new + ${existingImgs.length} existing -> ${mergedImgs.length} total`);

    // 6. Layer 1: Lock Supabase Storage RLS (remove anon DELETE & UPDATE policies)
    await prisma.$executeRawUnsafe(`DROP POLICY IF EXISTS venue_images_api_delete ON storage.objects;`);
    await prisma.$executeRawUnsafe(`DROP POLICY IF EXISTS venue_images_api_update ON storage.objects;`);
    console.log('[3] Layer 1 Storage RLS lock applied (dropped DELETE and UPDATE policies on storage.objects)');

    // 7. Layer 2: Create venue_image_backups table + BEFORE UPDATE OR DELETE trigger
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS public.venue_image_backups (
        id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
        venue_id text NOT NULL,
        venue_slug text,
        images_json text NOT NULL,
        image_count integer NOT NULL DEFAULT 0,
        reason text NOT NULL DEFAULT 'auto-trigger',
        created_at timestamptz NOT NULL DEFAULT now()
      );
    `);

    await prisma.$executeRawUnsafe(`
      CREATE OR REPLACE FUNCTION public.backup_venue_images_fn()
      RETURNS trigger
      LANGUAGE plpgsql
      AS $$
      DECLARE
        v_count integer := 0;
        v_images text := COALESCE(OLD.images, '[]');
      BEGIN
        IF (TG_OP = 'DELETE') OR (OLD.images IS DISTINCT FROM NEW.images) THEN
          BEGIN
            v_count := jsonb_array_length(v_images::jsonb);
          EXCEPTION WHEN OTHERS THEN
            v_count := 0;
          END;
          INSERT INTO public.venue_image_backups (venue_id, venue_slug, images_json, image_count, reason)
          VALUES (OLD.id, OLD.slug, v_images, v_count, 'trigger-' || lower(TG_OP));
        END IF;
        IF TG_OP = 'DELETE' THEN
          RETURN OLD;
        END IF;
        RETURN NEW;
      END;
      $$;
    `);

    await prisma.$executeRawUnsafe(`DROP TRIGGER IF EXISTS trg_backup_venue_images ON public.venues;`);
    await prisma.$executeRawUnsafe(`
      CREATE TRIGGER trg_backup_venue_images
      BEFORE UPDATE OR DELETE ON public.venues
      FOR EACH ROW
      EXECUTE FUNCTION public.backup_venue_images_fn();
    `);

    // Insert initial protected-snapshot-2026-12-09 for all current venues
    const allVenues = await prisma.venue.findMany({
      select: { id: true, slug: true, images: true },
    });
    for (const v of allVenues) {
      let cnt = 0;
      try {
        const arr = JSON.parse(v.images || '[]');
        if (Array.isArray(arr)) cnt = arr.length;
      } catch {
        cnt = 0;
      }
      await prisma.$executeRawUnsafe(
        `INSERT INTO public.venue_image_backups (venue_id, venue_slug, images_json, image_count, reason) VALUES ($1, $2, $3, $4, $5)`,
        v.id,
        v.slug || '',
        v.images || '[]',
        cnt,
        'protected-snapshot-2026-12-09'
      );
    }
    console.log(`[4] Layer 2 PostgreSQL backup table & trigger created (${allVenues.length} venue snapshots saved)`);

    // 9. Verify anon DELETE is rejected and public URL still returns 200
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const testObjectPath = uploadedPaths[0];
    const delRes = await fetch(`${supabaseUrl}/storage/v1/object/${BUCKET}/${testObjectPath}`, {
      method: 'DELETE',
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
      },
    });
    const delText = await delRes.text();
    const stillExistsRes = await fetch(`${supabaseUrl}/storage/v1/object/public/${BUCKET}/${testObjectPath}`, {
      method: 'HEAD',
    });
    console.log(`[5] Anon DELETE test: status=${delRes.status} body=${delText} | Public HEAD after DELETE attempt: ${stillExistsRes.status}`);
    if (!stillExistsRes.ok) {
      throw new Error(`CRITICAL: Public object was deleted! HEAD status=${stillExistsRes.status}`);
    }
  } finally {
    fs.rmSync(TMP_DIR, { recursive: true, force: true });
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('FAILED:', err);
  process.exit(1);
});
