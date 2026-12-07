import Link from 'next/link';
import { notFound } from 'next/navigation';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function renderInlineMarkdown(text) {
  const parts = [];
  const regex = /(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match;
  let keyIdx = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**')) {
      parts.push(<strong key={keyIdx++} className="font-semibold text-gray-900">{token.slice(2, -2)}</strong>);
    } else if (token.startsWith('[')) {
      const m = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (m) {
        parts.push(
          <Link key={keyIdx++} href={m[2]} className="text-[#a66a3a] font-semibold underline hover:text-[#e3a638]">
            {m[1]}
          </Link>
        );
      } else {
        parts.push(token);
      }
    }
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

function ArticleContentRenderer({ content }) {
  const lines = String(content || '').split('\n');
  return (
    <div className="space-y-4 text-gray-700 leading-relaxed text-sm sm:text-base font-light">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return null;
        if (line.startsWith('### ')) {
          return (
            <h3 key={idx} className="text-xl font-playfair font-bold text-gray-900 pt-3">
              {line.slice(4)}
            </h3>
          );
        }
        if (line.startsWith('## ')) {
          return (
            <h2 key={idx} className="text-2xl font-playfair font-bold text-[#a66a3a] pt-4 border-b border-amber-200/70 pb-1.5">
              {line.slice(3)}
            </h2>
          );
        }
        if (line.startsWith('- ') || line.startsWith('• ')) {
          return (
            <div key={idx} className="flex items-start gap-2.5 pl-2">
              <span className="text-[#e3a638] font-bold mt-0.5">•</span>
              <div>{renderInlineMarkdown(line.slice(2))}</div>
            </div>
          );
        }
        return <p key={idx}>{renderInlineMarkdown(line)}</p>;
      })}
    </div>
  );
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const post = await prisma.post.findUnique({ where: { slug } });
  if (!post || !post.published) {
    return { title: 'Bài viết không tồn tại | Golden Palace Nam Định' };
  }

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://goldenpalacenamdinh.com';
  const title = post.metaTitle || post.title;
  const description = post.metaDescription || post.excerpt || post.title;
  const imageUrl = post.image
    ? post.image.startsWith('http') || post.image.startsWith('data:')
      ? post.image
      : `${baseUrl}${post.image}`
    : `${baseUrl}/images/hd-venues/tang-2-hd-15.jpg`;

  return {
    title: `${title} | Golden Palace Nam Định`,
    description,
    alternates: {
      canonical: `${baseUrl}/cam-nang/${post.slug}`,
    },
    openGraph: {
      type: 'article',
      title,
      description,
      url: `${baseUrl}/cam-nang/${post.slug}`,
      images: [imageUrl],
      publishedTime: post.createdAt.toISOString(),
      modifiedTime: post.updatedAt.toISOString(),
    },
  };
}

