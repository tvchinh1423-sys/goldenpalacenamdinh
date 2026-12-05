import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    const addons = await prisma.addOnService.findMany({
      where: { status: { in: ['PUBLISHED', 'ACTIVE'] }, isAvailable: true },
      orderBy: { displayOrder: 'asc' },
    });

    return NextResponse.json(addons);
  } catch (error) {
    console.error('Failed to fetch add-ons:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
