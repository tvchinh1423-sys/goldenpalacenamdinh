import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth-options';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const feedbacks = await prisma.websiteFeedback.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ success: true, feedbacks });
  } catch (e) {
    console.error('Error fetching feedbacks:', e);
    return NextResponse.json({ success: false, feedbacks: [] }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const body = await req.json();
    const { category, content, name, phone, email } = body;

    if (!content || !String(content).trim()) {
      return NextResponse.json(
        { success: false, message: 'Vui lòng nhập nội dung phản hồi' },
        { status: 400 }
      );
    }

    const created = await prisma.websiteFeedback.create({
      data: {
        category: category || 'Góp ý chung',
        content: String(content).trim(),
        name: name?.trim() || 'Khách hàng ẩn danh',
        phone: phone?.trim() || 'Không cung cấp',
        email: email?.trim() || null,
      },
    });

    return NextResponse.json({
      success: true,
      feedback: created,
      message: 'Cảm ơn quý khách đã gửi phản hồi cho Golden Palace!',
    });
  } catch (e) {
    console.error('Error creating feedback:', e);
    return NextResponse.json({ success: false, message: 'Lỗi server' }, { status: 500 });
  }
}

export async function PATCH(req) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id, isRead } = await req.json();
    if (!id) return NextResponse.json({ success: false, message: 'Missing id' }, { status: 400 });

    const updated = await prisma.websiteFeedback.update({
      where: { id },
      data: { isRead: Boolean(isRead) },
    });
    return NextResponse.json({ success: true, feedback: updated });
  } catch (e) {
    console.error('Error updating feedback:', e);
    return NextResponse.json({ success: false, message: 'Lỗi server' }, { status: 500 });
  }
}

export async function DELETE(req) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ success: false, message: 'Missing id' }, { status: 400 });

    await prisma.websiteFeedback.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error('Error deleting feedback:', e);
    return NextResponse.json({ success: false, message: 'Lỗi server' }, { status: 500 });
  }
}
