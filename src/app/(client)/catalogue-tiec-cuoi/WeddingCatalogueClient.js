'use client';

import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { DEFAULT_SITE_CONFIG } from '@/lib/site-config-defaults';
import { groupAndSortAddOns } from '@/lib/addon-utils';

const WEDDING_VENUE_ORDER = ['tang-2', 'tang-3', 'tang-4', 'quay-bar'];
const DEFAULT_DECOR_POLICY =
  'Sử dụng gói dịch vụ cố định của sảnh; trang trí phát sinh bên ngoài có phụ phí tùy mức độ.';

function renderAddressNoOrphan(address = '') {
  const clean = String(address || '').trim();
  const marker = 'Tỉnh Ninh Bình';
  const idx = clean.indexOf(marker);
  if (idx > 0) {
    const head = clean.slice(0, idx).trim();
    const tail = clean.slice(idx).trim();
    return (
      <>
        {head}{' '}
        <span className="whitespace-nowrap">{tail}</span>
      </>
    );
  }
  const parts = clean.split(/\s+/);
  if (parts.length > 2) {
    const head = parts.slice(0, -2).join(' ');
    const tail = parts.slice(-2).join(' ');
    return (
      <>
        {head}{' '}
        <span className="whitespace-nowrap">{tail}</span>
      </>
    );
  }
  return clean;
}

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

  const weddingVenues = useMemo(() => {
    return (Array.isArray(venues) ? venues : [])
      .filter((v) => v && v.slug !== 'phong-vip' && v.isWeddingVenue !== false)
      .sort((a, b) => {
        const ia = WEDDING_VENUE_ORDER.indexOf(a.slug);
        const ib = WEDDING_VENUE_ORDER.indexOf(b.slug);
        if (ia !== -1 && ib !== -1) return ia - ib;
        if (ia !== -1) return -1;
        if (ib !== -1) return 1;
        return 0;
      })
      .slice(0, 4);
  }, [venues]);

  const { entertainment: entertainmentAddOns, accessory: accessoryAddOns } = useMemo(
    () => groupAndSortAddOns(addOns),
    [addOns]
  );

  // Cấu trúc 13 trang: Bìa + 4 Không gian + 4 Chi tiết từng sảnh + Quy trình
  // + 2 trang Dịch vụ bổ sung (Giải trí / Phụ kiện) + Cá nhân hóa + Thực đơn + Đồ uống + Lời kết
  const pages = useMemo(() => {
    return [
      { id: 'cover', type: 'cover' },
      { id: 'overview', type: 'overview' },
      ...weddingVenues.map((v) => ({ id: `venue-${v.slug}`, type: 'venue', venue: v })),
      { id: 'process', type: 'process' },
      { id: 'addons-entertainment', type: 'addons-entertainment' },
      { id: 'addons-accessory', type: 'addons-accessory' },
      { id: 'personalize', type: 'personalize' },
      { id: 'menu-summary', type: 'menu-summary' },
      { id: 'beverages', type: 'beverages' },
      { id: 'closing', type: 'closing' },
    ];
  }, [weddingVenues]);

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
  const coverImage = '/images/hd-venues/tang-3-hd-14.jpg';
  const closingImage = '/images/hd-venues/tang-2-hd-30.jpg';
  const hotlineDisplay = cfg.hotlineDisplay || cfg.hotline || '02286 595959';
  const totalFormatted = String(totalPages).padStart(2, '0');
  const currentFormatted = String(activePage + 1).padStart(2, '0');
  const progressWidth = `${((activePage + 1) / totalPages) * 100}%`;

  return (
    <div className="h-[100dvh] w-screen overflow-hidden relative bg-[#FAF7F0] text-[#1C1917] font-montserrat select-none">
      {/* Ultra-thin Top Hairline Bar */}
      <header
        className={`fixed top-0 inset-x-0 z-30 h-12 px-5 sm:px-8 flex items-center justify-between transition-colors duration-300 ${
          isCover
            ? 'bg-transparent pointer-events-none'
            : 'text-[#1C1917] bg-[#FAF7F0]/90 backdrop-blur-sm'
        }`}
      >
        {isCover ? (
          <span aria-hidden="true" />
        ) : (
          <Link
            href="/"
            className="text-[11px] sm:text-xs font-playfair font-bold tracking-[0.26em] uppercase whitespace-nowrap transition-opacity hover:opacity-75 text-[#8A6327]"
          >
            GOLDEN PALACE
          </Link>
        )}

        <span
          className={`text-[11px] tracking-[0.2em] font-semibold tabular-nums ${
            isCover
              ? 'px-2.5 py-0.5 rounded-full bg-black/35 backdrop-blur-sm text-[#FFFDF9] border border-white/20'
              : 'text-[#8A6327]'
          }`}
        >
          {currentFormatted} / {totalFormatted}
        </span>

        {/* 1px Gold Hairline Progress */}
        <div
          className={`absolute inset-x-0 h-[1px] ${
            isCover ? 'top-0 bg-[#c59a3f]/30' : 'bottom-0 bg-[#c59a3f]/25'
          }`}
        >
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
          <span className="hidden md:inline-flex items-center justify-center w-9 h-9 rounded-full bg-white/80 backdrop-blur-sm border border-[#c59a3f]/40 text-[#8A6327] opacity-75 hover:opacity-100 shadow-sm transition-opacity">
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
          <span className="hidden md:inline-flex items-center justify-center w-9 h-9 rounded-full bg-white/80 backdrop-blur-sm border border-[#c59a3f]/40 text-[#8A6327] opacity-75 hover:opacity-100 shadow-sm transition-opacity">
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

          /* ═══ TRANG 1: BÌA SÁCH TIỆC CƯỚI (EDITORIAL BOTTOM-SHEET Ở 1/3 CHÂN TRANG) ═══ */
          if (pg.type === 'cover') {
            return (
              <section
                key={pg.id}
                className="w-screen h-[100dvh] shrink-0 snap-start relative overflow-hidden bg-[#14110f] flex flex-col justify-end"
              >
                <img
                  data-testid="cover-bg-image"
                  src={coverImage}
                  alt="Không gian sảnh cưới Golden Palace Nam Định"
                  className="absolute inset-0 w-full h-full object-cover object-top"
                />

                {/* Giải phóng 2/3 phía trên bức ảnh; hạ toàn bộ nội dung vào dải Editorial Bottom-Sheet ở chân trang */}
                <div
                  data-testid="cover-bottom-sheet"
                  style={{
                    background:
                      'linear-gradient(to top, #FFFDF9 0%, rgba(255,253,249,0.97) 56%, rgba(255,253,249,0.85) 77%, rgba(255,253,249,0) 100%)',
                  }}
                  className="relative z-10 w-full pt-14 pb-4 sm:pt-20 sm:pb-6 px-4 sm:px-8 shrink-0"
                >
                  <div className="max-w-lg mx-auto flex flex-col items-center text-center">
                    <img
                      src="/logo-icon.png"
                      alt="Golden Palace Nam Định"
                      className="h-8 sm:h-10 w-auto mx-auto object-contain"
                    />
                    <div className="text-[10.5px] sm:text-xs tracking-[0.26em] uppercase font-bold text-[#8A6327] mt-1">
                      {cfg.brandName}
                    </div>
                    <div className="text-[10px] sm:text-xs tracking-[0.05em] text-[#57534E] font-medium mt-0.5">
                      {cfg.brandSubtitle}
                    </div>
                    <h1 className="text-[25px] sm:text-4xl font-playfair font-bold text-[#1C1917] leading-tight mt-1.5">
                      {cfg.catalogueTitle}
                    </h1>
                    <button
                      type="button"
                      onClick={() => goToPage(1)}
                      className="mt-2.5 sm:mt-3 min-h-[44px] px-7 py-2.5 rounded-full bg-gradient-to-r from-[#8A6327] via-[#B68635] to-[#8A6327] text-white hover:opacity-95 shadow-md transition-all text-[11px] sm:text-xs uppercase tracking-[0.18em] font-bold cursor-pointer touch-manipulation"
                    >
                      KHÁM PHÁ CHI TIẾT →
                    </button>
                    <div className="mt-2.5 space-y-0.5 text-[10px] sm:text-[11px] text-[#57534E] leading-snug">
                      {cfg.vatNote && <p>* {cfg.vatNote}</p>}
                      <p>
                        {renderAddressNoOrphan(cfg.address)} •{' '}
                        <a
                          href={`tel:${cfg.hotlineDigits}`}
                          className="font-bold text-[#8A6327] hover:underline whitespace-nowrap"
                        >
                          Hotline: {hotlineDisplay}
                        </a>
                      </p>
                    </div>
                  </div>
                </div>
              </section>
            );
          }

          /* ═══ TRANG 2: TỔNG QUAN 4 KHÔNG GIAN TIỆC CƯỚI (4x1 MOBILE / 2x2 DESKTOP) ═══ */
          if (pg.type === 'overview') {
            return (
              <section
                key={pg.id}
                className="w-screen h-[100dvh] shrink-0 snap-start bg-[#FAF7F0] pt-14 pb-4 px-4 sm:px-8 flex flex-col overflow-hidden"
              >
                <div className="max-w-5xl mx-auto w-full h-full flex flex-col gap-2.5 sm:gap-4 min-h-0">
                  <div className="shrink-0">
                    <span className="text-[10px] uppercase tracking-[0.26em] text-[#8A6327] font-semibold block">
                      {pageNo} • Không Gian Sảnh Cưới
                    </span>
                    <h2 className="text-xl sm:text-3xl font-playfair font-bold text-[#1C1917] leading-tight">
                      4 Không Gian Tiệc Cưới
                    </h2>
                  </div>

                  <div className="flex-1 min-h-0 flex flex-col gap-2.5 lg:grid lg:grid-cols-2 lg:grid-rows-2 lg:gap-4">
                    {weddingVenues.map((v) => {
                      const targetIdx = pages.findIndex((p) => p.id === `venue-${v.slug}`);
                      const cardImg = v.images?.[0] || '/images/hd-venues/tang-2-hd-15.jpg';
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => {
                            if (targetIdx >= 0) goToPage(targetIdx);
                          }}
                          data-testid={`overview-card-${v.slug}`}
                          className="relative flex-1 min-h-0 w-full rounded-2xl overflow-hidden border border-[#C59A3F]/45 shadow-sm group cursor-pointer text-left focus:outline-none focus:ring-2 focus:ring-[#8A6327] touch-manipulation"
                        >
                          <img
                            src={cardImg}
                            alt={sanitizeWeddingText(v.name)}
                            className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                          />
                          <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />
                          <div className="absolute inset-x-0 bottom-0 px-3.5 py-2.5 sm:px-5 sm:py-3.5 flex items-center justify-between gap-2">
                            <span className="font-playfair font-bold text-white text-[16px] sm:text-xl leading-tight truncate drop-shadow-sm">
                              {sanitizeWeddingText(v.name)}
                            </span>
                            <span className="text-[11px] sm:text-xs font-semibold text-[#F6DC97] bg-black/45 backdrop-blur-sm border border-[#D4AF37]/50 px-2.5 py-1 rounded-full whitespace-nowrap shrink-0">
                              {v.minGuests} – {v.maxGuests} khách →
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>
            );
          }

          /* ═══ TRANG 3 -> 6: CHI TIẾT TỪNG SẢNH, GÓI CỐ ĐỊNH & CHÍNH SÁCH DECOR ═══ */
          if (pg.type === 'venue' && pg.venue) {
            const v = pg.venue;
            const photos = (v.images || []).slice(0, 3);
            const items = Array.isArray(v.fixedPackageItems) ? v.fixedPackageItems : [];
            const cleanDesc = sanitizeWeddingText(v.description);
            const equipmentHighlight = sanitizeWeddingText(v.servicesSummary || v.ledHighlight);
            const decorNote = sanitizeWeddingText(v.decorPolicy) || DEFAULT_DECOR_POLICY;
            return (
              <section
                key={pg.id}
                className="w-screen h-[100dvh] shrink-0 snap-start bg-[#FAF7F0] pt-14 pb-4 sm:pb-6 px-4 sm:px-10 flex flex-col overflow-hidden"
              >
                <div className="max-w-5xl mx-auto w-full h-full flex flex-col gap-2.5 sm:gap-4 min-h-0">
                  {/* Venue Header */}
                  <div className="shrink-0 space-y-1 border-b border-[#c59a3f]/25 pb-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] uppercase tracking-[0.22em] text-[#8A6327] font-bold">
                        {pageNo} • {v.floorTag} • {v.minGuests}–{v.maxGuests} Khách
                      </span>
                      {v.fixedPackageDiscountNote && (
                        <span className="px-2 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-[10px] font-bold">
                          {v.fixedPackageDiscountNote}
                        </span>
                      )}
                    </div>
                    <h2 className="text-xl sm:text-3xl font-playfair font-bold text-[#1C1917] leading-tight">
                      {sanitizeWeddingText(v.name)}
                    </h2>
                    {cleanDesc && (
                      <p className="text-[11.5px] sm:text-xs text-stone-600 font-light line-clamp-2 leading-snug">
                        {cleanDesc}
                      </p>
                    )}
                  </div>

                  {/* Scroll-safe Body inside 100dvh */}
                  <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar space-y-2.5 sm:space-y-3.5 pr-0.5">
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
                    <div className="bg-white/85 rounded-2xl border border-[#c59a3f]/35 p-3 sm:p-5 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#c59a3f]/25 pb-2">
                        <div>
                          <span className="text-[10px] uppercase tracking-widest text-[#8A6327] font-bold block">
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
                            <div key={idx} className="py-1.5 flex items-start justify-between gap-3 text-xs">
                              <div className="min-w-0">
                                <span className="font-medium text-[#1C1917] leading-snug block">
                                  {idx + 1}. {sanitizeWeddingText(it.name)}
                                </span>
                                <span className="text-[10.5px] text-stone-500">
                                  {it.qty} {it.unit}
                                </span>
                              </div>
                              <span className="font-semibold text-[#8A6327] whitespace-nowrap shrink-0">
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

                    {/* Trang thiết bị nổi bật & Chính sách Decor */}
                    <div
                      data-testid={`venue-decor-policy-${v.slug}`}
                      className="rounded-2xl bg-[#FFFDF9] border border-[#c59a3f]/40 px-3.5 py-2.5 sm:px-4 sm:py-3.5 space-y-1.5 text-[11.5px] sm:text-xs text-stone-700 leading-relaxed"
                    >
                      {equipmentHighlight && (
                        <p>
                          <strong className="text-[#8A6327]">Trang thiết bị nổi bật:</strong>{' '}
                          {equipmentHighlight}
                        </p>
                      )}
                      <p>
                        <strong className="text-[#8A6327]">Chính sách Decor:</strong> {decorNote}
                      </p>
                    </div>
                  </div>

                  {/* Contextual Footer Link */}
                  <div className="shrink-0 pt-2 border-t border-[#c59a3f]/25 flex flex-wrap items-center justify-between gap-2">
                    <Link
                      href={`/khong-gian/${v.slug}?from=catalogue`}
                      className="text-xs font-semibold text-[#8A6327] hover:underline"
                    >
                      Xem trọn bộ {(v.images || []).length} ảnh thực tế →
                    </Link>
                    <Link
                      href="/du-toan-chi-phi"
                      className="text-[11px] uppercase tracking-wider font-bold text-stone-700 hover:text-[#8A6327]"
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

                    <div className="mt-4 rounded-2xl bg-white/70 border border-[#c59a3f]/30 p-3.5 sm:p-4 text-xs text-stone-700 leading-relaxed space-y-1">
                      <p>
                        <strong className="text-[#a66a3a]">Chính sách thuế &amp; báo giá Tiệc Cưới:</strong>{' '}
                        {cfg.vatNote}
                      </p>
                      {Array.isArray(cfg.coverNotes) && cfg.coverNotes.filter(Boolean).length > 0 && (
                        <ul className="space-y-0.5 text-[11px] text-stone-600">
                          {cfg.coverNotes.filter(Boolean).map((note, nIdx) => (
                            <li key={nIdx}>• {note}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>
              </section>
            );
          }

          /* ═══ DỊCH VỤ BỔ SUNG (TÁCH 2 TRANG LIỀN KỀ: GIẢI TRÍ & PHỤ KIỆN) ═══ */
          if (pg.type === 'addons-entertainment') {
            return (
              <section
                key={pg.id}
                className="w-screen h-[100dvh] shrink-0 snap-start bg-[#FAF7F0] pt-14 pb-4 sm:pb-6 px-4 sm:px-10 flex flex-col overflow-hidden"
              >
                <div className="max-w-4xl mx-auto w-full h-full flex flex-col gap-2.5 sm:gap-4 min-h-0">
                  <div className="space-y-0.5 shrink-0">
                    <span className="text-[10px] uppercase tracking-[0.26em] text-[#8A6327] font-semibold block">
                      {pageNo} • Dịch Vụ Bổ Sung Tiệc Cưới
                    </span>
                    <h2 className="text-xl sm:text-3xl font-playfair font-bold text-[#1C1917] leading-tight">
                      1. Giải Trí Nâng Cao
                    </h2>
                    <p className="text-[11.5px] sm:text-sm text-stone-600 font-light">
                      MC chuyên nghiệp, Ca sĩ, Nhạc công, Thiên thần dẫn đường &amp; Ban nhạc biểu diễn ({entertainmentAddOns.length} hạng mục).
                    </p>
                  </div>

                  <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar pr-0.5 flex flex-col justify-center">
                    <div className="bg-white/90 rounded-2xl border border-[#c59a3f]/35 divide-y divide-[#c59a3f]/20 px-3.5 sm:px-5 shadow-sm">
                      {entertainmentAddOns.map((a, idx) => {
                        const isContact = !(Number(a.price) > 0);
                        return (
                          <div
                            key={a.id}
                            className="py-2.5 sm:py-3 flex items-center justify-between gap-3"
                          >
                            <span className="text-[13px] sm:text-sm font-medium text-[#1C1917] leading-snug">
                              <span className="text-[#8A6327] font-bold mr-1.5 tabular-nums">
                                {idx + 1}.
                              </span>
                              {sanitizeWeddingText(a.name)}
                            </span>
                            <span
                              className={`text-xs sm:text-[13px] font-bold whitespace-nowrap shrink-0 tabular-nums ${
                                isContact ? 'text-stone-500' : 'text-[#8A6327]'
                              }`}
                            >
                              {a.priceLabel}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="shrink-0 pt-2 border-t border-[#c59a3f]/25 flex flex-wrap items-center justify-between gap-2">
                    <Link
                      href="/du-toan-chi-phi"
                      className="text-xs font-semibold text-[#8A6327] hover:underline"
                    >
                      Tích chọn vào Dự toán →
                    </Link>
                    <button
                      type="button"
                      onClick={() => goToPage(pageIdx + 1)}
                      className="text-[11px] uppercase tracking-wider text-stone-600 hover:text-[#8A6327] font-bold cursor-pointer"
                    >
                      2. Phụ kiện nâng cao →
                    </button>
                  </div>
                </div>
              </section>
            );
          }

          if (pg.type === 'addons-accessory') {
            return (
              <section
                key={pg.id}
                className="w-screen h-[100dvh] shrink-0 snap-start bg-[#FAF7F0] pt-14 pb-3.5 sm:pb-6 px-4 sm:px-10 flex flex-col overflow-hidden"
              >
                <div className="max-w-4xl mx-auto w-full h-full flex flex-col gap-2 sm:gap-3.5 min-h-0">
                  <div className="space-y-0.5 shrink-0">
                    <span className="text-[10px] uppercase tracking-[0.26em] text-[#8A6327] font-semibold block">
                      {pageNo} • Dịch Vụ Bổ Sung Tiệc Cưới
                    </span>
                    <h2 className="text-xl sm:text-3xl font-playfair font-bold text-[#1C1917] leading-tight">
                      2. Phụ Kiện Nâng Cao
                    </h2>
                    <p className="text-[11px] sm:text-sm text-stone-600 font-light">
                      Nghi thức sân khấu, Photobooth lấy ngay &amp; trang trí theo yêu cầu ({accessoryAddOns.length} hạng mục).
                    </p>
                  </div>

                  <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar pr-0.5 space-y-2 sm:space-y-3">
                    <div className="bg-white/90 rounded-2xl border border-[#c59a3f]/35 divide-y divide-[#c59a3f]/15 px-3 sm:px-5 shadow-sm">
                      {accessoryAddOns.map((a, idx) => {
                        const isContact = !(Number(a.price) > 0);
                        return (
                          <div
                            key={a.id}
                            className="py-1.5 sm:py-2.5 flex items-center justify-between gap-2.5"
                          >
                            <span className="text-[12px] sm:text-sm font-medium text-[#1C1917] leading-tight">
                              <span className="text-[#8A6327] font-bold mr-1 tabular-nums">
                                {idx + 1}.
                              </span>
                              {sanitizeWeddingText(a.name)}
                            </span>
                            <span
                              className={`text-[11.5px] sm:text-[13px] font-bold whitespace-nowrap shrink-0 tabular-nums ${
                                isContact ? 'text-stone-500' : 'text-[#8A6327]'
                              }`}
                            >
                              {a.priceLabel}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {Array.isArray(cfg.addonsNotes) && cfg.addonsNotes.filter(Boolean).length > 0 && (
                      <div className="rounded-xl bg-[#FFFDF9] border border-[#c59a3f]/45 px-3 py-2 sm:px-4 sm:py-3 text-[10.5px] sm:text-xs text-stone-700 leading-snug space-y-1">
                        {cfg.addonsNotes.filter(Boolean).map((note, idx) => (
                          <p key={idx}>• {note}</p>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="shrink-0 pt-1.5 border-t border-[#c59a3f]/25 flex items-center justify-between">
                    <Link
                      href="/du-toan-chi-phi"
                      className="text-xs font-semibold text-[#8A6327] hover:underline"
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
                        Tương đương từ <strong className="font-semibold text-[#1C1917]">{fmt(minPerGuest)}đ đến {fmt(maxPerGuest)}đ / khách</strong>{cfg.menuSubNote ? ` (${cfg.menuSubNote})` : ''}.
                      </p>
                    </div>

                    {Array.isArray(cfg.menuStandardNotes) && cfg.menuStandardNotes.filter(Boolean).length > 0 && (
                      <div className="space-y-2 text-xs sm:text-sm text-stone-700 font-light leading-relaxed">
                        <h3 className="font-playfair font-bold text-base text-[#1C1917]">
                          Quy chuẩn &amp; Lưu ý Thực Đơn Tiệc Cưới
                        </h3>
                        {cfg.menuStandardNotes.filter(Boolean).map((note, idx) => (
                          <p key={idx}>• {note}</p>
                        ))}
                      </div>
                    )}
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
                    {cfg.drinksSubNote && (
                      <p className="text-xs sm:text-sm text-stone-600 font-light">
                        {cfg.drinksSubNote}
                      </p>
                    )}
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
                        {cfg.drinksNote && (
                          <p className="text-[11px] text-amber-100/90 bg-white/10 p-3 rounded-xl leading-relaxed font-light">
                            {cfg.drinksNote}
                          </p>
                        )}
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

          /* ═══ TRANG KẾT: LIÊN HỆ & ĐẶT LỊCH TIỆC CƯỚI (ẢNH SẢNH RIÊNG BIỆT + GLASS CARD GỌN) ═══ */
          return (
            <section
              key={pg.id}
              className="w-screen h-[100dvh] shrink-0 snap-start relative overflow-hidden bg-[#14110f] pt-14 pb-6 px-4 sm:px-10 flex flex-col justify-center"
            >
              <img
                data-testid="closing-bg-image"
                src={closingImage}
                alt="Tháp ly champagne & hoa cưới Golden Palace Nam Định"
                className="absolute inset-0 w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-black/25" />

              <div
                data-testid="closing-glass-card"
                className="relative z-10 max-w-[322px] sm:max-w-md mx-auto w-full text-center border border-[#C59A3F]/65 rounded-3xl bg-[#FFFDF9]/90 backdrop-blur-md px-5 py-5 sm:px-9 sm:py-8 space-y-3.5 shadow-[0_20px_50px_rgba(0,0,0,0.28)]"
              >
                <img
                  src="/logo-icon.png"
                  alt="Golden Palace Nam Định"
                  className="h-10 sm:h-12 w-auto mx-auto object-contain"
                />

                <div className="space-y-1.5">
                  <span className="text-[10px] uppercase tracking-[0.26em] text-[#8A6327] font-bold block">
                    {cfg.brandName}
                  </span>
                  <h2 className="text-[22px] sm:text-3xl font-playfair font-bold text-[#1C1917] leading-snug text-balance">
                    Trọn Vẹn Khoảnh Khắc
                    <br />
                    <span className="text-[#8A6327]">Chung Đôi</span>
                  </h2>
                  <p className="text-xs sm:text-sm text-[#44403C] font-normal leading-relaxed">
                    Chúc hai bạn cùng hai bên gia đình một khởi đầu viên mãn, ngập tràn yêu thương và hành trình trăm năm hạnh phúc.
                  </p>
                </div>

                <div className="w-12 h-[1px] bg-[#C59A3F] mx-auto" />

                <div className="space-y-1.5 text-xs sm:text-sm text-[#44403C]">
                  <p data-testid="closing-address" className="font-medium leading-snug">
                    {renderAddressNoOrphan(cfg.address)}
                  </p>
                  <p data-testid="closing-hours" className="text-[11px] sm:text-xs text-stone-600 leading-snug">
                    <span>Đón khách tham quan sảnh cưới:</span>{' '}
                    <span className="whitespace-nowrap font-medium text-[#44403C]">
                      {cfg.openHours} hàng ngày
                    </span>
                  </p>
                </div>

                <div className="pt-1 space-y-2.5">
                  <Link
                    href="/du-toan-chi-phi"
                    className="w-full min-h-[48px] px-5 py-3 rounded-full bg-gradient-to-r from-[#8A6327] via-[#B68635] to-[#8A6327] text-white text-xs font-bold uppercase tracking-[0.14em] shadow-md hover:opacity-95 transition-opacity inline-flex items-center justify-center touch-manipulation"
                  >
                    DỰ TOÁN CHI PHÍ TIỆC CƯỚI
                  </Link>

                  <a
                    href={`tel:${cfg.hotlineDigits}`}
                    className="w-full min-h-[48px] px-5 py-3 rounded-full border-2 border-[#8A6327] bg-white/85 text-[#8A6327] hover:bg-[#8A6327] hover:text-white transition-colors text-xs font-bold uppercase tracking-[0.12em] inline-flex items-center justify-center touch-manipulation whitespace-nowrap"
                  >
                    GỌI TƯ VẤN: {hotlineDisplay}
                  </a>

                  <div className="pt-0.5">
                    <Link
                      href="/"
                      className="text-[11px] text-stone-600 hover:text-[#8A6327] font-medium tracking-wider uppercase transition-colors inline-block py-1"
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
