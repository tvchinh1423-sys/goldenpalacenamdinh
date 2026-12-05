import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function sitemap() {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://goldenpalacenamdinh.com';

  const staticRoutes = [
    '',
    '/dich-vu',
    '/khong-gian',
    '/thuc-don',
    '/du-toan-chi-phi',
    '/ca-nhan-hoa',
    '/catalogue-tiec-cuoi',
    '/cam-nang',
    '/thiep',
  ];

  const currentDate = new Date().toISOString();
  const entries = staticRoutes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: currentDate,
    changeFrequency: route === '' ? 'daily' : 'weekly',
    priority: route === '' ? 1.0 : 0.8,
  }));

  try {
    const posts = await prisma.post.findMany({
      where: { published: true },
      select: { slug: true, updatedAt: true },
    });
    for (const p of posts) {
      entries.push({
        url: `${baseUrl}/cam-nang/${p.slug}`,
        lastModified: p.updatedAt.toISOString(),
        changeFrequency: 'weekly',
        priority: 0.7,
      });
    }
  } catch (e) {
    console.error('Sitemap post query error:', e);
  }

  return entries;
}
