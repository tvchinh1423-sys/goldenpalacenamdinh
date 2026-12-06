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
    const items = await prisma.beverageItem.findMany({
      orderBy: [{ isCorkageFee: 'asc' }, { displayOrder: 'asc' }]
    });
    return NextResponse.json(items);
  } catch (error) {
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
    const data = {
      name: body.name,
      category: body.category || (body.isCorkageFee ? 'Phí mang vào' : 'Nước ngọt & Nước lọc'),
      price: Number(body.price) || 0,
      unit: body.unit || null,
      priceLabel: body.priceLabel || null,
      isCorkageFee: Boolean(body.isCorkageFee),
      displayOrder: Number(body.displayOrder) || 0,
      status: body.status || 'PUBLISHED',
    };

    const item = await prisma.beverageItem.create({ data });
    return NextResponse.json(item, { status: 201 });
  } catch (error) {
    console.error('Error creating BeverageItem:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
