import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

// GET /api/admin/venues
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const venues = await prisma.venue.findMany({
      orderBy: { displayOrder: 'asc' },
      include: {
        pricings: {
          orderBy: { guestRangeMin: 'asc' }
        }
      }
    });
    return NextResponse.json(venues);
  } catch (error) {
    console.error('Error fetching venues:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// POST /api/admin/venues
export async function POST(request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const venue = await prisma.venue.create({
      data: {
        name: body.name,
        slug: body.slug || null,
        subTitle: body.subTitle || null,
        floorTag: body.floorTag || null,
        badgeTag: body.badgeTag || null,
        category: body.category || 'LARGE',
        purpose: body.purpose || 'Tiệc',
        ledHighlight: body.ledHighlight || null,
        servicesSummary: body.servicesSummary || null,
        decorPolicy: body.decorPolicy || null,
        bestFor: body.bestFor || null,
        description: body.description || '',
        features: typeof body.features === 'string' ? body.features : JSON.stringify(body.features || []),
        images: typeof body.images === 'string' ? body.images : JSON.stringify(body.images || []),
        minGuests: Number(body.minGuests) || 10,
        maxGuests: Number(body.maxGuests) || 100,
        displayOrder: Number(body.displayOrder) || 0,
        status: body.status || 'DRAFT',
        fixedPackageName: body.fixedPackageName || null,
        fixedPackageDesc: body.fixedPackageDesc || null,
        fixedPackageItems:
          typeof body.fixedPackageItems === 'string'
            ? body.fixedPackageItems
            : JSON.stringify(body.fixedPackageItems || []),
        fixedPackageListedTotal:
          body.fixedPackageListedTotal !== undefined && body.fixedPackageListedTotal !== null && body.fixedPackageListedTotal !== ''
            ? Number(body.fixedPackageListedTotal)
            : null,
        fixedPackagePromoPrice:
          body.fixedPackagePromoPrice !== undefined && body.fixedPackagePromoPrice !== null && body.fixedPackagePromoPrice !== ''
            ? Number(body.fixedPackagePromoPrice)
            : null,
        fixedPackageDiscountNote: body.fixedPackageDiscountNote || null,
      }
    });

    return NextResponse.json(venue, { status: 201 });
  } catch (error) {
    console.error('Error creating venue:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
