import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const items = await prisma.addOnService.findMany({
      orderBy: { displayOrder: 'asc' },
    });
    return NextResponse.json(items);
  } catch (error) {
    console.error('Error fetching admin add-ons:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const priceNum = Number(body.price) || 0;
    const unit = body.unit || 'lần';
    const priceLabel =
      body.priceLabel?.trim() ||
      (priceNum > 0
        ? `${new Intl.NumberFormat('vi-VN').format(priceNum)} VNĐ / ${unit}`
        : 'Liên hệ');

    const data = {
      name: body.name,
      category: body.category || 'Dịch vụ nâng cao',
      price: priceNum,
      unit,
      priceLabel,
      description: body.description || priceLabel,
      displayOrder: Number(body.displayOrder) || 0,
      isAvailable: body.isAvailable !== undefined ? Boolean(body.isAvailable) : true,
      status: body.status || 'PUBLISHED',
    };

    const item = await prisma.addOnService.create({ data });
    return NextResponse.json(item, { status: 201 });
  } catch (error) {
    console.error('Error creating AddOnService:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
