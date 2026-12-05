import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');

    const menus = await prisma.menuCombo.findMany({
      where: {
        status: { in: ['PUBLISHED', 'ACTIVE'] },
        ...(category ? { category } : {})
      },
      orderBy: [{ displayOrder: 'asc' }]
    });
    return NextResponse.json(menus);
  } catch (error) {
    console.error('Error fetching guest menus:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
