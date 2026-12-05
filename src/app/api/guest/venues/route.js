import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    const venues = await prisma.venue.findMany({
      where: {
        status: { in: ['PUBLISHED', 'ACTIVE'] }
      },
      include: {
        pricings: {
          where: {
            status: { in: ['PUBLISHED', 'ACTIVE'] }
          },
          orderBy: { guestRangeMin: 'asc' }
        }
      },
      orderBy: { displayOrder: 'asc' }
    });

    return NextResponse.json(venues);
  } catch (error) {
    console.error('Error fetching guest venues:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
