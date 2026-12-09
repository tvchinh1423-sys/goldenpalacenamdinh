import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import prisma from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { syncVenuePricingsWithPromo } from '@/lib/venue-sync';

export async function GET(request, { params }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const venue = await prisma.venue.findUnique({
      where: { id },
      include: {
        pricings: {
          orderBy: { guestRangeMin: 'asc' }
        }
      }
    });

    if (!venue) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    return NextResponse.json(venue);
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
    const updateData = {};

    const stringFields = [
      'name',
      'slug',
      'subTitle',
      'floorTag',
      'badgeTag',
      'category',
      'purpose',
      'ledHighlight',
      'servicesSummary',
      'decorPolicy',
      'bestFor',
      'description',
      'status',
      'fixedPackageName',
      'fixedPackageDesc',
      'fixedPackageDiscountNote'
    ];

    for (const f of stringFields) {
      if (body[f] !== undefined) {
        updateData[f] = body[f];
      }
    }

    if (body.minGuests !== undefined) updateData.minGuests = Number(body.minGuests);
    if (body.maxGuests !== undefined) updateData.maxGuests = Number(body.maxGuests);
    if (body.displayOrder !== undefined) updateData.displayOrder = Number(body.displayOrder);
    if (body.isWeddingVenue !== undefined) updateData.isWeddingVenue = Boolean(body.isWeddingVenue);
    if (body.images !== undefined) {
      updateData.images = typeof body.images === 'string' ? body.images : JSON.stringify(body.images);
    }
    if (body.features !== undefined) {
      updateData.features = typeof body.features === 'string' ? body.features : JSON.stringify(body.features);
    }
    if (body.fixedPackageItems !== undefined) {
      updateData.fixedPackageItems =
        typeof body.fixedPackageItems === 'string'
          ? body.fixedPackageItems
          : JSON.stringify(body.fixedPackageItems);
    }
    if (body.fixedPackageListedTotal !== undefined) {
      updateData.fixedPackageListedTotal =
        body.fixedPackageListedTotal === null || body.fixedPackageListedTotal === ''
          ? null
          : Number(body.fixedPackageListedTotal);
    }
    if (body.fixedPackagePromoPrice !== undefined) {
      updateData.fixedPackagePromoPrice =
        body.fixedPackagePromoPrice === null || body.fixedPackagePromoPrice === ''
          ? null
          : Number(body.fixedPackagePromoPrice);
    }

    const existing = await prisma.venue.findUnique({
      where: { id },
      select: {
        minGuests: true,
        maxGuests: true,
        fixedPackagePromoPrice: true,
      },
    });

    const updatedVenue = await prisma.venue.update({
      where: { id },
      data: updateData,
    });

    if (
      updatedVenue.isWeddingVenue !== false &&
      updatedVenue.slug !== 'phong-vip' &&
      (body.fixedPackagePromoPrice !== undefined ||
        body.minGuests !== undefined ||
        body.maxGuests !== undefined)
    ) {
      await syncVenuePricingsWithPromo(
        prisma,
        id,
        existing,
        updatedVenue.fixedPackagePromoPrice,
        updatedVenue.minGuests,
        updatedVenue.maxGuests
      );
    }

    const venue = await prisma.venue.findUnique({
      where: { id },
      include: {
        pricings: {
          orderBy: { guestRangeMin: 'asc' },
        },
      },
    });

    try {
      revalidatePath('/', 'layout');
    } catch {}

    return NextResponse.json(venue);
  } catch (error) {
    console.error('Failed to update venue:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function PATCH(request, { params }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { appendImages } = body;

    if (!Array.isArray(appendImages)) {
      return NextResponse.json({ error: 'appendImages must be an array' }, { status: 400 });
    }

    const existing = await prisma.venue.findUnique({
      where: { id },
      select: { images: true }
    });

    if (!existing) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    let currentImages = [];
    try {
      currentImages = JSON.parse(existing.images || '[]');
    } catch {
      currentImages = [];
    }

    const merged = [...currentImages, ...appendImages];
    const venue = await prisma.venue.update({
      where: { id },
      data: { images: JSON.stringify(merged) }
    });

    try {
      revalidatePath('/', 'layout');
    } catch {}

    return NextResponse.json(venue);
  } catch (error) {
    console.error('Failed to append venue images:', error);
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
    await prisma.venue.delete({
      where: { id }
    });

    try {
      revalidatePath('/', 'layout');
    } catch {}

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
