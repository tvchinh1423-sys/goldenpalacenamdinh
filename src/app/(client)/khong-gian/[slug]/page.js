import Link from 'next/link';
import { notFound } from 'next/navigation';
import prisma from '@/lib/prisma';
import VenueGalleryClient from './VenueGalleryClient';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function safeParseJson(str, fallback = []) {
  try {
    const parsed = JSON.parse(str || '[]');
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const venue = await prisma.venue.findFirst({
    where: {
      OR: [{ slug }, { id: slug }],
    },
  });

  if (!venue) {
    return { title: 'Không gian sảnh tiệc | Golden Palace Nam Định' };
  }

  const images = safeParseJson(venue.images, []);
  return {
    title: `${venue.name} | Không Gian Tiệc Cưới Golden Palace Nam Định`,
    description: venue.description,
    openGraph: {
      title: `${venue.name} (${venue.minGuests} - ${venue.maxGuests} khách) | Golden Palace`,
      description: venue.description,
      images: images[0] ? [images[0]] : ['/images/hd-venues/tang-2-hd-1.jpg'],
    },
  };
}

export default async function KhongGianPage({ params, searchParams }) {
  const { slug } = await params;
  const sp = await searchParams;
  const fromCatalogue = sp?.from === 'catalogue';

  const venueRecord = await prisma.venue.findFirst({
    where: {
      OR: [
        { slug },
        { id: slug },
        { name: { contains: slug.replace(/-/g, ' '), mode: 'insensitive' } },
      ],
    },
    include: {
      pricings: {
        where: { status: { in: ['PUBLISHED', 'ACTIVE'] } },
        orderBy: { guestRangeMin: 'asc' },
      },
    },
  });

  if (!venueRecord) {
    notFound();
  }

  const gallery = safeParseJson(venueRecord.images, []);
  const features = safeParseJson(venueRecord.features, []);
  const fixedItems = safeParseJson(venueRecord.fixedPackageItems, []);
  const heroImage = gallery[0] || '/images/hd-venues/tang-2-hd-1.jpg';
  const minTables = Math.max(1, Math.ceil((venueRecord.minGuests || 10) / 10));
  const maxTables = Math.max(minTables, Math.ceil((venueRecord.maxGuests || 50) / 10));
  const capacityText = `${venueRecord.minGuests} - ${venueRecord.maxGuests} khách (${minTables} - ${maxTables} mâm)`;

  const promoPrice = venueRecord.fixedPackagePromoPrice ? Number(venueRecord.fixedPackagePromoPrice) : null;
  const listedTotal = venueRecord.fixedPackageListedTotal ? Number(venueRecord.fixedPackageListedTotal) : null;
  const isVipRoom = venueRecord.slug === 'phong-vip' || venueRecord.isWeddingVenue === false;

  return (
    <div className="min-h-screen bg-[#fcf9f2] font-montserrat text-gray-900 pt-20 pb-28">
      {fromCatalogue && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 pb-2 relative z-30">
          <Link
            href="/catalogue-tiec-cuoi"
            className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-full bg-white border border-[#c59a3f]/60 text-[#a66a3a] text-xs font-semibold shadow-sm hover:bg-amber-50 transition-colors"
          >
            <span>← Quay lại Catalogue Tiệc Cưới</span>
          </Link>
        </div>
      )}
      {/* Hero Banner */}
      <section className="relative h-[70vh] flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/45 to-[#fcf9f2] z-10" />
          <div
            className="w-full h-full bg-cover bg-center transition-transform duration-1000 scale-105"
            style={{ backgroundImage: `url('${heroImage}')` }}
          />
        </div>

        <div className="relative z-20 text-center px-6 max-w-4xl mx-auto flex flex-col items-center">
          <span className="px-4 py-1.5 bg-[#e3a638]/20 border border-[#e3a638] text-[#e3a638] rounded-full text-xs uppercase tracking-widest font-semibold mb-4 backdrop-blur-md">
            {isVipRoom ? 'Không gian phòng lạnh riêng tư & Ẩm thực cao cấp' : 'Khám phá không gian thực tế'}
          </span>
          <h1 className="text-4xl sm:text-6xl font-playfair font-semibold text-white mb-3 drop-shadow-lg">
            {venueRecord.name}
          </h1>
          <p className="text-amber-200 text-lg sm:text-xl font-light font-playfair tracking-wide mb-6">
            {venueRecord.subTitle || 'Không Gian Hoàng Gia Đẳng Cấp'}
          </p>
          <div className="flex items-center gap-2 bg-black/70 text-[#fcf9f2] px-6 py-2.5 rounded-full border border-white/30 text-sm backdrop-blur-md shadow-xl font-medium">
            <span className="material-symbols-outlined text-[#e3a638] text-xl">groups</span>
            <span>
              Sức chứa: <strong className="text-[#e3a638] font-semibold">{capacityText}</strong>
            </span>
          </div>
        </div>
      </section>

      {/* Overview & Features */}
      <section className="max-w-6xl mx-auto px-6 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-7">
            <h2 className="text-3xl font-playfair text-[#a66a3a] mb-6 font-semibold">Giới thiệu không gian</h2>
            <p className="text-gray-700 font-light text-base leading-relaxed mb-8">
              {venueRecord.description}
            </p>

            {features.length > 0 && (
              <>
                <h3 className="font-semibold mb-4 uppercase tracking-wider text-xs text-[#a66a3a]">
                  Trang thiết bị & Tiện ích nổi bật:
                </h3>
                <ul className="space-y-3 mb-8">
                  {features.map((feat, idx) => (
                    <li key={idx} className="flex items-start gap-3 text-sm text-gray-700 font-light">
                      <span className="material-symbols-outlined text-[#e3a638] text-lg mt-0.5">check_circle</span>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}

            {isVipRoom && (
              <div className="bg-amber-50/80 rounded-2xl border-2 border-[#e3a638]/50 p-6 shadow-sm space-y-3 mb-8">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#a66a3a] block">
                  Quy định vận hành chính thức — Không gian Phòng VIP
                </span>
                <h3 className="text-lg font-playfair font-bold text-gray-900">
                  3 Lưu Ý Khi Đặt Phòng Lạnh Riêng Tư
                </h3>
                <ul className="space-y-2.5 text-sm text-gray-800">
                  <li className="flex items-start gap-2.5">
                    <span className="material-symbols-outlined text-[#a66a3a] text-lg mt-0.5">volume_off</span>
                    <span><strong>Không sử dụng hệ thống loa đài</strong> (đảm bảo không gian yên tĩnh, riêng tư).</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="material-symbols-outlined text-[#a66a3a] text-lg mt-0.5">videocam</span>
                    <span><strong>Hỗ trợ trang bị máy chiếu theo yêu cầu</strong> (sử dụng có tính phí).</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="material-symbols-outlined text-[#a66a3a] text-lg mt-0.5">celebration</span>
                    <span><strong>Khách hàng trang trí decor phát sinh bên ngoài không thu phụ phí.</strong></span>
                  </li>
                </ul>
              </div>
            )}

            {!isVipRoom && fixedItems.length > 0 && (
              <div className="bg-white rounded-2xl border border-[#e3a638]/30 p-6 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#a66a3a]">
                      Hạng mục cố định đi kèm ({fixedItems.length} mục)
                    </span>
                    <h3 className="text-lg font-playfair font-bold text-gray-900">
                      {venueRecord.fixedPackageName || `Gói tiêu chuẩn ${venueRecord.name}`}
                    </h3>
                  </div>
                  {promoPrice !== null && (
                    <div className="text-right">
                      {listedTotal && listedTotal > promoPrice && (
                        <div className="text-[11px] text-gray-400 line-through">
                          Niêm yết: {new Intl.NumberFormat('vi-VN').format(listedTotal)}đ
                        </div>
                      )}
                      <div className="text-sm font-bold text-[#a66a3a]">
                        Ưu đãi: {new Intl.NumberFormat('vi-VN').format(promoPrice)}đ
                      </div>
                      {venueRecord.fixedPackageDiscountNote && (
                        <div className="text-[10px] text-emerald-700 font-semibold">
                          {venueRecord.fixedPackageDiscountNote}
                        </div>
                      )}
                    </div>
                  )}
                </div>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-gray-700">
                  {fixedItems.map((it, idx) => (
                    <li key={idx} className="flex items-start gap-2 bg-[#fcf9f2] p-2.5 rounded-xl border border-amber-100">
                      <span className="material-symbols-outlined text-[#e3a638] text-sm mt-0.5">verified</span>
                      <span>
                        <strong>{it.name}</strong> ({it.qty} {it.unit})
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 bg-white p-8 rounded-2xl shadow-xl border border-[#e3a638]/20 text-center space-y-5">
            {isVipRoom ? (
              <>
                <div className="w-16 h-16 rounded-full bg-[#e3a638]/10 text-[#a66a3a] mx-auto flex items-center justify-center">
                  <span className="material-symbols-outlined text-3xl">room_service</span>
                </div>
                <h3 className="text-2xl font-playfair text-gray-900">Đặt Phòng VIP Tiếp Khách &amp; Ẩm Thực</h3>
                <p className="text-gray-600 text-xs font-light leading-relaxed">
                  Phòng VIP phục vụ tiếp khách đối tác, gia đình &amp; ẩm thực riêng tư (không áp dụng phí gói hội trường tiệc cưới).
                </p>
                <div className="space-y-2.5">
                  <a
                    href="tel:02286595959"
                    className="inline-block w-full py-3.5 bg-gradient-to-r from-[#e3a638] to-[#a66a3a] text-white font-semibold uppercase text-xs tracking-wider rounded-lg shadow-md hover:opacity-90 transition-opacity"
                  >
                    Gọi Đặt Phòng: 0228 659 5959
                  </a>
                  <Link
                    href="/thuc-don"
                    className="inline-block w-full py-3 border border-[#e3a638] text-[#a66a3a] font-semibold uppercase text-xs tracking-wider rounded-lg hover:bg-amber-50 transition-colors"
                  >
                    Xem Thực Đơn Nhà Hàng
                  </Link>
                </div>
              </>
            ) : (
              <>
                <div className="w-16 h-16 rounded-full bg-[#e3a638]/10 text-[#a66a3a] mx-auto flex items-center justify-center">
                  <span className="material-symbols-outlined text-3xl">calculate</span>
                </div>
                <h3 className="text-2xl font-playfair text-gray-900">Dự toán chi phí sự kiện</h3>
                <p className="text-gray-600 text-xs font-light leading-relaxed">
                  Tự do chọn sảnh tiệc, phối hợp thực đơn và nhận báo giá tự động trong 3 phút tại công cụ Dự toán độc quyền.
                </p>
                <div className="space-y-2.5">
                  <Link
                    href="/du-toan-chi-phi"
                    className="inline-block w-full py-3.5 bg-gradient-to-r from-[#e3a638] to-[#a66a3a] text-white font-semibold uppercase text-xs tracking-wider rounded-lg shadow-md hover:opacity-90 transition-opacity"
                  >
                    Tính dự toán cho sảnh này
                  </Link>
                  <Link
                    href="/catalogue-tiec-cuoi"
                    className="inline-block w-full py-3 border border-[#e3a638] text-[#a66a3a] font-semibold uppercase text-xs tracking-wider rounded-lg hover:bg-amber-50 transition-colors"
                  >
                    Xem Catalogue Tiệc Cưới
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Gallery with Lightbox Popup */}
      <section className="max-w-7xl mx-auto px-6 py-16 border-t border-[#e3a638]/20">
        <div className="text-center mb-12">
          <span className="px-3 py-1 bg-[#e3a638]/10 text-[#a66a3a] text-[11px] font-semibold uppercase tracking-widest rounded-full">
            Bộ sưu tập nhiếp ảnh chất lượng cao ({gallery.length} ảnh)
          </span>
          <h2 className="text-3xl sm:text-4xl font-playfair text-gray-900 mt-3 mb-2">
            Thư Viện Ảnh Thực Tế {venueRecord.name}
          </h2>
          <p className="text-gray-500 text-xs font-light">Nhấp vào bất kỳ ảnh nào để xem dạng Popup phóng to HD</p>
          <div className="w-16 h-[1px] bg-[#e3a638] mx-auto mt-4" />
        </div>

        <VenueGalleryClient gallery={gallery} venueName={venueRecord.name} />
      </section>
    </div>
  );
}