export default async function CamNangDetailPage({ params }) {
  const { slug } = await params;
  const post = await prisma.post.findUnique({ where: { slug } });
  if (!post || !post.published) {
    notFound();
  }

  const relatedPosts = await prisma.post.findMany({
    where: { published: true, id: { not: post.id } },
    take: 3,
    orderBy: { createdAt: 'desc' },
  });

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://goldenpalacenamdinh.com';
  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.metaTitle || post.title,
    description: post.metaDescription || post.excerpt || post.title,
    image: post.image
      ? post.image.startsWith('http') || post.image.startsWith('data:')
        ? post.image
        : `${baseUrl}${post.image}`
      : `${baseUrl}/images/hd-venues/tang-2-hd-15.jpg`,
    datePublished: post.createdAt.toISOString(),
    dateModified: post.updatedAt.toISOString(),
    author: {
      '@type': 'Organization',
      name: post.author || 'Golden Palace Nam Định',
      url: baseUrl,
    },
    publisher: {
      '@type': 'Organization',
      name: 'Trung tâm Sự kiện & Tiệc cưới Golden Palace Nam Định',
      logo: {
        '@type': 'ImageObject',
        url: `${baseUrl}/logo-icon.png`,
      },
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': `${baseUrl}/cam-nang/${post.slug}`,
    },
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Trang chủ', item: baseUrl },
      { '@type': 'ListItem', position: 2, name: 'Cẩm nang', item: `${baseUrl}/cam-nang` },
      { '@type': 'ListItem', position: 3, name: post.title, item: `${baseUrl}/cam-nang/${post.slug}` },
    ],
  };

  return (
    <div className="min-h-screen bg-[#fcf9f2] text-gray-900 font-montserrat pt-28 pb-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      <article className="max-w-4xl mx-auto px-6">
        <div className="mb-6 flex flex-wrap items-center gap-2 text-xs text-gray-500">
          <Link href="/" className="hover:text-[#a66a3a]">Trang chủ</Link>
          <span>/</span>
          <Link href="/cam-nang" className="hover:text-[#a66a3a]">Cẩm nang</Link>
          <span>/</span>
          <span className="text-[#a66a3a] font-semibold">{post.category}</span>
        </div>

        <header className="space-y-4 mb-8">
          <span className="inline-block px-3.5 py-1 bg-amber-100 text-[#a66a3a] rounded-full text-xs font-bold uppercase">
            {post.category}
          </span>
          <h1 className="text-3xl sm:text-5xl font-playfair font-bold text-gray-900 leading-tight">
            {post.title}
          </h1>
          <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500">
            <span>Tác giả: <strong className="text-gray-800">{post.author || 'Golden Palace Nam Định'}</strong></span>
            <span>•</span>
            <span>Cập nhật: {new Date(post.updatedAt).toLocaleDateString('vi-VN')}</span>
          </div>
        </header>

        {post.image && (
          <div className="rounded-3xl overflow-hidden border border-[#e3a638]/30 shadow-xl mb-10 aspect-[16/9] bg-stone-100">
            <img src={post.image} alt={post.title} className="w-full h-full object-cover" />
          </div>
        )}

        <div className="bg-white rounded-3xl border border-amber-200/70 p-6 sm:p-10 shadow-sm">
          {post.excerpt && (
            <p className="text-base sm:text-lg font-medium text-gray-800 bg-[#fcf9f2] p-5 rounded-2xl border-l-4 border-[#e3a638] mb-8">
              {post.excerpt}
            </p>
          )}
          <ArticleContentRenderer content={post.content} />
        </div>

        {/* CTA Banner */}
        <div className="mt-10 bg-gradient-to-r from-[#1c1917] to-[#2a2419] text-white rounded-3xl p-7 sm:p-9 border border-[#e3a638]/50 flex flex-col sm:flex-row items-center justify-between gap-5">
          <div>
            <h3 className="text-xl sm:text-2xl font-playfair font-bold text-[#e3a638]">
              Lập Dự Toán Tiệc Cưới Trong 3 Phút
            </h3>
            <p className="text-xs text-gray-300 mt-1">
              Hoặc mở Catalogue Tiệc Cưới 2027 để xem trọn bộ sảnh cưới, thực đơn &amp; đặc quyền ngày chung đôi.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href="/du-toan-chi-phi"
              className="px-5 py-3 bg-gradient-to-r from-[#e3a638] to-[#a66a3a] text-white text-xs font-bold uppercase tracking-wider rounded-xl shadow-md"
            >
              Dự Toán Ngay
            </Link>
            <Link
              href="/catalogue-tiec-cuoi"
              className="px-5 py-3 border border-[#e3a638] text-[#e3a638] text-xs font-bold uppercase tracking-wider rounded-xl"
            >
              Catalogue Tiệc Cưới
            </Link>
          </div>
        </div>

        {relatedPosts.length > 0 && (
          <section className="mt-14 space-y-5">
            <h3 className="text-2xl font-playfair font-bold text-gray-900">Bài viết liên quan</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {relatedPosts.map((rp) => (
                <Link
                  key={rp.id}
                  href={`/cam-nang/${rp.slug}`}
                  className="bg-white rounded-2xl border border-gray-200 hover:border-[#e3a638] p-4 shadow-xs transition-all"
                >
                  <div className="text-[11px] font-bold text-[#a66a3a] mb-1">{rp.category}</div>
                  <h4 className="font-playfair font-bold text-sm text-gray-900 line-clamp-2">{rp.title}</h4>
                </Link>
              ))}
            </div>
          </section>
        )}
      </article>
    </div>
  );
}
