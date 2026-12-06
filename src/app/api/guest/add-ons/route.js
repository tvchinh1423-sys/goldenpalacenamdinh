import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { groupAndSortAddOns } from '@/lib/addon-utils';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    const addons = await prisma.addOnService.findMany({
      where: { status: { in: ['PUBLISHED', 'ACTIVE'] }, isAvailable: true },
      orderBy: { displayOrder: 'asc' },
    });

    const { orderedAll } = groupAndSortAddOns(addons);
    return NextResponse.json(orderedAll);
  } catch (error) {
    console.error('Failed to fetch add-ons:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
