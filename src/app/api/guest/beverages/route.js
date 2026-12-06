import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    const beverages = await prisma.beverageItem.findMany({
      where: { status: { in: ['PUBLISHED', 'ACTIVE'] } },
      orderBy: [{ isCorkageFee: 'asc' }, { displayOrder: 'asc' }]
    });
    return NextResponse.json(beverages);
  } catch (error) {
    console.error('Error fetching guest beverages:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
