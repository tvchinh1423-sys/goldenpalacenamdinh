'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';

const fmt = (n) => new Intl.NumberFormat('vi-VN').format(Number(n) || 0);

const BOOKING_STEPS = [
  {
    step: '01',
    timing: 'Trước 03 Tháng',
    title: 'Giữ Lịch Ngày Đẹp & Khảo Sát Sảnh',
    items: [
      'Tham quan trực tiếp hội trường phù hợp quy mô khách từ 8h00 – 21h00.',
      'Chốt ngày đẹp, khung giờ (Trưa / Tối) và đặt cọc giữ sảnh 5.000.000 VNĐ.',
    ],
  },
  {
    step: '02',
    timing: 'Trước 01 Tuần',
    title: 'Thiết Kế Thực Đơn & Ký Hợp Đồng',
    items: [
      'Chọn Set Menu từ 18 bộ thực đơn chính thức, chốt số lượng mâm chính thức + dự phòng.',
      'Chọn dịch vụ nâng cao (Photobooth, MC, Ban nhạc, Nghi thức) và đặt cọc 50% hợp đồng.',
    ],
  },
  {
    step: '03',
    timing: 'Trước 01 Ngày',
    title: 'Cá Nhân Hóa & Bàn Giao Hậu Cần',
    items: [
      'Gửi tên dâu rể, ảnh cưới, kịch bản nhạc 4 giai đoạn và thiết kế màn LED qua trang Cá Nhân Hóa.',
      'Bàn giao thông tin thiệp cưới hai họ và đồ uống mang vào (nếu có).',
    ],
  },
];

