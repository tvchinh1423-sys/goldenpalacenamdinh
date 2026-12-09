import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const ALLOWED_MIME_EXT = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

function sanitizeFolder(raw = 'general') {
  return String(raw || 'general')
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'general';
}

function normalizeMime(mime = '') {
  const clean = String(mime || '').toLowerCase().split(';')[0].trim();
  if (clean === 'image/jpg') return 'image/jpeg';
  if (ALLOWED_MIME_EXT[clean]) return clean;
  return 'image/jpeg';
}

export async function POST(request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user?.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return NextResponse.json(
      { error: 'Thiếu cấu hình NEXT_PUBLIC_SUPABASE_URL / key cho Supabase Storage' },
      { status: 500 }
    );
  }

  try {
    const contentType = request.headers.get('content-type') || '';
    let buffer = null;
    let mimeType = 'image/jpeg';
    let folder = 'venues';

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const file = formData.get('file');
      folder = sanitizeFolder(formData.get('folder') || 'venues');
      if (!file || typeof file.arrayBuffer !== 'function') {
        return NextResponse.json({ error: 'Không tìm thấy tệp ảnh tải lên' }, { status: 400 });
      }
      mimeType = normalizeMime(file.type);
      const ab = await file.arrayBuffer();
      buffer = Buffer.from(ab);
    } else {
      const body = await request.json();
      folder = sanitizeFolder(body?.folder || 'venues');
      const dataUrl = String(body?.dataUrl || '');
      const match = dataUrl.match(/^data:([^;,]*);base64,(.+)$/);
      if (!match) {
        return NextResponse.json({ error: 'Dữ liệu ảnh không hợp lệ' }, { status: 400 });
      }
      mimeType = normalizeMime(match[1]);
      buffer = Buffer.from(match[2], 'base64');
    }

    if (!buffer || buffer.length === 0) {
      return NextResponse.json({ error: 'Tệp ảnh rỗng' }, { status: 400 });
    }

    const ext = ALLOWED_MIME_EXT[mimeType] || 'jpg';
    const rand = Math.random().toString(36).slice(2, 8);
    const objectPath = `${folder}/${Date.now()}-${rand}.${ext}`;

    const uploadRes = await fetch(
      `${supabaseUrl}/storage/v1/object/venue-images/${objectPath}`,
      {
        method: 'POST',
        headers: {
          apikey: supabaseKey,
          Authorization: `Bearer ${supabaseKey}`,
          'Content-Type': mimeType,
          'x-upsert': 'true',
        },
        body: buffer,
      }
    );

    if (!uploadRes.ok) {
      const errText = await uploadRes.text();
      console.error('Supabase Storage upload error:', uploadRes.status, errText);
      return NextResponse.json(
        { error: `Lỗi tải ảnh lên Supabase Storage (${uploadRes.status})` },
        { status: 500 }
      );
    }

    const publicUrl = `${supabaseUrl}/storage/v1/object/public/venue-images/${objectPath}`;
    return NextResponse.json({ success: true, url: publicUrl, path: objectPath });
  } catch (err) {
    console.error('POST /api/admin/upload-image error:', err);
    return NextResponse.json(
      { error: err.message || 'Lỗi tải ảnh lên máy chủ lưu trữ' },
      { status: 500 }
    );
  }
}
