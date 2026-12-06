'use client';

import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { DEFAULT_SITE_CONFIG } from '@/lib/site-config-defaults';

const fmt = (n) => new Intl.NumberFormat('vi-VN').format(Number(n) || 0);

function sanitizeWeddingText(str = '') {
  return String(str || '')
    .replace(/\s*[&,\/\-]*\s*đại\s*hội\s*nghị[^.,;]*/gi, '')
    .replace(/\s*[&,\/\-]*\s*hội\s*thảo[^.,;]*/gi, '')
    .replace(/\s*[&,\/\-]*\s*hội\s*nghị[^.,;]*/gi, '')
    .replace(/\s*[&,\/\-]*\s*gala\s*dinner[^.,;]*/gi, '')
    .replace(/\s*[&,\/\-]*\s*doanh\s*nghiệp[^.,;]*/gi, '')
    .replace(/\s*[&,\/\-]*\s*sự\s*kiện\s*công\s*ty[^.,;]*/gi, '')
    .replace(/\s*[&,\/\-]*\s*tổ\s*chức\s*sự\s*kiện[^.,;]*/gi, '')
    .replace(/\s*[&,\/\-]*\s*tiệc\s*liên\s*hoan\s*công\s*ty[^.,;]*/gi, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([.,;])/g, '$1')
    .trim();
}

const BOOKING_STEPS = [
  {
    step: '01',
    timing: 'Trước 03 Tháng',
    title: 'Giữ Lịch Ngày Đẹp & Khảo Sát Sảnh Cưới',
    items: [
      'Tham quan trực tiếp các sảnh tiệc cưới phù hợp quy mô khách mời từ 8h00 – 21h00 hàng ngày.',
      'Chốt ngày đẹp, khung giờ lễ cưới (Trưa / Tối) và đặt cọc giữ sảnh 5.000.000 VNĐ.',
    ],
  },
  {
    step: '02',
    timing: 'Trước 01 Tuần',
    title: 'Chọn Thực Đơn Cưới & Ký Hợp Đồng',
    items: [
      'Lựa chọn bộ thực đơn tiệc cưới từ 18 Set chính thức, chốt số lượng mâm chính thức + dự phòng.',
      'Chọn dịch vụ bổ sung (Photobooth, MC lễ cưới, Ban nhạc, Nghi thức sân khấu) và đặt cọc 50%.',
    ],
  },
  {
    step: '03',
    timing: 'Trước 01 Ngày',
    title: 'Cá Nhân Hóa Lễ Cưới & Bàn Giao Hậu Cần',
    items: [
      'Gửi tên dâu rể, ảnh cưới, kịch bản âm nhạc 4 giai đoạn và thiết kế phông LED qua trang Cá Nhân Hóa.',
      'Bàn giao thông tin thiệp cưới hai họ và đồ uống gia đình mang vào (nếu có).',
    ],
  },
];