export default function BrochureOnlineClient({
  venues = [],
  setMenus = [],
  drinks = [],
  corkageFees = [],
  addOns = [],
}) {
  const [viewMode, setViewMode] = useState('SLIDE'); // 'SLIDE' | 'SCROLL'
  const [slideIndex, setSlideIndex] = useState(0);
  const [priceFilter, setPriceFilter] = useState('ALL'); // ALL | UNDER_400 | 400_550 | OVER_550
  const [touchStartX, setTouchStartX] = useState(null);

  const filteredMenus = useMemo(() => {
    if (priceFilter === 'UNDER_400') return setMenus.filter((m) => m.pricePerGuest < 400000);
    if (priceFilter === '400_550')
      return setMenus.filter((m) => m.pricePerGuest >= 400000 && m.pricePerGuest <= 550000);
    if (priceFilter === 'OVER_550') return setMenus.filter((m) => m.pricePerGuest > 550000);
    return setMenus;
  }, [setMenus, priceFilter]);

  // Chia 18 Set Menu thành các slide (mỗi slide 3 Set để dễ đọc trên cả mobile & desktop)
  const menuChunks = useMemo(() => {
    const chunks = [];
    for (let i = 0; i < filteredMenus.length; i += 3) {
      chunks.push(filteredMenus.slice(i, i + 3));
    }
    return chunks;
  }, [filteredMenus]);

  const slides = useMemo(() => {
    const list = [
      { id: 'cover', title: 'Bìa Ấn Phẩm', group: 'Giới thiệu' },
      { id: 'matrix', title: 'Bảng Tiêu Chuẩn 5 Sảnh', group: 'Không gian' },
      ...venues.map((v) => ({
        id: `venue-${v.slug}`,
        title: v.name,
        group: 'Chi tiết Sảnh & Gói',
        venue: v,
      })),
      { id: 'process', title: 'Quy Trình 3 Giai Đoạn', group: 'Quy trình' },
      { id: 'addons', title: 'Dịch Vụ Nâng Cao & Photobooth', group: 'Dịch vụ' },
      ...menuChunks.map((chunk, idx) => ({
        id: `menu-chunk-${idx}`,
        title: `Thực Đơn (${chunk[0]?.index}–${chunk[chunk.length - 1]?.index})`,
        group: 'Thực đơn',
        chunk,
      })),
      { id: 'beverages', title: 'Đồ Uống & Phí Mang Vào', group: 'Đồ uống' },
      { id: 'closing', title: 'Liên Hệ & Đặt Lịch', group: 'Liên hệ' },
    ];
    return list;
  }, [venues, menuChunks]);

  useEffect(() => {
    if (slideIndex >= slides.length) setSlideIndex(0);
  }, [slides.length, slideIndex]);

  useEffect(() => {
    if (viewMode !== 'SLIDE') return;
    const onKeyDown = (e) => {
      if (e.key === 'ArrowRight') setSlideIndex((i) => Math.min(slides.length - 1, i + 1));
      if (e.key === 'ArrowLeft') setSlideIndex((i) => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewMode, slides.length]);

  const handleTouchStart = (e) => setTouchStartX(e.touches[0].clientX);
  const handleTouchEnd = (e) => {
    if (touchStartX === null || viewMode !== 'SLIDE') return;
    const diff = touchStartX - e.changedTouches[0].clientX;
    if (diff > 45) setSlideIndex((i) => Math.min(slides.length - 1, i + 1));
    if (diff < -45) setSlideIndex((i) => Math.max(0, i - 1));
    setTouchStartX(null);
  };

  const renderQuickActionButtons = () => (
    <div className="flex flex-wrap items-center gap-2.5 pt-2">
      <Link
        href="/du-toan-chi-phi"
        className="px-4 py-2.5 bg-gradient-to-r from-[#e3a638] to-[#a66a3a] text-white text-xs font-bold uppercase tracking-wider rounded-xl shadow-md hover:opacity-90 transition-opacity flex items-center gap-1.5"
      >
        <span className="material-symbols-outlined text-sm">calculate</span>
        <span>Tính Dự Toán Ngay</span>
      </Link>
      <Link
        href="/ca-nhan-hoa"
        className="px-4 py-2.5 bg-[#1c1917] text-[#e3a638] border border-[#e3a638]/50 text-xs font-bold uppercase tracking-wider rounded-xl hover:bg-black transition-colors flex items-center gap-1.5"
      >
        <span className="material-symbols-outlined text-sm">auto_awesome</span>
        <span>Cá Nhân Hóa Miễn Phí</span>
      </Link>
    </div>
  );

  const renderSlideBody = (slide) => {
    if (!slide) return null;

    if (slide.id === 'cover') {
      return (
        <div className="relative rounded-3xl overflow-hidden bg-[#1c1917] text-white border-2 border-[#e3a638]/60 shadow-2xl min-h-[520px] flex flex-col justify-between p-6 sm:p-12">
          <div
            className="absolute inset-0 bg-cover bg-center opacity-35"
            style={{ backgroundImage: `url('${venues[0]?.images?.[0] || '/images/hd-venues/tang-2-hd-15.jpg'}')` }}
          />
          <div className="absolute inset-0 bg-gradient-to-br from-black/85 via-[#1c1917]/75 to-amber-950/75" />

          <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-b border-amber-400/30 pb-4">
            <div className="flex items-center gap-3">
              <img src="/logo-icon.png" alt="Golden Palace" className="h-10 w-auto" />
              <div>
                <div className="text-xs uppercase tracking-[0.25em] text-[#e3a638] font-bold">E-Brochure 2026</div>
                <div className="text-sm font-playfair font-bold">Golden Palace Nam Định</div>
              </div>
            </div>
            <span className="px-3.5 py-1.5 rounded-full bg-[#e3a638]/20 border border-[#e3a638] text-amber-200 text-xs font-semibold">
              Dữ liệu cập nhật trực tiếp
            </span>
          </div>

          <div className="relative z-10 my-auto py-8 max-w-3xl space-y-5">
            <span className="inline-block text-xs uppercase tracking-[0.3em] text-[#e3a638] font-bold">
              Chương Trình Quà Tặng Tiệc Cưới 2026
            </span>
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-playfair font-bold leading-tight">
              Cẩm Nang Đặt Tiệc Cưới Dành Cho Dâu Rể
            </h1>
            <p className="text-sm sm:text-base text-gray-200 font-light leading-relaxed">
              Khám phá trọn bộ 5 không gian sảnh tiệc hoàng gia, gói ưu đãi trang trí cố định giảm tới 85%, bộ {setMenus.length} Set Menu tiệc cưới và dịch vụ cá nhân hóa sân khấu LED độc quyền tại 98 Đông A, KĐT Hòa Vượng, TP Nam Định.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              {viewMode === 'SLIDE' && (
                <button
                  onClick={() => setSlideIndex(1)}
                  className="px-6 py-3 bg-gradient-to-r from-[#e3a638] to-[#a66a3a] text-white text-xs font-bold uppercase tracking-wider rounded-xl shadow-xl hover:opacity-90 cursor-pointer flex items-center gap-2"
                >
                  <span>Bắt đầu lật trang</span>
                  <span className="material-symbols-outlined text-base">arrow_forward</span>
                </button>
              )}
              <Link
                href="/du-toan-chi-phi"
                className="px-5 py-3 bg-white/10 backdrop-blur-md border border-white/30 text-white text-xs font-bold uppercase tracking-wider rounded-xl hover:bg-white/20"
              >
                Tính Dự Toán 3 Phút
              </Link>
              <Link
                href="/ca-nhan-hoa"
                className="px-5 py-3 bg-white/10 backdrop-blur-md border border-amber-400/50 text-amber-200 text-xs font-bold uppercase tracking-wider rounded-xl hover:bg-white/20"
              >
                Cá Nhân Hóa LED & Nhạc
              </Link>
            </div>
          </div>

          <div className="relative z-10 flex flex-wrap justify-between items-center gap-3 text-xs text-amber-200/90 border-t border-amber-400/30 pt-4">
            <span>Áp dụng: 01/09/2026 – 31/12/2026 • Báo giá chưa bao gồm VAT</span>
            <span className="font-bold">Hotline: 0228 659 5959 • goldenpalacenamdinh.com</span>
          </div>
        </div>
      );
    }

    if (slide.id === 'matrix') {
      return (
        <div className="bg-white rounded-3xl border border-[#e3a638]/40 shadow-xl p-5 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-gray-100 pb-4">
            <div>
              <span className="text-xs uppercase tracking-widest text-[#a66a3a] font-bold">Tổng quan hệ thống sảnh</span>
              <h2 className="text-2xl sm:text-3xl font-playfair font-bold text-gray-900">
                Bảng Tiêu Chuẩn Chọn Phòng ({venues.length} Không Gian)
              </h2>
            </div>
            {renderQuickActionButtons()}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[700px] border-collapse">
              <thead className="bg-[#1c1917] text-[#e3a638] uppercase">
                <tr>
                  <th className="p-3.5 rounded-tl-xl">Tên phòng</th>
                  <th className="p-3.5">Sức chứa</th>
                  <th className="p-3.5">Vị trí</th>
                  <th className="p-3.5">Trang thiết bị & LED</th>
                  <th className="p-3.5">Chính sách Decor</th>
                  <th className="p-3.5 rounded-tr-xl text-right">Gói ưu đãi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {venues.map((v) => (
                  <tr key={v.id} className="hover:bg-amber-50/40 transition-colors">
                    <td className="p-3.5 font-bold text-gray-900 font-playfair text-sm">
                      <Link href={`/khong-gian/${v.slug}`} className="hover:text-[#a66a3a] underline-offset-2 hover:underline">
                        {v.name}
                      </Link>
                    </td>
                    <td className="p-3.5 font-semibold text-gray-800 whitespace-nowrap">
                      {v.minGuests} – {v.maxGuests} khách
                    </td>
                    <td className="p-3.5 text-gray-700">{v.floorTag}</td>
                    <td className="p-3.5 text-gray-700">{v.servicesSummary || v.ledHighlight}</td>
                    <td className="p-3.5 text-gray-600">{v.decorPolicy}</td>
                    <td className="p-3.5 text-right font-bold text-[#a66a3a] whitespace-nowrap">
                      {v.fixedPackagePromoPrice > 0 ? `${fmt(v.fixedPackagePromoPrice)}đ` : 'Tiêu chuẩn'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );
    }

    if (slide.venue) {
      const v = slide.venue;
      const gallery = (v.images || []).slice(0, 4);
      return (
        <div className="bg-white rounded-3xl border border-[#e3a638]/40 shadow-xl p-5 sm:p-8 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-gray-100 pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="px-3 py-0.5 bg-amber-100 text-[#a66a3a] rounded-full text-[11px] font-bold uppercase">
                  {v.floorTag} • {v.minGuests} – {v.maxGuests} khách
                </span>
                {v.fixedPackageDiscountNote && (
                  <span className="px-3 py-0.5 bg-rose-50 text-rose-700 border border-rose-200 rounded-full text-[11px] font-bold">
                    {v.fixedPackageDiscountNote}
                  </span>
                )}
              </div>
              <h2 className="text-2xl sm:text-3xl font-playfair font-bold text-gray-900">{v.name}</h2>
              <p className="text-xs text-gray-500 mt-1">{v.description}</p>
            </div>
            {renderQuickActionButtons()}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Ảnh thực tế */}
            <div className="lg:col-span-5 grid grid-cols-2 gap-2.5">
              {gallery.map((img, i) => (
                <div
                  key={i}
                  className={`rounded-2xl overflow-hidden border border-amber-200/70 bg-stone-100 ${
                    i === 0 ? 'col-span-2 aspect-[16/9]' : 'aspect-[4/3]'
                  }`}
                >
                  <img src={img} alt={`${v.name} ${i + 1}`} className="w-full h-full object-cover" loading="lazy" />
                </div>
              ))}
            </div>

            {/* Bảng Gói cố định */}
            <div className="lg:col-span-7 bg-[#fcf9f2] rounded-2xl border border-amber-200/80 p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 pb-3">
                <div>
                  <span className="text-[10px] uppercase tracking-widest font-bold text-[#a66a3a]">
                    Gói Dịch Vụ Cố Định Đi Kèm
                  </span>
                  <h3 className="text-base sm:text-lg font-playfair font-bold text-gray-900">
                    {v.fixedPackageName}
                  </h3>
                </div>
                <div className="text-right">
                  {v.fixedPackageListedTotal > v.fixedPackagePromoPrice && (
                    <div className="text-[11px] text-gray-400 line-through">
                      Niêm yết: {fmt(v.fixedPackageListedTotal)}đ
                    </div>
                  )}
                  <div className="text-base font-bold text-rose-700">
                    Ưu đãi: {fmt(v.fixedPackagePromoPrice)}đ
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-[11px] uppercase text-[#a66a3a] border-b border-amber-200">
                    <tr>
                      <th className="py-2 pr-2">Hạng mục</th>
                      <th className="py-2 px-2 text-center">ĐV / SL</th>
                      <th className="py-2 pl-2 text-right">Giá niêm yết</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-amber-100">
                    {(v.fixedPackageItems || []).map((it, idx) => (
                      <tr key={idx}>
                        <td className="py-1.5 pr-2 font-medium text-gray-800">{it.name}</td>
                        <td className="py-1.5 px-2 text-center text-gray-500 whitespace-nowrap">
                          {it.qty} {it.unit}
                        </td>
                        <td className="py-1.5 pl-2 text-right font-semibold text-gray-900 whitespace-nowrap">
                          {fmt(it.totalPrice)}đ
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (slide.id === 'process') {
      return (
        <div className="bg-white rounded-3xl border border-[#e3a638]/40 shadow-xl p-6 sm:p-10 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-gray-100 pb-4">
            <div>
              <span className="text-xs uppercase tracking-widest text-[#a66a3a] font-bold">Lộ trình chuẩn bị trọn vẹn</span>
              <h2 className="text-2xl sm:text-3xl font-playfair font-bold text-gray-900">
                Quy Trình Đặt Tiệc Cưới 3 Giai Đoạn
              </h2>
            </div>
            {renderQuickActionButtons()}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {BOOKING_STEPS.map((st) => (
              <div key={st.step} className="bg-[#fcf9f2] rounded-2xl border border-amber-200 p-6 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-3xl font-playfair font-bold text-[#e3a638]">{st.step}</span>
                    <span className="px-3 py-1 rounded-full bg-stone-900 text-amber-300 text-[11px] font-bold">
                      {st.timing}
                    </span>
                  </div>
                  <h3 className="text-lg font-playfair font-bold text-gray-900 mb-3">{st.title}</h3>
                  <ul className="space-y-2 text-xs text-gray-700 leading-relaxed">
                    {st.items.map((txt, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="material-symbols-outlined text-sm text-[#e3a638] mt-0.5">check_circle</span>
                        <span>{txt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (slide.id === 'addons') {
      return (
        <div className="bg-white rounded-3xl border border-[#e3a638]/40 shadow-xl p-5 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-gray-100 pb-4">
            <div>
              <span className="text-xs uppercase tracking-widest text-[#a66a3a] font-bold">Giải trí & Phụ kiện nâng cao</span>
              <h2 className="text-2xl sm:text-3xl font-playfair font-bold text-gray-900">
                Dịch Vụ Bổ Sung & Photobooth ({addOns.length} Hạng Mục)
              </h2>
            </div>
            {renderQuickActionButtons()}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {addOns.map((a) => (
              <div key={a.id} className="p-4 rounded-2xl bg-[#fcf9f2] border border-amber-200/70 space-y-1.5 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] uppercase tracking-wider font-bold text-[#a66a3a] block">
                    {a.category}
                  </span>
                  <h3 className="font-playfair font-bold text-sm text-gray-900 mt-0.5">{a.name}</h3>
                </div>
                <div className="pt-2 border-t border-amber-200/50">
                  <div className="text-xs font-bold text-rose-700">{a.priceLabel}</div>
                  {a.description && a.description !== a.priceLabel && (
                    <p className="text-[11px] text-gray-600 mt-0.5">{a.description}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (slide.chunk) {
      return (
        <div className="bg-white rounded-3xl border border-[#e3a638]/40 shadow-xl p-5 sm:p-8 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-gray-100 pb-4">
            <div>
              <span className="text-xs uppercase tracking-widest text-[#a66a3a] font-bold">
                Bộ {setMenus.length} Set Menu Tiệc Cưới (Mâm 10 Khách)
              </span>
              <h2 className="text-2xl sm:text-3xl font-playfair font-bold text-gray-900">
                Thực Đơn Tiệc Cưới Chính Thức
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: 'ALL', label: 'Tất cả' },
                { id: 'UNDER_400', label: '< 400k/khách' },
                { id: '400_550', label: '400k – 550k' },
                { id: 'OVER_550', label: '> 550k/khách' },
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => setPriceFilter(f.id)}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold cursor-pointer ${
                    priceFilter === f.id
                      ? 'bg-[#1c1917] text-[#e3a638]'
                      : 'bg-stone-100 text-gray-600 hover:bg-amber-50'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {slide.chunk.map((menu) => (
              <div key={menu.id} className="rounded-2xl border-2 border-[#e3a638]/40 bg-[#fffdfa] overflow-hidden flex flex-col justify-between shadow-sm">
                <div>
                  <div className="bg-gradient-to-r from-[#1c1917] to-amber-950 text-white p-4">
                    <div className="text-xs font-bold text-[#e3a638] uppercase tracking-wider">{menu.name}</div>
                    <div className="text-base font-playfair font-bold text-amber-100 mt-0.5">{menu.priceLabel}</div>
                    <div className="text-[11px] text-gray-300 mt-0.5">
                      Tương đương {fmt(menu.pricePerTable)}đ / mâm 10 khách
                    </div>
                  </div>
                  <div className="p-4 space-y-1.5 text-xs">
                    {menu.dishes.map((d, idx) => (
                      <div key={idx} className="flex justify-between gap-2 border-b border-amber-100/70 pb-1 last:border-0">
                        <span className="text-gray-800 font-medium">
                          {idx + 1}. {typeof d === 'string' ? d : d.name}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-gray-500">
              Giá chưa bao gồm VAT (8% đồ ăn & phí sảnh; 10% đồ uống). Thực phẩm có thể điều chỉnh theo thời giá.
            </span>
            {renderQuickActionButtons()}
          </div>
        </div>
      );
    }

    if (slide.id === 'beverages') {
      return (
        <div className="bg-white rounded-3xl border border-[#e3a638]/40 shadow-xl p-5 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-gray-100 pb-4">
            <div>
              <span className="text-xs uppercase tracking-widest text-[#a66a3a] font-bold">Bảng giá đồ uống</span>
              <h2 className="text-2xl sm:text-3xl font-playfair font-bold text-gray-900">
                Đồ Uống Nhà Hàng & Phí Mang Vào
              </h2>
            </div>
            {renderQuickActionButtons()}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-[#fcf9f2] rounded-2xl p-5 border border-amber-200/70">
              <h3 className="font-playfair font-bold text-lg text-gray-900 mb-3">Đồ Uống Bán Tại Nhà Hàng</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                {drinks.map((d) => (
                  <div key={d.id} className="flex justify-between items-center bg-white p-2.5 rounded-xl border border-gray-200/80">
                    <span className="font-semibold text-gray-800">{d.name}</span>
                    <span className="font-bold text-[#a66a3a] whitespace-nowrap">{d.priceLabel}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 bg-[#1c1917] text-white rounded-2xl p-5 border border-[#e3a638]/50 space-y-4">
              <h3 className="font-playfair font-bold text-lg text-[#e3a638]">Phí Mang Đồ Uống Vào</h3>
              <div className="space-y-2.5 text-xs">
                {corkageFees.map((f) => (
                  <div key={f.id} className="flex justify-between items-center border-b border-white/10 pb-2">
                    <span className="text-gray-200">{f.name}</span>
                    <span className="font-bold text-amber-300">{f.priceLabel}</span>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-amber-100/90 bg-white/10 p-3 rounded-xl leading-relaxed">
                Phí đã bao gồm đá lạnh, ly cốc, nậm sứ và nhân viên phục vụ. Đồ uống tính theo thực tế sử dụng sau tiệc.
              </p>
            </div>
          </div>
        </div>
      );
    }

    // Closing slide
    return (
      <div className="bg-gradient-to-br from-[#1c1917] via-[#2a2419] to-black text-white rounded-3xl border-2 border-[#e3a638] shadow-2xl p-8 sm:p-14 text-center space-y-6">
        <img src="/logo-icon.png" alt="Golden Palace" className="h-14 w-auto mx-auto" />
        <span className="text-xs uppercase tracking-[0.3em] text-[#e3a638] font-bold block">
          Thank You • Golden Palace Nam Định
        </span>
        <h2 className="text-3xl sm:text-5xl font-playfair font-bold">
          Sẵn Sàng Cho Ngày Trọng Đại Của Hai Bạn
        </h2>
        <p className="text-sm text-gray-300 max-w-2xl mx-auto font-light leading-relaxed">
          98 Đông A, KĐT Hòa Vượng, TP Nam Định • Mở cửa đón khách tham quan: 8h00 – 21h00 hàng ngày • Hotline / Zalo: <strong className="text-[#e3a638]">0228 659 5959</strong>
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            href="/du-toan-chi-phi"
            className="px-7 py-3.5 bg-gradient-to-r from-[#e3a638] to-[#a66a3a] text-white text-xs font-bold uppercase tracking-wider rounded-xl shadow-lg hover:opacity-90"
          >
            Lập Dự Toán Chi Phí Ngay
          </Link>
          <Link
            href="/ca-nhan-hoa"
            className="px-7 py-3.5 bg-white text-gray-900 text-xs font-bold uppercase tracking-wider rounded-xl shadow-lg hover:bg-amber-50"
          >
            Thiết Kế LED & Chọn Nhạc
          </Link>
          <a
            href="tel:02286595959"
            className="px-6 py-3.5 border border-[#e3a638] text-[#e3a638] text-xs font-bold uppercase tracking-wider rounded-xl hover:bg-[#e3a638]/10"
          >
            Gọi Hotline 0228 659 5959
          </a>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#fcf9f2] text-gray-900 font-montserrat pt-24 pb-28">
      {/* Top Interactive Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 mb-5 space-y-3">
        <div className="bg-white rounded-2xl border border-[#e3a638]/30 shadow-md p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[#a66a3a]">auto_stories</span>
            <div>
              <h2 className="text-sm sm:text-base font-playfair font-bold text-gray-900">
                E-Brochure Golden Palace 2026
              </h2>
              <p className="text-[11px] text-gray-500">
                {viewMode === 'SLIDE'
                  ? `Trang ${slideIndex + 1} / ${slides.length} • Vuốt ngang hoặc dùng phím ◄ ► để lật`
                  : `Chế độ xem cuộn dọc (${slides.length} phần)`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setViewMode(viewMode === 'SLIDE' ? 'SCROLL' : 'SLIDE')}
              className="px-3.5 py-2 rounded-xl border border-amber-300 bg-amber-50 text-[#a66a3a] text-xs font-bold hover:bg-amber-100 cursor-pointer flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-sm">
                {viewMode === 'SLIDE' ? 'view_agenda' : 'auto_stories'}
              </span>
              <span>{viewMode === 'SLIDE' ? 'Xem cuộn dọc' : 'Xem lật trang'}</span>
            </button>
          </div>
        </div>

        {/* Jump Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {slides.map((s, idx) => (
            <button
              key={s.id}
              onClick={() => {
                if (viewMode === 'SLIDE') {
                  setSlideIndex(idx);
                } else {
                  document.getElementById(s.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
              }}
              className={`px-3 py-1.5 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                viewMode === 'SLIDE' && slideIndex === idx
                  ? 'bg-[#1c1917] text-[#e3a638] shadow-sm font-bold'
                  : 'bg-white text-gray-700 border border-gray-200 hover:border-amber-400'
              }`}
            >
              {idx + 1}. {s.title}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6">
        {viewMode === 'SLIDE' ? (
          <div onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd} className="space-y-5">
            {renderSlideBody(slides[slideIndex])}

            {/* Bottom Flip Controls */}
            <div className="bg-white rounded-2xl border border-[#e3a638]/30 shadow-md p-3 sm:p-4 flex items-center justify-between gap-3">
              <button
                onClick={() => setSlideIndex((i) => Math.max(0, i - 1))}
                disabled={slideIndex === 0}
                className="px-4 py-2.5 rounded-xl bg-stone-100 text-gray-800 font-bold text-xs disabled:opacity-30 hover:bg-amber-100 cursor-pointer flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-sm">arrow_back</span>
                <span>Trang trước</span>
              </button>

              <span className="text-xs font-bold text-[#a66a3a] font-playfair text-center">
                {slides[slideIndex]?.title} ({slideIndex + 1}/{slides.length})
              </span>

              <button
                onClick={() => setSlideIndex((i) => Math.min(slides.length - 1, i + 1))}
                disabled={slideIndex === slides.length - 1}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#e3a638] to-[#a66a3a] text-white font-bold text-xs disabled:opacity-30 hover:opacity-90 cursor-pointer flex items-center gap-1.5"
              >
                <span>Trang tiếp</span>
                <span className="material-symbols-outlined text-sm">arrow_forward</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-10">
            {slides.map((s) => (
              <section key={s.id} id={s.id} className="scroll-mt-28">
                {renderSlideBody(s)}
              </section>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
