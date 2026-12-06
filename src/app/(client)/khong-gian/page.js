import prisma from '@/lib/prisma';
import VenuesOverviewClient from './VenuesOverviewClient';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const metadata = {
  title: 'Hệ Thống 5 Không Gian Sảnh Tiệc & Hội Nghị | Golden Palace Nam Định',
  description:
    'Khám phá 5 không gian sảnh tiệc cưới và hội nghị sang trọng bậc nhất Nam Định tại Golden Palace: Hội trường Tầng 2, Tầng 3, Tầng 4, Quầy Bar Tầng 1 và Phòng VIP. Sức chứa từ 10 đến 750 khách với kiến trúc không cột chắn trần cao 7m.',
  openGraph: {
    title: 'Hệ Thống 5 Không Gian Sảnh Tiệc & Sự Kiện | Golden Palace Nam Định',
    description:
      'Trần cao 7m không cột chắn, màn hình LED P2.5 30m², giàn đèn bướm pha lê hoàng gia. Khám phá 5 không gian tiệc đẳng cấp tại 98 Đường Đông A, Phường Nam Định, Tỉnh Ninh Bình.',
    images: ['/images/hd-venues/tang-2-hd-15.jpg'],
  },
};

function safeParseArray(str) {
  try {
    const parsed = JSON.parse(str || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default async function KhongGianOverviewPage() {
  let dbVenues = [];
  try {
    dbVenues = await prisma.venue.findMany({
      where: {
        status: { in: ['ACTIVE', 'PUBLISHED'] },
      },
      orderBy: { displayOrder: 'asc' },
    });
  } catch (error) {
    console.error('Error fetching venues from DB:', error);
  }

  const venuesData = dbVenues.map((v) => {
    const images = safeParseArray(v.images);
    const features = safeParseArray(v.features);
    const minTables = Math.max(1, Math.ceil((v.minGuests || 10) / 10));
    const maxTables = Math.max(minTables, Math.ceil((v.maxGuests || 50) / 10));

    return {
      id: v.id,
      slug: v.slug || v.id,
      name: v.name,
      subTitle: v.subTitle || 'Không Gian Tiệc Cưới & Sự Kiện Đẳng Cấp',
      floorTag: v.floorTag || 'Golden Palace',
      badgeTag: v.badgeTag || '',
      category: v.category || 'LARGE',
      isWeddingVenue: v.isWeddingVenue !== false && v.slug !== 'phong-vip',
      capacityGuests: `${v.minGuests} - ${v.maxGuests} Khách`,
      capacityTables: v.slug === 'quay-bar' ? 'Tiệc đứng & Bàn tiệc' : `${minTables} - ${maxTables} Mâm`,
      ledHighlight: v.ledHighlight || v.servicesSummary || 'Âm thanh & Ánh sáng chuẩn',
      heroImage: images[0] || '/images/hd-venues/tang-2-hd-15.jpg',
      photoCount: images.length,
      description: v.description,
      features,
      bestFor: v.bestFor || '',
    };
  });

  return <VenuesOverviewClient venues={venuesData} />;
}
