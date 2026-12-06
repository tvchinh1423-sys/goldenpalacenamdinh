import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const weddingOnly = searchParams.get('weddingOnly') === 'true';

    const venues = await prisma.venue.findMany({
      where: {
        status: { in: ['PUBLISHED', 'ACTIVE'] },
        ...(weddingOnly
          ? {
              isWeddingVenue: true,
              slug: { not: 'phong-vip' },
            }
          : {}),
      },
      include: {
        pricings: {
          where: {
            status: { in: ['PUBLISHED', 'ACTIVE'] },
          },
          orderBy: { guestRangeMin: 'asc' },
        },
      },
      orderBy: { displayOrder: 'asc' },
    });

    return NextResponse.json(venues);
  } catch (error) {
    console.error('Error fetching guest venues:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