export default function WeddingCatalogueClient({
  venues = [],
  setMenus = [],
  drinks = [],
  corkageFees = [],
  addOns = [],
  siteConfig: initialSiteConfig = DEFAULT_SITE_CONFIG,
}) {
  const cfg = { ...DEFAULT_SITE_CONFIG, ...(initialSiteConfig || {}) };
  const scrollerRef = useRef(null);
  const [activePage, setActivePage] = useState(0);

  // Cấu trúc đầy đủ theo bản Canva gốc:
  // 1. Bìa + 2. Tổng quan & Bảng 5 sảnh + N trang Chi tiết từng Tầng + 1. Quy trình 3 giai đoạn
  // + 1. Dịch vụ bổ sung + 1. Cá nhân hóa LED/Nhạc/Thiệp + 1. Thực đơn Tiệc cưới (gộp 18 set)
  // + 1. Đồ uống & Phí mang vào + 1. Trang kết
  const pages = useMemo(() => {
    return [
      { id: 'cover', type: 'cover' },
      { id: 'overview', type: 'overview' },
      ...venues.map((v) => ({ id: `venue-${v.slug}`, type: 'venue', venue: v })),
      { id: 'process', type: 'process' },
      { id: 'addons', type: 'addons' },
      { id: 'personalize', type: 'personalize' },
      { id: 'menu-summary', type: 'menu-summary' },
      { id: 'beverages', type: 'beverages' },
      { id: 'closing', type: 'closing' },
    ];
  }, [venues]);

  const totalPages = pages.length;

  const { minPerGuest, maxPerGuest, minPerTable, maxPerTable, setCount } = useMemo(() => {
    const prices = setMenus
      .map((m) => Number(m.pricePerGuest) || 0)
      .filter((p) => p > 0);
    const minG = prices.length > 0 ? Math.min(...prices) : 320000;
    const maxG = prices.length > 0 ? Math.max(...prices) : 690000;
    return {
      minPerGuest: minG,
      maxPerGuest: maxG,
      minPerTable: minG * 10,
      maxPerTable: maxG * 10,
      setCount: setMenus.length || 18,
    };
  }, [setMenus]);

  const goToPage = useCallback(
    (idx) => {
      const clamped = Math.max(0, Math.min(totalPages - 1, idx));
      const el = scrollerRef.current;
      if (el) {
        el.scrollTo({
          left: clamped * el.clientWidth,
          behavior: 'smooth',
        });
      }
      setActivePage(clamped);
    },
    [totalPages]
  );

  const handleScroll = useCallback(() => {
    const el = scrollerRef.current;
    if (!el || el.clientWidth === 0) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    const clamped = Math.max(0, Math.min(totalPages - 1, idx));
    if (clamped !== activePage) {
      setActivePage(clamped);
    }
  }, [activePage, totalPages]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'ArrowRight') goToPage(activePage + 1);
      if (e.key === 'ArrowLeft') goToPage(activePage - 1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePage, goToPage]);

  const isCover = activePage === 0;
  const coverImage =
    cfg.coverImageUrl || venues[0]?.images?.[0] || '/images/hd-venues/tang-2-hd-15.jpg';
  const totalFormatted = String(totalPages).padStart(2, '0');
  const currentFormatted = String(activePage + 1).padStart(2, '0');
  const progressWidth = `${((activePage + 1) / totalPages) * 100}%`;

  return (
    <div className="h-[100dvh] w-screen overflow-hidden relative bg-[#FAF7F0] text-[#1C1917] font-montserrat select-none">
      {/* Ultra-thin Top Hairline Bar */}
      <header
        className={`fixed top-0 inset-x-0 z-30 h-12 px-5 sm:px-8 flex items-center justify-between transition-colors duration-300 ${
          isCover
            ? 'text-amber-100 bg-gradient-to-b from-black/50 to-transparent'
            : 'text-[#1C1917] bg-[#FAF7F0]/90 backdrop-blur-sm'
        }`}
      >
        <Link
          href="/"
          className={`text-[11px] sm:text-xs font-playfair font-bold tracking-[0.26em] uppercase whitespace-nowrap transition-opacity hover:opacity-75 ${
            isCover ? 'text-amber-100' : 'text-[#a66a3a]'
          }`}
        >
          GOLDEN PALACE
        </Link>

        <span
          className={`text-[11px] tracking-[0.2em] font-medium tabular-nums ${
            isCover ? 'text-amber-100/90' : 'text-[#8c6b32]'
          }`}
        >
          {currentFormatted} / {totalFormatted}
        </span>

        {/* 1px Gold Hairline Progress */}
        <div className="absolute bottom-0 inset-x-0 h-[1px] bg-[#c59a3f]/20">
          <div
            className="h-full bg-[#c59a3f] transition-all duration-300 ease-out"
            style={{ width: progressWidth }}
          />
        </div>
      </header>

      {/* Subtle Left/Right Edge Tap Zones */}
      {activePage > 0 && (
        <button
          type="button"
          onClick={() => goToPage(activePage - 1)}
          aria-label="Trang trước"
          className="fixed inset-y-14 left-0 w-7 md:w-14 z-20 cursor-pointer flex items-center justify-start pl-2 md:pl-3 focus:outline-none touch-manipulation"
        >
          <span className="hidden md:inline-flex items-center justify-center w-9 h-9 rounded-full bg-white/75 backdrop-blur-xs border border-[#c59a3f]/40 text-[#a66a3a] opacity-70 hover:opacity-100 shadow-sm transition-opacity">
            <span className="material-symbols-outlined text-lg">chevron_left</span>
          </span>
        </button>
      )}
      {activePage < totalPages - 1 && (
        <button
          type="button"
          onClick={() => goToPage(activePage + 1)}
          aria-label="Trang tiếp theo"
          className="fixed inset-y-14 right-0 w-7 md:w-14 z-20 cursor-pointer flex items-center justify-end pr-2 md:pr-3 focus:outline-none touch-manipulation"
        >
          <span className="hidden md:inline-flex items-center justify-center w-9 h-9 rounded-full bg-white/75 backdrop-blur-xs border border-[#c59a3f]/40 text-[#a66a3a] opacity-70 hover:opacity-100 shadow-sm transition-opacity">
            <span className="material-symbols-outlined text-lg">chevron_right</span>
          </span>
        </button>
      )}

      {/* Horizontal Book Scroller */}
      <div
        ref={scrollerRef}
        onScroll={handleScroll}
        className="flex h-full w-full overflow-x-auto overflow-y-hidden snap-x snap-mandatory scroll-smooth no-scrollbar"
      >
        {pages.map((pg, pageIdx) => {
          const pageNo = String(pageIdx + 1).padStart(2, '0');

          /* ═══ TRANG 1: BÌA SÁCH TIỆC CƯỚI (EDITORIAL SYMMETRIC FRAME) ═══ */
          if (pg.type === 'cover') {
            return (
              <section
                key={pg.id}
                className="w-screen h-[100dvh] shrink-0 snap-start relative overflow-hidden bg-[#14110f] text-white p-4 md:p-8 flex"
              >
                <div
                  className="absolute inset-0 bg-cover bg-top"
                  style={{ backgroundImage: `url('${coverImage}')` }}
                />
                {/* Giữ độ sáng trong ở nửa trên (đèn chùm & hoa), chỉ phủ gradient tinh tế vùng chữ */}
                <div className="absolute inset-0 bg-gradient-to-b from-black/15 via-black/45 to-black/80" />

                {/* Khung viền mảnh vàng kim đối xứng cách mép 16px mobile / 32px desktop */}
                <div className="relative z-10 w-full h-full border border-[#D4AF37]/45 pt-11 pb-4 px-5 md:px-10 flex flex-col justify-between items-center text-center">
                  <div className="h-2 shrink-0" />

                  <div className="my-auto flex flex-col items-center max-w-2xl">
                    <img
                      src="/logo-icon.png"
                      alt="Golden Palace Nam Định"
                      className="h-16 md:h-20 w-auto mx-auto object-contain drop-shadow-md"
                    />
                    <div className="text-xs sm:text-sm tracking-[0.3em] uppercase font-bold text-[#F3D58D] mt-3">
                      GOLDEN PALACE NAM ĐỊNH
                    </div>
                    <div className="text-[11px] sm:text-xs tracking-[0.12em] text-amber-50/90 font-light mt-1">
                      Trung tâm hội nghị, tiệc cưới &amp; nhà hàng
                    </div>
                    <div className="w-16 h-[1px] bg-[#D4AF37] my-3.5" />
                    <h1 className="text-3xl sm:text-5xl md:text-6xl font-playfair font-bold text-white leading-tight drop-shadow-md">
                      Catalogue Tiệc Cưới 2026
                    </h1>
                    <div className="mt-3.5 px-4 py-1.5 border border-[#D4AF37]/75 text-[#F3D58D] text-[11px] sm:text-xs tracking-[0.14em] uppercase">
                      Áp dụng: {cfg.promoPeriod}
                    </div>
                    <button
                      type="button"
                      onClick={() => goToPage(1)}
                      className="mt-5 min-h-[44px] px-7 py-2.5 rounded-full border border-[#D4AF37] bg-black/30 backdrop-blur-xs text-white hover:bg-[#D4AF37] hover:text-[#1C1917] transition-all text-xs uppercase tracking-[0.2em] font-semibold cursor-pointer touch-manipulation"
                    >
                      Khám phá chi tiết →
                    </button>
                  </div>

                  <div className="text-[10px] sm:text-[11px] text-amber-100/85 leading-relaxed space-y-1 max-w-xl shrink-0">
                    <p>
                      * {cfg.vatNote}
                    </p>
                    <p>
                      {cfg.address} ·{' '}
                      <a
                        href={`tel:${cfg.hotlineDigits}`}
                        className="font-semibold text-[#F3D58D] hover:underline whitespace-nowrap"
                      >
                        Hotline: {cfg.hotline}
                      </a>
                    </p>
                  </div>
                </div>
              </section>
            );
          }

          /* ═══ TRANG 2: TỔNG QUAN & BẢNG TIÊU CHUẨN SẢNH TIỆC CƯỚI ═══ */
          if (pg.type === 'overview') {
            return (
              <section
                key={pg.id}
                className="w-screen h-[100dvh] shrink-0 snap-start bg-[#FAF7F0] pt-16 pb-6 px-5 sm:px-10 flex flex-col overflow-hidden"
              >
                <div className="max-w-5xl mx-auto w-full h-full flex flex-col gap-3.5 sm:gap-5 min-h-0">
                  <div className="space-y-1 shrink-0">
                    <span className="text-[10px] uppercase tracking-[0.26em] text-[#a66a3a] font-semibold block">
                      {pageNo} • Tổng Quan Hệ Thống Sảnh Cưới
                    </span>
                    <h2 className="text-xl sm:text-3xl font-playfair font-bold text-[#1C1917] leading-tight">
                      Bảng Tiêu Chuẩn {venues.length} Không Gian Tiệc Cưới
                    </h2>
                    <p className="text-xs sm:text-sm text-stone-600 font-light">
                      Kiến trúc trần cao 7m không cột chắn tại {cfg.address} — chạm tên sảnh để xem thư viện ảnh HD.
                    </p>
                  </div>

                  <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar pr-0.5 space-y-2.5 sm:space-y-0">
                    {/* Mobile Editorial Cards */}
                    <div className="md:hidden space-y-2.5 pb-1">
                      {venues.map((v) => (
                        <div
                          key={v.id}
                          className="rounded-2xl bg-white/80 border border-[#c59a3f]/30 p-3.5 space-y-1.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className="text-[10px] uppercase tracking-wider text-[#a66a3a] font-bold">
                                {v.floorTag} • {v.minGuests}–{v.maxGuests} khách
                              </span>
                              <Link
                                href={`/khong-gian/${v.slug}?from=catalogue`}
                                className="block font-playfair font-bold text-base text-[#1C1917] hover:text-[#a66a3a]"
                              >
                                {sanitizeWeddingText(v.name)} →
                              </Link>
                            </div>
                            <span className="px-2.5 py-0.5 rounded-full bg-[#FAF7F0] border border-[#c59a3f]/40 text-[#a66a3a] text-[11px] font-bold whitespace-nowrap shrink-0">
                              {v.fixedPackagePromoPrice > 0 ? `${fmt(v.fixedPackagePromoPrice)}đ` : 'Tiêu chuẩn'}
                            </span>
                          </div>
                          <p className="text-xs text-stone-700 font-light leading-snug">
                            {sanitizeWeddingText(v.servicesSummary || v.ledHighlight)}
                          </p>
                          <p className="text-[11px] text-stone-500">
                            Decor: {sanitizeWeddingText(v.decorPolicy)}
                          </p>
                        </div>
                      ))}
                    </div>

                    {/* Desktop Refined Table */}
                    <div className="hidden md:block bg-white/80 rounded-2xl border border-[#c59a3f]/30 overflow-hidden">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead className="border-b border-[#c59a3f]/30 text-[#a66a3a] uppercase text-[11px] bg-[#FAF7F0]">
                          <tr>
                            <th className="p-3.5">Không gian cưới</th>
                            <th className="p-3.5">Sức chứa</th>
                            <th className="p-3.5">Vị trí</th>
                            <th className="p-3.5">Trang thiết bị &amp; LED</th>
                            <th className="p-3.5">Chính sách Decor</th>
                            <th className="p-3.5 text-right">Gói cố định ưu đãi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#c59a3f]/20">
                          {venues.map((v) => (
                            <tr key={v.id} className="hover:bg-[#FAF7F0]/70 transition-colors">
                              <td className="p-3.5 font-playfair font-bold text-sm text-[#1C1917]">
                                <Link
                                  href={`/khong-gian/${v.slug}?from=catalogue`}
                                  className="hover:text-[#a66a3a] underline-offset-4 hover:underline"
                                >
                                  {sanitizeWeddingText(v.name)}
                                </Link>
                              </td>
                              <td className="p-3.5 font-semibold whitespace-nowrap">
                                {v.minGuests} – {v.maxGuests} khách
                              </td>
                              <td className="p-3.5 text-stone-700">{v.floorTag}</td>
                              <td className="p-3.5 text-stone-700">
                                {sanitizeWeddingText(v.servicesSummary || v.ledHighlight)}
                              </td>
                              <td className="p-3.5 text-stone-600">{sanitizeWeddingText(v.decorPolicy)}</td>
                              <td className="p-3.5 text-right font-bold text-[#a66a3a] whitespace-nowrap">
                                {v.fixedPackagePromoPrice > 0 ? `${fmt(v.fixedPackagePromoPrice)}đ` : 'Tiêu chuẩn'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="shrink-0 pt-2 border-t border-[#c59a3f]/25 flex flex-wrap items-center justify-between gap-2">
                    <Link
                      href="/khong-gian"
                      className="text-xs font-semibold text-[#a66a3a] hover:underline inline-flex items-center gap-1"
                    >
                      <span>Xem thư viện tất cả không gian cưới →</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => goToPage(pageIdx + 1)}
                      className="text-[11px] uppercase tracking-wider text-stone-500 hover:text-[#a66a3a] font-semibold cursor-pointer"
                    >
                      Xem chi tiết từng sảnh →
                    </button>
                  </div>
                </div>
              </section>
            );
          }

          /* ═══ TRANG 3 -> 7: CHI TIẾT TỪNG SẢNH & GÓI CỐ ĐỊNH ĐI KÈM ═══ */
          if (pg.type === 'venue' && pg.venue) {
            const v = pg.venue;
            const photos = (v.images || []).slice(0, 3);
            const items = Array.isArray(v.fixedPackageItems) ? v.fixedPackageItems : [];
            const cleanDesc = sanitizeWeddingText(v.description);
            return (
              <section
                key={pg.id}
                className="w-screen h-[100dvh] shrink-0 snap-start bg-[#FAF7F0] pt-16 pb-6 px-5 sm:px-10 flex flex-col overflow-hidden"
              >
                <div className="max-w-5xl mx-auto w-full h-full flex flex-col gap-3 sm:gap-4 min-h-0">
                  {/* Venue Header */}
                  <div className="shrink-0 space-y-1 border-b border-[#c59a3f]/25 pb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] uppercase tracking-[0.22em] text-[#a66a3a] font-bold">
                        {pageNo} • {v.floorTag} • {v.minGuests}–{v.maxGuests} Khách
                      </span>
                      {v.fixedPackageDiscountNote && (
                        <span className="px-2.5 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-[10px] font-bold">
                          {v.fixedPackageDiscountNote}
                        </span>
                      )}
                    </div>
                    <h2 className="text-xl sm:text-3xl font-playfair font-bold text-[#1C1917] leading-tight">
                      {sanitizeWeddingText(v.name)}
                    </h2>
                    {cleanDesc && (
                      <p className="text-xs text-stone-600 font-light line-clamp-2 leading-relaxed">
                        {cleanDesc}
                      </p>
                    )}
                  </div>

                  {/* Scroll-safe Body inside 100dvh */}
                  <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar space-y-3.5 pr-0.5">
                    {/* Photo Strip + Gallery Link */}
                    {photos.length > 0 && (
                      <div className="grid grid-cols-3 gap-2 sm:gap-3">
                        {photos.map((img, i) => (
                          <Link
                            key={i}
                            href={`/khong-gian/${v.slug}?from=catalogue`}
                            className="aspect-[16/10] rounded-xl overflow-hidden border border-[#c59a3f]/30 bg-stone-200 block group"
                          >
                            <img
                              src={img}
                              alt={`${v.name} ${i + 1}`}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              loading="lazy"
                            />
                          </Link>
                        ))}
                      </div>
                    )}

                    {/* Fixed Package Card */}
                    <div className="bg-white/85 rounded-2xl border border-[#c59a3f]/35 p-3.5 sm:p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#c59a3f]/25 pb-2.5">
                        <div>
                          <span className="text-[10px] uppercase tracking-widest text-[#a66a3a] font-bold block">
                            Gói Tiêu Chuẩn Lễ Cưới Đi Kèm
                          </span>
                          <h3 className="text-sm sm:text-base font-playfair font-bold text-[#1C1917]">
                            {sanitizeWeddingText(v.fixedPackageName)}
                          </h3>
                        </div>
                        <div className="text-left sm:text-right">
                          {v.fixedPackageListedTotal > v.fixedPackagePromoPrice && (
                            <div className="text-[11px] text-stone-400 line-through">
                              Niêm yết: {fmt(v.fixedPackageListedTotal)}đ
                            </div>
                          )}
                          <div className="text-sm sm:text-base font-bold text-rose-700">
                            Ưu đãi: {fmt(v.fixedPackagePromoPrice)}đ
                          </div>
                        </div>
                      </div>

                      {items.length > 0 ? (
                        <div className="divide-y divide-[#c59a3f]/20">
                          {items.map((it, idx) => (
                            <div key={idx} className="py-2 flex items-start justify-between gap-3 text-xs">
                              <div className="min-w-0">
                                <span className="font-medium text-[#1C1917] leading-snug block">
                                  {idx + 1}. {sanitizeWeddingText(it.name)}
                                </span>
                                <span className="text-[11px] text-stone-500">
                                  {it.qty} {it.unit}
                                </span>
                              </div>
                              <span className="font-semibold text-[#a66a3a] whitespace-nowrap shrink-0">
                                {fmt(it.totalPrice)}đ
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-stone-600 font-light">
                          Bao gồm âm thanh, ánh sáng &amp; tiêu chuẩn đón tiếp lễ cưới riêng biệt.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Contextual Footer Link */}
                  <div className="shrink-0 pt-2 border-t border-[#c59a3f]/25 flex flex-wrap items-center justify-between gap-2">
                    <Link
                      href={`/khong-gian/${v.slug}?from=catalogue`}
                      className="text-xs font-semibold text-[#a66a3a] hover:underline"
                    >
                      Xem trọn bộ {(v.images || []).length} ảnh thực tế →
                    </Link>
                    <Link
                      href="/du-toan-chi-phi"
                      className="text-[11px] uppercase tracking-wider font-bold text-stone-700 hover:text-[#a66a3a]"
                    >
                      Tính dự toán sảnh này →
                    </Link>
                  </div>
                </div>
              </section>
            );
          }

          /* ═══ QUY TRÌNH & CHÍNH SÁCH ĐẶT TIỆC CƯỚI ═══ */
          if (pg.type === 'process') {
            return (
              <section
                key={pg.id}
                className="w-screen h-[100dvh] shrink-0 snap-start bg-[#FAF7F0] pt-16 pb-6 px-5 sm:px-10 flex flex-col overflow-hidden"
              >
                <div className="max-w-4xl mx-auto w-full h-full flex flex-col justify-between gap-4 min-h-0">
                  <div className="space-y-1 shrink-0">
                    <span className="text-[10px] uppercase tracking-[0.26em] text-[#a66a3a] font-semibold block">
                      {pageNo} • Lộ Trình &amp; Chính Sách Cưới
                    </span>
                    <h2 className="text-xl sm:text-3xl font-playfair font-bold text-[#1C1917] leading-tight">
                      Quy Trình Đặt Tiệc Cưới 3 Giai Đoạn
                    </h2>
                    <p className="text-xs sm:text-sm text-stone-600 font-light">
                      Đồng hành cùng cô dâu chú rể và hai bên gia đình từ lúc giữ ngày đẹp đến ngày đón tiệc.
                    </p>
                  </div>

                  <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar pr-0.5">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-5">
                      {BOOKING_STEPS.map((st) => (
                        <div
                          key={st.step}
                          className="rounded-2xl bg-white/85 border border-[#c59a3f]/35 p-4 sm:p-5 space-y-2.5 flex flex-col justify-between"
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-2xl font-playfair font-bold text-[#c59a3f]">
                                {st.step}
                              </span>
                              <span className="px-2.5 py-0.5 rounded-full bg-[#1C1917] text-amber-200 text-[10px] font-bold">
                                {st.timing}
                              </span>
                            </div>
                            <h3 className="text-base font-playfair font-bold text-[#1C1917]">
                              {st.title}
                            </h3>
                            <ul className="space-y-1.5 text-xs text-stone-700 font-light leading-relaxed">
                              {st.items.map((txt, idx) => (
                                <li key={idx}>• {txt}</li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="mt-4 rounded-2xl bg-white/70 border border-[#c59a3f]/30 p-3.5 sm:p-4 text-xs text-stone-700 leading-relaxed">
                      <strong className="text-[#a66a3a]">Chính sách thuế &amp; báo giá Tiệc Cưới:</strong>{' '}
                      Toàn bộ mức giá trong Catalogue chưa bao gồm thuế VAT (8% đối với Đồ ăn &amp; Phí sảnh tiệc; 10% đối với Đồ uống). Áp dụng riêng cho hạng mục Tiệc Cưới tại Golden Palace Nam Định.
                    </div>
                  </div>
                </div>
              </section>
            );
          }

          /* ═══ DỊCH VỤ BỔ SUNG TIỆC CƯỚI & PHOTOBOOTH ═══ */
          if (pg.type === 'addons') {
            return (
              <section
                key={pg.id}
                className="w-screen h-[100dvh] shrink-0 snap-start bg-[#FAF7F0] pt-16 pb-6 px-5 sm:px-10 flex flex-col overflow-hidden"
              >
                <div className="max-w-5xl mx-auto w-full h-full flex flex-col gap-3.5 min-h-0">
                  <div className="space-y-1 shrink-0">
                    <span className="text-[10px] uppercase tracking-[0.26em] text-[#a66a3a] font-semibold block">
                      {pageNo} • Điểm Nhấn Lễ Cưới
                    </span>
                    <h2 className="text-xl sm:text-3xl font-playfair font-bold text-[#1C1917] leading-tight">
                      Dịch Vụ Bổ Sung Tiệc Cưới ({addOns.length} Hạng Mục)
                    </h2>
                    <p className="text-xs sm:text-sm text-stone-600 font-light">
                      Photobooth chụp ảnh lấy ngay, MC lễ cưới, Ca sĩ, Ban nhạc &amp; Hiệu ứng sân khấu trao nhẫn.
                    </p>
                  </div>

                  <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar pr-0.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3 pb-1">
                      {addOns.map((a) => (
                        <div
                          key={a.id}
                          className="rounded-2xl bg-white/85 border border-[#c59a3f]/30 p-3.5 space-y-1.5 flex flex-col justify-between"
                        >
                          <div>
                            <span className="text-[10px] uppercase tracking-wider font-bold text-[#a66a3a] block">
                              {sanitizeWeddingText(a.category)}
                            </span>
                            <h3 className="font-playfair font-bold text-sm text-[#1C1917] mt-0.5 leading-snug">
                              {sanitizeWeddingText(a.name)}
                            </h3>
                          </div>
                          <div className="pt-1.5 border-t border-[#c59a3f]/20">
                            <div className="text-xs font-bold text-rose-700">{a.priceLabel}</div>
                            {a.description && a.description !== a.priceLabel && (
                              <p className="text-[11px] text-stone-600 font-light mt-0.5">
                                {sanitizeWeddingText(a.description)}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="shrink-0 pt-2 border-t border-[#c59a3f]/25 flex items-center justify-between">
                    <Link
                      href="/du-toan-chi-phi"
                      className="text-xs font-semibold text-[#a66a3a] hover:underline"
                    >
                      Tích chọn dịch vụ vào Dự toán Tiệc cưới →
                    </Link>
                  </div>
                </div>
              </section>
            );
          }

          /* ═══ CÁ NHÂN HÓA LỄ CƯỚI (DẪN LINK TRỰC TIẾP) ═══ */
          if (pg.type === 'personalize') {
            return (
              <section
                key={pg.id}
                className="w-screen h-[100dvh] shrink-0 snap-start bg-[#FAF7F0] pt-16 pb-6 px-5 sm:px-10 flex flex-col justify-between overflow-hidden"
              >
                <div className="max-w-3xl mx-auto w-full h-full flex flex-col justify-between gap-3.5 min-h-0">
                  <div className="space-y-1 shrink-0">
                    <span className="text-[10px] uppercase tracking-[0.26em] text-[#a66a3a] font-semibold block">
                      {pageNo} • Đặc Quyền Dâu Rể Miễn Phí
                    </span>
                    <h2 className="text-xl sm:text-3xl font-playfair font-bold text-[#1C1917] leading-tight">
                      Cá Nhân Hóa Phông LED, Âm Nhạc &amp; Thiệp Cưới
                    </h2>
                    <p className="text-xs sm:text-sm text-stone-600 font-light">
                      Chạm trực tiếp vào từng hạng mục bên dưới để tự thiết kế và gửi về bộ phận kỹ thuật Golden Palace.
                    </p>
                  </div>

                  <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar space-y-3 my-auto">
                    {[
                      {
                        num: '01',
                        title: 'Customize Phông LED Sân Khấu Cưới',
                        desc: 'Tùy chỉnh tên cô dâu chú rể, ngày thành hôn và album ảnh cưới trình chiếu trên màn LED 30m² P2.5.',
                        href: '/ca-nhan-hoa?tab=led&from=catalogue',
                        cta: 'Thiết kế Phông LED →',
                      },
                      {
                        num: '02',
                        title: 'Kịch Bản Âm Nhạc 4 Giai Đoạn Lễ Cưới',
                        desc: 'Chủ động chọn bản nhạc cho từng khoảnh khắc: Đón khách — Lên lễ đường — Trao nhẫn & Rót rượu — Khai tiệc.',
                        href: '/ca-nhan-hoa?tab=music&from=catalogue',
                        cta: 'Chọn Kịch Bản Nhạc →',
                      },
                      {
                        num: '03',
                        title: 'Thiệp Cưới Điện Tử Online Miễn Phí',
                        desc: 'Khởi tạo thiệp cưới trực tuyến sang trọng kèm bản đồ chỉ đường và xác nhận tham dự (RSVP) gửi khách qua Zalo.',
                        href: '/ca-nhan-hoa?tab=invitation&from=catalogue',
                        cta: 'Tạo Thiệp Cưới Online →',
                      },
                    ].map((item) => (
                      <Link
                        key={item.num}
                        href={item.href}
                        className="block rounded-2xl bg-white/85 border border-[#c59a3f]/35 hover:border-[#a66a3a] p-4 sm:p-5 transition-all group"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1">
                            <span className="text-[10px] font-bold uppercase tracking-widest text-[#a66a3a]">
                              Đặc quyền {item.num}
                            </span>
                            <h3 className="text-base sm:text-lg font-playfair font-bold text-[#1C1917] group-hover:text-[#a66a3a]">
                              {item.title}
                            </h3>
                            <p className="text-xs text-stone-600 font-light leading-relaxed">
                              {item.desc}
                            </p>
                          </div>
                        </div>
                        <div className="mt-2.5 text-xs font-semibold text-[#a66a3a]">
                          {item.cta}
                        </div>
                      </Link>
                    ))}
                  </div>

                  <div className="shrink-0 pt-1">
                    <Link
                      href="/ca-nhan-hoa?from=catalogue"
                      className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-full border border-[#a66a3a] text-[#a66a3a] hover:bg-[#a66a3a] hover:text-white transition-colors text-xs font-semibold tracking-wider uppercase inline-flex items-center justify-center"
                    >
                      Mở trang Cá Nhân Hóa Lễ Cưới →
                    </Link>
                  </div>
                </div>
              </section>
            );
          }

          /* ═══ THỰC ĐƠN TIỆC CƯỚI (GỘP 18 SET THÀNH 1 TRANG DUY NHẤT) ═══ */
          if (pg.type === 'menu-summary') {
            return (
              <section
                key={pg.id}
                className="w-screen h-[100dvh] shrink-0 snap-start bg-[#FAF7F0] pt-16 pb-8 px-6 sm:px-10 flex flex-col justify-between overflow-hidden"
              >
                <div className="max-w-2xl mx-auto w-full h-full flex flex-col justify-between py-2 sm:py-6">
                  <div className="space-y-1.5">
                    <span className="text-[10px] uppercase tracking-[0.28em] text-[#a66a3a] font-semibold block">
                      {pageNo} • Ẩm Thực Tiệc Cưới Tinh Hoa
                    </span>
                    <h2 className="text-2xl sm:text-4xl font-playfair font-bold text-[#1C1917] leading-tight">
                      Thực Đơn Tiệc Cưới
                    </h2>
                  </div>

                  <div className="space-y-5 my-auto">
                    <div className="border-y border-[#c59a3f]/35 py-5 sm:py-6 space-y-2.5">
                      <span className="text-[11px] uppercase tracking-[0.22em] text-stone-500 block">
                        Khoảng giá chính thức ({setCount} Set Menu Mâm 10 Khách)
                      </span>
                      <div className="text-2xl sm:text-4xl font-playfair font-bold text-[#a66a3a]">
                        {fmt(minPerTable)}đ – {fmt(maxPerTable)}đ
                        <span className="text-sm sm:text-base font-normal text-stone-600 block sm:inline sm:ml-2">
                          / mâm 10 khách
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-stone-700 font-light">
                        Tương đương từ <strong className="font-semibold text-[#1C1917]">{fmt(minPerGuest)}đ đến {fmt(maxPerGuest)}đ / khách</strong> (Chưa bao gồm VAT 8%).
                      </p>
                    </div>

                    <div className="space-y-2 text-xs sm:text-sm text-stone-700 font-light leading-relaxed">
                      <h3 className="font-playfair font-bold text-base text-[#1C1917]">
                        Định hướng mâm cỗ cưới tròn đầy &amp; chỉn chu
                      </h3>
                      <p>• Cân đối 10 món đặc sắc từ khai vị thanh tao, hải sản tươi sống, món chính đặc sản đến canh và tráng miệng hài hòa khẩu vị ba thế hệ.</p>
                      <p>• Linh hoạt tùy biến món ăn theo mùa và khẩu vị riêng của hai bên gia đình; hỗ trợ thêm Menu Chuyên món &amp; Combo Trẻ em riêng.</p>
                    </div>
                  </div>

                  <div className="pt-2">
                    <Link
                      href="/thuc-don?tab=SET_TIEC&from=catalogue"
                      className="w-full sm:w-auto min-h-[46px] px-6 py-3 rounded-full border border-[#a66a3a] text-[#a66a3a] hover:bg-[#a66a3a] hover:text-white transition-colors text-xs font-semibold tracking-wider uppercase inline-flex items-center justify-center gap-2"
                    >
                      <span>Xem chi tiết {setCount} Set Thực đơn →</span>
                    </Link>
                  </div>
                </div>
              </section>
            );
          }

          /* ═══ ĐỒ UỐNG & PHÍ MANG VÀO ═══ */
          if (pg.type === 'beverages') {
            return (
              <section
                key={pg.id}
                className="w-screen h-[100dvh] shrink-0 snap-start bg-[#FAF7F0] pt-16 pb-6 px-5 sm:px-10 flex flex-col overflow-hidden"
              >
                <div className="max-w-5xl mx-auto w-full h-full flex flex-col gap-3.5 min-h-0">
                  <div className="space-y-1 shrink-0">
                    <span className="text-[10px] uppercase tracking-[0.26em] text-[#a66a3a] font-semibold block">
                      {pageNo} • Đồ Uống Tiệc Cưới
                    </span>
                    <h2 className="text-xl sm:text-3xl font-playfair font-bold text-[#1C1917] leading-tight">
                      Bảng Giá Đồ Uống &amp; Phí Mang Vào
                    </h2>
                    <p className="text-xs sm:text-sm text-stone-600 font-light">
                      Không bán theo thùng — chỉ tính tiền theo số lượng thực tế sử dụng sau tiệc cưới.
                    </p>
                  </div>

                  <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar pr-0.5">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pb-1">
                      <div className="lg:col-span-7 bg-white/85 rounded-2xl border border-[#c59a3f]/30 p-4 space-y-2.5">
                        <h3 className="font-playfair font-bold text-base text-[#1C1917] border-b border-[#c59a3f]/20 pb-2">
                          Đồ Uống Phục Vụ Tại Nhà Hàng
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                          {drinks.map((d) => (
                            <div
                              key={d.id}
                              className="flex justify-between items-center gap-2 py-1.5 px-2.5 rounded-xl bg-[#FAF7F0] border border-[#c59a3f]/20"
                            >
                              <span className="font-medium text-stone-800">{d.name}</span>
                              <span className="font-bold text-[#a66a3a] whitespace-nowrap shrink-0">
                                {d.priceLabel}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="lg:col-span-5 bg-[#1C1917] text-white rounded-2xl border border-[#c59a3f]/50 p-4 space-y-3">
                        <h3 className="font-playfair font-bold text-base text-[#e3a638]">
                          Phí Mang Đồ Uống Vào Sảnh
                        </h3>
                        <div className="space-y-2 text-xs">
                          {corkageFees.map((f) => (
                            <div
                              key={f.id}
                              className="flex justify-between items-center gap-2 border-b border-white/10 pb-1.5"
                            >
                              <span className="text-stone-200">{f.name}</span>
                              <span className="font-bold text-amber-300 whitespace-nowrap shrink-0">
                                {f.priceLabel}
                              </span>
                            </div>
                          ))}
                        </div>
                        <p className="text-[11px] text-amber-100/90 bg-white/10 p-3 rounded-xl leading-relaxed font-light">
                          Phí đã bao gồm đá lạnh, ly cốc, nậm sứ đựng rượu và nhân viên phục vụ tận bàn.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0 pt-2 border-t border-[#c59a3f]/25 flex items-center justify-between">
                    <Link
                      href="/thuc-don?tab=DO_UONG&from=catalogue"
                      className="text-xs font-semibold text-[#a66a3a] hover:underline"
                    >
                      Xem bảng giá Đồ uống đầy đủ →
                    </Link>
                  </div>
                </div>
              </section>
            );
          }

          /* ═══ TRANG KẾT: LIÊN HỆ & ĐẶT LỊCH TIỆC CƯỚI ═══ */
          return (
            <section
              key={pg.id}
              className="w-screen h-[100dvh] shrink-0 snap-start bg-[#FAF7F0] pt-16 pb-8 px-6 sm:px-10 flex flex-col justify-center overflow-hidden"
            >
              <div className="max-w-lg mx-auto w-full text-center border border-[#c59a3f]/35 rounded-3xl bg-white/75 px-6 py-8 sm:px-10 sm:py-11 space-y-5 shadow-xs">
                <img
                  src="/logo-icon.png"
                  alt="Golden Palace"
                  className="h-11 w-auto mx-auto opacity-95"
                />

                <div className="space-y-2">
                  <span className="text-[10px] uppercase tracking-[0.28em] text-[#a66a3a] font-semibold block">
                    {pageNo} • Golden Palace Nam Định
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-playfair font-bold text-[#1C1917] leading-snug">
                    Trọn Vẹn Khoảnh Khắc Chung Đôi
                  </h2>
                  <p className="text-xs sm:text-sm text-stone-600 font-light leading-relaxed">
                    Chúc hai bạn một khởi đầu viên mãn và hành trình trăm năm hạnh phúc. Ấn phẩm &amp; chính sách này áp dụng riêng cho hạng mục Tiệc Cưới.
                  </p>
                </div>

                <div className="w-12 h-[1px] bg-[#c59a3f] mx-auto" />

                <div className="space-y-1.5 text-xs sm:text-sm text-stone-700">
                  <p className="font-light">{cfg.address}</p>
                  <p className="text-[11px] text-stone-500">Đón khách tham quan sảnh cưới: {cfg.openHours} hàng ngày</p>
                  <p className="pt-1">
                    Hotline tư vấn Tiệc Cưới:{' '}
                    <a
                      href={`tel:${cfg.hotlineDigits}`}
                      className="font-bold text-[#a66a3a] hover:underline whitespace-nowrap"
                    >
                      {cfg.hotlineDisplay}
                    </a>
                  </p>
                </div>

                <div className="pt-2 space-y-3">
                  <Link
                    href="/du-toan-chi-phi"
                    className="w-full min-h-[48px] px-6 py-3.5 rounded-full bg-gradient-to-r from-[#d49b35] to-[#a66a3a] text-white text-xs font-bold uppercase tracking-widest shadow-md hover:opacity-95 transition-opacity inline-flex items-center justify-center"
                  >
                    Dự toán chi phí Tiệc cưới
                  </Link>

                  <div>
                    <Link
                      href="/"
                      className="text-[11px] text-stone-500 hover:text-[#a66a3a] tracking-wider uppercase transition-colors inline-block py-1"
                    >
                      Về trang chủ Golden Palace
                    </Link>
                  </div>
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
