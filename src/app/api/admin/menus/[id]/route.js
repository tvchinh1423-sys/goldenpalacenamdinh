import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';

export async function GET(request, { params }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const item = await prisma.menuCombo.findUnique({ where: { id } });
    if (!item) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json(item);
  } catch (error) {
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function PUT(request, { params }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const data = {};
    if (body.name !== undefined) data.name = body.name;
    if (body.category !== undefined) data.category = body.category;
    if (body.subtitle !== undefined) data.subtitle = body.subtitle;
    if (body.estimatedPrice !== undefined) data.estimatedPrice = Number(body.estimatedPrice) || 0;
    if (body.priceLabel !== undefined) data.priceLabel = body.priceLabel;
    if (body.dishes !== undefined) {
      data.dishes = typeof body.dishes === 'string' ? body.dishes : JSON.stringify(body.dishes);
    }
    if (body.images !== undefined) {
      data.images = typeof body.images === 'string' ? body.images : JSON.stringify(body.images);
    }
    if (body.displayOrder !== undefined) data.displayOrder = Number(body.displayOrder) || 0;
    if (body.status !== undefined) data.status = body.status;

    const item = await prisma.menuCombo.update({
      where: { id },
      data
    });
    return NextResponse.json(item);
  } catch (error) {
    console.error('Error updating MenuCombo:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    await prisma.menuCombo.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
