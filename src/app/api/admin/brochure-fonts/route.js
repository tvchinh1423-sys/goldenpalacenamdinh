import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const GOOGLE_FONTS_CSS_URL =
  'https://fonts.googleapis.com/css2?family=Montserrat:ital,wght@0,300..800;1,400..600&family=Playfair+Display:ital,wght@0,400..800;1,400..700&display=block';

const CHROME_WOFF2_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

const ALLOWED_SUBSETS = new Set(['vietnamese', 'latin-ext', 'latin']);

let cachedPayload = null;

async function buildEmbeddedFontsPayload() {
  const cssRes = await fetch(GOOGLE_FONTS_CSS_URL, {
    headers: {
      'User-Agent': CHROME_WOFF2_UA,
      Accept: 'text/css,*/*;q=0.1',
    },
    cache: 'no-store',
  });

  if (!cssRes.ok) {
    throw new Error(`Không thể tải bảng mã font Google (${cssRes.status})`);
  }

  const rawCss = await cssRes.text();
  const blockRegex = /(?:\/\*\s*([a-z0-9-]+)\s*\*\/\s*)?@font-face\s*\{([^}]+)\}/gi;
  const matchedBlocks = [];
  let match;
  while ((match = blockRegex.exec(rawCss)) !== null) {
    const subset = String(match[1] || '').toLowerCase();
    const body = match[2] || '';
    if (subset && !ALLOWED_SUBSETS.has(subset)) continue;
    matchedBlocks.push({ subset: subset || 'default', body });
  }

  if (matchedBlocks.length === 0) {
    throw new Error('Không phân tích được khối @font-face nào từ stylesheet');
  }

  const binaryCache = new Map();
  const embeddedBlocks = [];

  for (const blk of matchedBlocks) {
    const urlMatch = blk.body.match(/url\((['"]?)(https:\/\/[^)'"]+\.woff2[^)'"]*)\1\)/i);
    if (!urlMatch || !urlMatch[2]) continue;

    const fontUrl = urlMatch[2];
    let dataUri = binaryCache.get(fontUrl);
    if (!dataUri) {
      const binRes = await fetch(fontUrl, { cache: 'no-store' });
      if (!binRes.ok) {
        throw new Error(`Không thể tải tệp font WOFF2 (${binRes.status}): ${fontUrl}`);
      }
      const arrBuf = await binRes.arrayBuffer();
      const b64 = Buffer.from(arrBuf).toString('base64');
      dataUri = `data:font/woff2;base64,${b64}`;
      binaryCache.set(fontUrl, dataUri);
    }

    let nextBody = blk.body.replace(urlMatch[0], `url("${dataUri}")`);
    if (/font-display\s*:/i.test(nextBody)) {
      nextBody = nextBody.replace(/font-display\s*:[^;]+;/i, 'font-display: block;');
    } else {
      nextBody = `${nextBody.trim()}\n  font-display: block;`;
    }

    embeddedBlocks.push(`/* ${blk.subset} */\n@font-face {\n${nextBody.trim()}\n}`);
  }

  const css = embeddedBlocks.join('\n\n');
  return {
    success: true,
    css,
    fontFaceCount: embeddedBlocks.length,
    families: ['Montserrat', 'Playfair Display'],
    byteLength: Buffer.byteLength(css, 'utf8'),
  };
}

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || !['ADMIN', 'STAFF'].includes(session.user?.role)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    if (!cachedPayload) {
      cachedPayload = await buildEmbeddedFontsPayload();
    }
    return NextResponse.json(cachedPayload);
  } catch (err) {
    console.error('GET /api/admin/brochure-fonts error:', err);
    return NextResponse.json(
      { error: err.message || 'Lỗi đóng gói font offline' },
      { status: 500 }
    );
  }
}
