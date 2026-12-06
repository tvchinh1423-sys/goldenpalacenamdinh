import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');

    const items = await prisma.menuCombo.findMany({
      where: category ? { category } : undefined,
      orderBy: [{ category: 'asc' }, { displayOrder: 'asc' }]
    });
    return NextResponse.json(items);
  } catch (error) {
    console.error('Error fetching admin menus:', error);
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
      category: body.category || 'SET_TIEC',
      subtitle: body.subtitle || null,
      estimatedPrice: Number(body.estimatedPrice) || 0,
      priceLabel: body.priceLabel || null,
      dishes: typeof body.dishes === 'string' ? body.dishes : JSON.stringify(body.dishes || []),
      images: typeof body.images === 'string' ? body.images : JSON.stringify(body.images || []),
      displayOrder: Number(body.displayOrder) || 0,
      status: body.status || 'PUBLISHED',
    };

    const item = await prisma.menuCombo.create({ data });
    return NextResponse.json(item, { status: 201 });
  } catch (error) {
    console.error('Error creating MenuCombo:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
