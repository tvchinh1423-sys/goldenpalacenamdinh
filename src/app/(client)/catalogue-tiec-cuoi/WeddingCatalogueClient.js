'use client';

import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';

const fmt = (n) => new Intl.NumberFormat('vi-VN').format(Number(n) || 0);

function sanitizeWeddingText(str = '') {
  return String(str || '')
    .replace(/\s*[&,\/-]*\s*Hội nghị/gi, '')
    .replace(/\s*[&,\/-]*\s*Sự kiện\s*công\s*ty/gi, '')
    .replace(/\s*[&,\/-]*\s*Tổ\s*chức\s*sự\s*kiện/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export default function WeddingCatalogueClient({
  venues = [],
  setMenus = [],
}) {
  const TOTAL_PAGES = 6;
  const scrollerRef = useRef(null);
  const [activePage, setActivePage] = useState(0);

  // Chỉ giữ lại các không gian phù hợp cho Tiệc Cưới (loại phòng VIP ăn riêng nhỏ nếu có > 4 không gian)
  const weddingVenues = useMemo(() => {
    const filtered = venues.filter(
      (v) =>
        !String(v.name || '').toLowerCase().includes('phòng vip') &&
        !String(v.slug || '').includes('phong-vip')
    );
    return filtered.length > 0 ? filtered : venues;
  }, [venues]);

  // Mức giá khởi điểm thực đơn tiệc cưới trực tiếp từ Database
  const { minPerGuest, minPerTable, setCount } = useMemo(() => {
    const prices = setMenus
      .map((m) => Number(m.pricePerGuest) || 0)
      .filter((p) => p > 0);
    const minG = prices.length > 0 ? Math.min(...prices) : 320000;
    return {
      minPerGuest: minG,
      minPerTable: minG * 10,
      setCount: setMenus.length || 18,
    };
  }, [setMenus]);

  const goToPage = useCallback((idx) => {
    const clamped = Math.max(0, Math.min(TOTAL_PAGES - 1, idx));
    const el = scrollerRef.current;
    if (el) {
      el.scrollTo({
        left: clamped * el.clientWidth,
        behavior: 'smooth',
      });
    }
    setActivePage(clamped);
  }, []);

  const handleScroll = useCallback(() => {
    const el = scrollerRef.current;
    if (!el || el.clientWidth === 0) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    const clamped = Math.max(0, Math.min(TOTAL_PAGES - 1, idx));
    if (clamped !== activePage) {
      setActivePage(clamped);
    }
  }, [activePage]);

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
    weddingVenues[0]?.images?.[0] || '/images/hd-venues/tang-2-hd-15.jpg';
  const overviewImage =
    weddingVenues[1]?.images?.[0] ||
    weddingVenues[0]?.images?.[1] ||
    '/images/hd-venues/tang-3-hd-1.jpg';

  const progressWidth = `${((activePage + 1) / TOTAL_PAGES) * 100}%`;

  return (
    <div className="h-[100dvh] w-screen overflow-hidden relative bg-[#FAF7F0] text-[#1C1917] font-montserrat select-none">
      {/* Ultra-thin Top Hairline Bar */}
      <header
        className={`fixed top-0 inset-x-0 z-30 h-12 px-5 sm:px-8 flex items-center justify-between transition-colors duration-300 ${
          isCover
            ? 'text-amber-100 bg-gradient-to-b from-black/45 to-transparent'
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
          {String(activePage + 1).padStart(2, '0')} / 06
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
          className="fixed inset-y-14 left-0 w-7 sm:w-14 z-20 cursor-pointer flex items-center justify-start pl-2 focus:outline-none touch-manipulation"
        >
          <span className="hidden sm:inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/60 border border-[#c59a3f]/30 text-[#a66a3a] opacity-0 hover:opacity-80 transition-opacity">
            <span className="material-symbols-outlined text-base">chevron_left</span>
          </span>
        </button>
      )}
      {activePage < TOTAL_PAGES - 1 && (
        <button
          type="button"
          onClick={() => goToPage(activePage + 1)}
          aria-label="Trang tiếp theo"
          className="fixed inset-y-14 right-0 w-7 sm:w-14 z-20 cursor-pointer flex items-center justify-end pr-2 focus:outline-none touch-manipulation"
        >
          <span className="hidden sm:inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/60 border border-[#c59a3f]/30 text-[#a66a3a] opacity-0 hover:opacity-80 transition-opacity">
            <span className="material-symbols-outlined text-base">chevron_right</span>
          </span>
        </button>
      )}

      {/* Horizontal Book Scroller */}
      <div
        ref={scrollerRef}
        onScroll={handleScroll}
        className="flex h-full w-full overflow-x-auto overflow-y-hidden snap-x snap-mandatory scroll-smooth no-scrollbar"
      >
        {/* PAGE 1: BÌA SÁCH */}
        <section className="w-screen h-[100dvh] shrink-0 snap-start relative overflow-hidden bg-[#14110f] text-white flex flex-col justify-between pt-16 pb-8 px-6 sm:px-12">
          <div
            className="absolute inset-0 bg-cover bg-center scale-105"
            style={{ backgroundImage: `url('${coverImage}')` }}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/30 to-black/85" />

          <div className="relative z-10 flex-1 flex flex-col justify-end max-w-2xl mx-auto w-full pb-8 sm:pb-12 text-center sm:text-left">
            <img
              src="/logo-icon.png"
              alt="Golden Palace"
              className="h-10 sm:h-12 w-auto opacity-95 mx-auto sm:mx-0 mb-5"
            />
            <span className="text-[10px] sm:text-xs uppercase tracking-[0.32em] text-[#e3a638] font-semibold block mb-3">
              GOLDEN PALACE NAM ĐỊNH • 2026
            </span>
            <h1 className="text-4xl sm:text-6xl font-playfair font-bold tracking-tight text-white leading-[1.12]">
              Catalogue Tiệc Cưới
            </h1>
            <div className="w-14 h-[1px] bg-[#e3a638] my-5 mx-auto sm:mx-0" />
            <p className="text-sm sm:text-lg text-amber-50/90 font-light tracking-wide leading-relaxed">
              Không gian &amp; Dịch vụ trọn vẹn cho Ngày Chung Đôi
            </p>
          </div>

          <div className="relative z-10 max-w-2xl mx-auto w-full text-center sm:text-left">
            <button
              type="button"
              onClick={() => goToPage(1)}
              className="text-[11px] tracking-[0.22em] uppercase text-amber-200/85 hover:text-amber-100 font-medium cursor-pointer touch-manipulation"
            >
              Vuốt sang trái để lật mở →
            </button>
          </div>
        </section>

        {/* PAGE 2: TỔNG QUAN KHÔNG GIAN CƯỚI */}
        <section className="w-screen h-[100dvh] shrink-0 snap-start bg-[#FAF7F0] pt-16 pb-7 px-6 sm:px-10 flex flex-col justify-between overflow-hidden">
          <div className="max-w-3xl mx-auto w-full h-full flex flex-col justify-between gap-4 sm:gap-6">
            <div className="space-y-2 sm:space-y-3">
              <span className="text-[10px] uppercase tracking-[0.28em] text-[#a66a3a] font-semibold block">
                02 • Không Gian Lễ Cưới
              </span>
              <h2 className="text-2xl sm:text-4xl font-playfair font-bold text-[#1C1917] leading-tight">
                Kiến Trúc Hoàng Gia Cho Ngày Trọng Đại
              </h2>
            </div>

            <div className="w-full aspect-[16/10] sm:aspect-[16/9] max-h-[34vh] sm:max-h-[40vh] rounded-2xl overflow-hidden border border-[#c59a3f]/30 bg-stone-200 shrink-0 shadow-sm">
              <img
                src={overviewImage}
                alt="Không gian sảnh tiệc cưới Golden Palace Nam Định"
                className="w-full h-full object-cover"
              />
            </div>

            <p className="text-xs sm:text-base text-stone-700 font-light leading-relaxed sm:leading-loose">
              Tọa lạc tại 98 Đông A, KĐT Hòa Vượng, TP Nam Định, Golden Palace kiến tạo
              những đại sảnh tiệc cưới bề thế với trần cao 7m hoàn toàn không cột chắn,
              hệ đèn chùm pha lê lộng lẫy và lối đi lễ đường rộng rãi, đón tiếp trọn vẹn
              từ lễ cưới thân mật ấm cúng đến đại tiệc trăm mâm viên mãn.
            </p>

            <div className="grid grid-cols-3 border-y border-[#c59a3f]/35 py-3.5 sm:py-5 text-center divide-x divide-[#c59a3f]/30 shrink-0">
              <div className="px-2">
                <div className="text-lg sm:text-2xl font-playfair font-bold text-[#a66a3a]">
                  50 – 750
                </div>
                <div className="text-[10px] sm:text-xs text-stone-600 uppercase tracking-wider mt-0.5">
                  Khách mời lễ cưới
                </div>
              </div>
              <div className="px-2">
                <div className="text-lg sm:text-2xl font-playfair font-bold text-[#a66a3a]">
                  7m
                </div>
                <div className="text-[10px] sm:text-xs text-stone-600 uppercase tracking-wider mt-0.5">
                  Trần cao không cột
                </div>
              </div>
              <div className="px-2">
                <div className="text-lg sm:text-2xl font-playfair font-bold text-[#a66a3a]">
                  {String(weddingVenues.length).padStart(2, '0')} Sảnh
                </div>
                <div className="text-[10px] sm:text-xs text-stone-600 uppercase tracking-wider mt-0.5">
                  Tiệc cưới riêng biệt
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* PAGE 3: CÁC SẢNH TIỆC CƯỚI & TIÊU CHUẨN ĐI KÈM */}
        <section className="w-screen h-[100dvh] shrink-0 snap-start bg-[#FAF7F0] pt-16 pb-6 px-6 sm:px-10 flex flex-col overflow-hidden">
          <div className="max-w-4xl mx-auto w-full h-full flex flex-col gap-4 sm:gap-6 min-h-0">
            <div className="space-y-1.5 shrink-0">
              <span className="text-[10px] uppercase tracking-[0.28em] text-[#a66a3a] font-semibold block">
                03 • Hệ Thống Sảnh Cưới
              </span>
              <h2 className="text-2xl sm:text-4xl font-playfair font-bold text-[#1C1917] leading-tight">
                Sảnh Tiệc Cưới &amp; Tiêu Chuẩn Đi Kèm
              </h2>
              <p className="text-xs sm:text-sm text-stone-600 font-light">
                Mỗi sảnh cưới được thiết kế đồng bộ hệ thống sân khấu LED và gói trang trí lễ cưới tiêu chuẩn riêng.
              </p>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar pr-0.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 sm:gap-y-6 pb-2">
                {weddingVenues.map((v) => {
                  const ledNote =
                    sanitizeWeddingText(v.ledHighlight || v.servicesSummary) ||
                    'Âm thanh, ánh sáng & màn hình LED tiêu chuẩn';
                  const itemCount = Array.isArray(v.fixedPackageItems)
                    ? v.fixedPackageItems.length
                    : 0;
                  return (
                    <div
                      key={v.id}
                      className="border-t border-[#c59a3f]/35 pt-3.5 sm:pt-4 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[10px] uppercase tracking-[0.2em] text-[#a66a3a] font-semibold">
                            {v.floorTag || 'Golden Palace'}
                          </span>
                          <h3 className="text-base sm:text-xl font-playfair font-bold text-[#1C1917] leading-snug">
                            {sanitizeWeddingText(v.name)}
                          </h3>
                        </div>
                        <span className="px-2.5 py-1 rounded-full border border-[#c59a3f]/50 text-[#a66a3a] text-[11px] font-semibold whitespace-nowrap shrink-0">
                          {v.minGuests}–{v.maxGuests} khách
                        </span>
                      </div>

                      <p className="text-xs text-stone-700 font-light leading-relaxed">
                        {ledNote}
                      </p>

                      <div className="flex items-center justify-between gap-2 text-[11px] text-stone-600 pt-0.5">
                        <span>
                          {itemCount > 0
                            ? `Gói lễ cưới: ${itemCount} hạng mục đi kèm`
                            : 'Gói trang trí lễ cưới tiêu chuẩn'}
                        </span>
                        {v.fixedPackagePromoPrice > 0 && (
                          <span className="font-semibold text-[#a66a3a] whitespace-nowrap">
                            Ưu đãi {fmt(v.fixedPackagePromoPrice)}đ
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* PAGE 4: THỰC ĐƠN TIỆC CƯỚI & ĐỒ UỐNG (GỘP CHUNG 1 TRANG) */}
        <section className="w-screen h-[100dvh] shrink-0 snap-start bg-[#FAF7F0] pt-16 pb-8 px-6 sm:px-10 flex flex-col justify-between overflow-hidden">
          <div className="max-w-2xl mx-auto w-full h-full flex flex-col justify-between py-2 sm:py-6">
            <div className="space-y-2">
              <span className="text-[10px] uppercase tracking-[0.28em] text-[#a66a3a] font-semibold block">
                04 • Ẩm Thực &amp; Đồ Uống
              </span>
              <h2 className="text-2xl sm:text-4xl font-playfair font-bold text-[#1C1917] leading-tight">
                Thực Đơn Tiệc Cưới &amp; Đồ Uống
              </h2>
            </div>

            <div className="space-y-5 sm:space-y-7 my-auto">
              {/* Khối Giá Khởi Điểm Mâm Cưới */}
              <div className="border-y border-[#c59a3f]/35 py-5 sm:py-6 space-y-2">
                <span className="text-[11px] uppercase tracking-[0.22em] text-stone-500 block">
                  Thực đơn tiệc cưới khởi điểm từ
                </span>
                <div className="text-3xl sm:text-4xl font-playfair font-bold text-[#a66a3a]">
                  {fmt(minPerTable)}đ <span className="text-base sm:text-lg font-normal text-stone-600">/ mâm 10 khách</span>
                </div>
                <p className="text-xs sm:text-sm text-stone-700 font-light leading-relaxed pt-1">
                  Tương đương từ <strong className="font-semibold text-[#1C1917]">{fmt(minPerGuest)}đ / khách</strong> — Bộ {setCount} thực đơn mâm cỗ cưới đầy đặn, tuyển chọn tinh hoa ẩm thực truyền thống kết hợp hiện đại (báo giá chưa gồm VAT).
                </p>
              </div>

              {/* Khối Tóm Tắt Quy Định Đồ Uống Tiệc Cưới */}
              <div className="space-y-2.5">
                <h3 className="text-sm sm:text-base font-playfair font-bold text-[#1C1917]">
                  Chính sách Đồ uống Linh hoạt cho Gia đình
                </h3>
                <ul className="space-y-1.5 text-xs sm:text-sm text-stone-700 font-light leading-relaxed">
                  <li>
                    • Không ép mua theo thùng: đồ uống tại nhà hàng chốt theo số lượng thực tế sử dụng sau lễ cưới.
                  </li>
                  <li>
                    • Hỗ trợ gia đình mang bia, nước ngọt hoặc rượu riêng vào sảnh với biểu phí phục vụ đá lạnh, ly cốc &amp; nậm sứ minh bạch.
                  </li>
                </ul>
              </div>
            </div>

            <div className="pt-2">
              <Link
                href="/thuc-don?tab=SET_TIEC"
                className="w-full sm:w-auto min-h-[46px] px-6 py-3 rounded-full border border-[#a66a3a] text-[#a66a3a] hover:bg-[#a66a3a] hover:text-white transition-colors text-xs font-semibold tracking-wider uppercase inline-flex items-center justify-center gap-2"
              >
                <span>Xem chi tiết {setCount} Set Thực đơn Tiệc cưới →</span>
              </Link>
            </div>
          </div>
        </section>

        {/* PAGE 5: DẤU ẤN CÁ NHÂN HÓA LỄ CƯỚI */}
        <section className="w-screen h-[100dvh] shrink-0 snap-start bg-[#FAF7F0] pt-16 pb-8 px-6 sm:px-10 flex flex-col justify-between overflow-hidden">
          <div className="max-w-2xl mx-auto w-full h-full flex flex-col justify-between py-2 sm:py-6">
            <div className="space-y-2">
              <span className="text-[10px] uppercase tracking-[0.28em] text-[#a66a3a] font-semibold block">
                05 • Đặc Quyền Dâu Rể
              </span>
              <h2 className="text-2xl sm:text-4xl font-playfair font-bold text-[#1C1917] leading-tight">
                Dấu Ấn Cá Nhân Hóa Lễ Cưới
              </h2>
              <p className="text-xs sm:text-sm text-stone-600 font-light leading-relaxed">
                Đặc quyền dành riêng cho cô dâu chú rể đặt tiệc cưới tại Golden Palace — tự tay chuẩn bị không gian trình chiếu và thanh âm cho ngày hạnh phúc.
              </p>
            </div>

            <div className="space-y-5 sm:space-y-7 my-auto border-y border-[#c59a3f]/35 py-5 sm:py-7 divide-y divide-[#c59a3f]/25">
              <div className="space-y-1.5">
                <div className="text-[10px] uppercase tracking-[0.22em] text-[#a66a3a] font-semibold">
                  01. Màn Hình LED Sân Khấu Cưới
                </div>
                <h3 className="text-lg sm:text-2xl font-playfair font-bold text-[#1C1917]">
                  Thiết Kế Phông LED Độc Bản
                </h3>
                <p className="text-xs sm:text-sm text-stone-700 font-light leading-relaxed">
                  Tùy chỉnh tên cô dâu chú rể, ngày thành hôn và trình chiếu bộ ảnh cưới sắc nét trên màn hình LED cỡ lớn 30m² P2.5 không viền.
                </p>
              </div>

              <div className="pt-5 space-y-1.5">
                <div className="text-[10px] uppercase tracking-[0.22em] text-[#a66a3a] font-semibold">
                  02. Kịch Bản Âm Nhạc &amp; Thiệp Cưới Số
                </div>
                <h3 className="text-lg sm:text-2xl font-playfair font-bold text-[#1C1917]">
                  Âm Nhạc 4 Giai Đoạn Lễ Cưới
                </h3>
                <p className="text-xs sm:text-sm text-stone-700 font-light leading-relaxed">
                  Chủ động chọn giai điệu cho 4 khoảnh khắc: Đón khách — Lên lễ đường — Trao nhẫn &amp; Rót rượu — Khai tiệc chúc mừng, kèm Thiệp cưới điện tử miễn phí.
                </p>
              </div>
            </div>

            <div className="pt-2">
              <Link
                href="/ca-nhan-hoa"
                className="w-full sm:w-auto min-h-[46px] px-6 py-3 rounded-full border border-[#c59a3a]/70 text-[#a66a3a] hover:bg-[#a66a3a] hover:text-white transition-colors text-xs font-semibold tracking-wider uppercase inline-flex items-center justify-center gap-2"
              >
                <span>Trải nghiệm Cá Nhân Hóa Lễ Cưới →</span>
              </Link>
            </div>
          </div>
        </section>

        {/* PAGE 6: TRANG KẾT */}
        <section className="w-screen h-[100dvh] shrink-0 snap-start bg-[#FAF7F0] pt-16 pb-8 px-6 sm:px-10 flex flex-col justify-center overflow-hidden">
          <div className="max-w-lg mx-auto w-full text-center border border-[#c59a3f]/35 rounded-3xl bg-white/60 px-6 py-9 sm:px-10 sm:py-12 space-y-6 shadow-xs">
            <img
              src="/logo-icon.png"
              alt="Golden Palace"
              className="h-11 w-auto mx-auto opacity-95"
            />

            <div className="space-y-2">
              <span className="text-[10px] uppercase tracking-[0.28em] text-[#a66a3a] font-semibold block">
                Golden Palace Nam Định
              </span>
              <h2 className="text-2xl sm:text-3xl font-playfair font-bold text-[#1C1917] leading-snug">
                Trọn Vẹn Khoảnh Khắc Chung Đôi
              </h2>
              <p className="text-xs sm:text-sm text-stone-600 font-light leading-relaxed pt-1">
                Chúc hai bạn một khởi đầu viên mãn và hành trình trăm năm hạnh phúc.
              </p>
            </div>

            <div className="w-12 h-[1px] bg-[#c59a3f] mx-auto" />

            <div className="space-y-1.5 text-xs sm:text-sm text-stone-700">
              <p className="font-light">98 Đông A, KĐT Hòa Vượng, TP Nam Định</p>
              <p>
                Hotline tư vấn Tiệc cưới:{' '}
                <a
                  href="tel:02286595959"
                  className="font-bold text-[#a66a3a] hover:underline whitespace-nowrap"
                >
                  0228 659 5959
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
      </div>
    </div>
  );
}
