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
    const pricings = await prisma.venuePricing.findMany({
      where: { venueId: id },
      orderBy: { guestRangeMin: 'asc' }
    });
    return NextResponse.json(pricings);
  } catch (error) {
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(request, { params }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { guestRangeMin, guestRangeMax, price, effectiveFrom, effectiveTo, status } = body;

    const pricing = await prisma.venuePricing.create({
      data: {
        venueId: id,
        guestRangeMin: Number(guestRangeMin),
        guestRangeMax: Number(guestRangeMax),
        price: Number(price),
        effectiveFrom: effectiveFrom ? new Date(effectiveFrom) : new Date(),
        effectiveTo: effectiveTo ? new Date(effectiveTo) : null,
        status: status || 'PUBLISHED',
      }
    });

    return NextResponse.json(pricing, { status: 201 });
  } catch (error) {
    console.error('Error creating venue pricing:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function PUT(request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { pricingId, guestRangeMin, guestRangeMax, price, status } = body;
    if (!pricingId) {
      return NextResponse.json({ error: 'Missing pricingId' }, { status: 400 });
    }

    const pricing = await prisma.venuePricing.update({
      where: { id: pricingId },
      data: {
        ...(guestRangeMin !== undefined ? { guestRangeMin: Number(guestRangeMin) } : {}),
        ...(guestRangeMax !== undefined ? { guestRangeMax: Number(guestRangeMax) } : {}),
        ...(price !== undefined ? { price: Number(price) } : {}),
        ...(status !== undefined ? { status } : {}),
      }
    });

    return NextResponse.json(pricing);
  } catch (error) {
    console.error('Error updating venue pricing:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function DELETE(request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const pricingId = searchParams.get('pricingId');
    if (!pricingId) {
      return NextResponse.json({ error: 'Missing pricingId' }, { status: 400 });
    }

    await prisma.venuePricing.delete({
      where: { id: pricingId }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting venue pricing:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
