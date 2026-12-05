import Link from 'next/link';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const metadata = {
  title: 'Cẩm Nang Tiệc Cưới & Ưu Đãi Sự Kiện | Golden Palace Nam Định',
  description:
    'Chia sẻ kinh nghiệm tổ chức tiệc cưới, chọn hội trường, thực đơn mâm cỗ và các chương trình ưu đãi mới nhất từ Trung tâm Sự kiện Golden Palace Nam Định.',
  openGraph: {
    title: 'Cẩm Nang Cưới & Ưu Đãi | Golden Palace Nam Định',
    description: 'Bí quyết chuẩn bị tiệc cưới trọn vẹn tại Nam Định từ chuyên gia sự kiện Golden Palace.',
    images: ['/images/hd-venues/tang-2-hd-15.jpg'],
  },
};

export default async function CamNangPage({ searchParams }) {
  const sp = await searchParams;
  const activeCat = sp?.category || 'ALL';

  const allPosts = await prisma.post.findMany({
    where: { published: true },
    orderBy: { createdAt: 'desc' },
  });

  const categories = ['ALL', ...Array.from(new Set(allPosts.map((p) => p.category).filter(Boolean)))];
  const filteredPosts =
    activeCat === 'ALL' ? allPosts : allPosts.filter((p) => p.category === activeCat);

  return (
    <div className="min-h-screen bg-[#fcf9f2] text-gray-900 font-montserrat pt-28 pb-24">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-12">
          <span className="text-[#a66a3a] uppercase tracking-[0.25em] text-xs font-bold block mb-2">
            Kiến thức & Ưu đãi Golden Palace
          </span>
          <h1 className="text-3xl sm:text-5xl font-playfair font-bold text-gray-900 mb-3">
            Cẩm Nang Tiệc Cưới & Sự Kiện
          </h1>
          <p className="text-gray-600 text-sm font-light max-w-2xl mx-auto">
            Kinh nghiệm chọn sảnh, phối hợp thực đơn và lộ trình chuẩn bị lễ cưới chỉn chu cho dâu rể và hai bên gia đình.
          </p>
          <div className="w-16 h-[1px] bg-[#e3a638] mx-auto mt-5" />
        </div>

        {/* Category Filter */}
        <div className="flex flex-wrap justify-center gap-2 mb-10">
          {categories.map((cat) => (
            <Link
              key={cat}
              href={cat === 'ALL' ? '/cam-nang' : `/cam-nang?category=${encodeURIComponent(cat)}`}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-all ${
                activeCat === cat
                  ? 'bg-[#1c1917] text-[#e3a638] shadow-md'
                  : 'bg-white text-gray-700 border border-gray-200 hover:border-[#e3a638]'
              }`}
            >
              {cat === 'ALL' ? 'Tất cả bài viết' : cat}
            </Link>
          ))}
        </div>

        {filteredPosts.length === 0 ? (
          <div className="bg-white rounded-3xl border border-amber-200 p-12 text-center text-gray-500">
            Chưa có bài viết nào trong chuyên mục này.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {filteredPosts.map((post) => (
              <Link
                key={post.id}
                href={`/cam-nang/${post.slug}`}
                className="bg-white rounded-3xl border border-amber-200/70 hover:border-[#e3a638] shadow-sm hover:shadow-xl transition-all overflow-hidden flex flex-col group"
              >
                <div className="aspect-[16/10] bg-stone-100 overflow-hidden relative">
                  <img
                    src={post.image || '/images/hd-venues/tang-2-hd-15.jpg'}
                    alt={post.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                  <span className="absolute top-3 left-3 bg-[#1c1917]/90 text-[#e3a638] text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full">
                    {post.category}
                  </span>
                </div>

                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="text-[11px] text-gray-400 mb-1.5">
                      {new Date(post.createdAt).toLocaleDateString('vi-VN')} • {post.author || 'Golden Palace'}
                    </div>
                    <h2 className="text-lg font-playfair font-bold text-gray-900 group-hover:text-[#a66a3a] transition-colors leading-snug mb-2">
                      {post.title}
                    </h2>
                    <p className="text-xs text-gray-600 font-light line-clamp-3 leading-relaxed">
                      {post.excerpt || post.metaDescription || ''}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs font-bold text-[#a66a3a]">
                    <span>Đọc bài viết</span>
                    <span className="material-symbols-outlined text-sm group-hover:translate-x-1 transition-transform">
                      arrow_forward
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
