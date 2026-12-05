'use client';

import { useState, useEffect, useMemo } from 'react';

const fmt = (n) => new Intl.NumberFormat('vi-VN').format(Number(n) || 0);

function getTodayVN() {
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date());
}

function MasterFooter({ pageNum, releaseDate }) {
  const numStr = String(pageNum).padStart(2, '0');
  return (
    <footer className="shrink-0 mt-auto pt-2.5 border-t-2 border-black flex items-center justify-between gap-3 text-[10px]">
      <div className="flex items-center gap-2 shrink-0">
        <span className="inline-flex items-center justify-center w-7 h-7 border-2 border-black bg-[#1c1917] text-[#e3a638] font-bold text-xs tracking-wider">
          {numStr}
        </span>
        <img
          src="/logo-icon.png"
          alt="Golden Palace Logo"
          loading="eager"
          decoding="sync"
          className="h-7 w-auto object-contain shrink-0"
        />
        <span className="font-playfair font-bold uppercase tracking-widest text-[11px] text-[#8a5628]">
          GOLDEN PALACE
        </span>
      </div>

      <div className="text-center leading-tight px-2">
        <div className="font-bold text-black">
          goldenpalacenamdinh.com | 02286 595959
        </div>
        <div className="italic text-[9px] text-gray-700 mt-0.5">
          Chính sách và thực đơn áp dụng riêng cho Tiệc Cưới
        </div>
      </div>

      <div className="text-right font-semibold text-black whitespace-nowrap shrink-0">
        Ngày phát hành: <span className="font-bold">{releaseDate}</span>
      </div>
    </footer>
  );
}

export default function PrintBrochureClient({
  venues = [],
  setMenus = [],
  drinks = [],
  corkageFees = [],
  addOns = [],
  websiteQrSvg = '',
  todayDate = '',
}) {
  const [promoPeriod, setPromoPeriod] = useState('01/09/2026 - 31/12/2026');
  const [releaseDate, setReleaseDate] = useState(() => todayDate || getTodayVN());
  const [copiedBrochureLink, setCopiedBrochureLink] = useState(false);

  // Tự động cập nhật ngày thực tế vi-VN mỗi khi mở trang in
  useEffect(() => {
    setReleaseDate(getTodayVN());
  }, []);

  // Chỉ giữ đúng 3 Hội trường Tiệc Cưới (Tầng 2, Tầng 3, Tầng 4) cho Trang 02, 03, 04
  const weddingHalls = useMemo(() => {
    const order = ['tang-2', 'tang-3', 'tang-4'];
    return order
      .map((slug) => venues.find((v) => v.slug === slug))
      .filter(Boolean);
  }, [venues]);

  // Trang 05: Chia 2 bảng GIẢI TRÍ NÂNG CAO & PHỤ KIỆN NÂNG CAO
  const entertainmentAddOns = useMemo(
    () =>
      addOns.filter((a) =>
        String(a.category || '').toLowerCase().includes('giải trí')
      ),
    [addOns]
  );

  const accessoryAddOns = useMemo(
    () =>
      addOns.filter(
        (a) => !String(a.category || '').toLowerCase().includes('giải trí')
      ),
    [addOns]
  );

  // Trang 06 – 11: 18 Set Menu chia đều 6 trang x 3 cột ngang
  const menuChunks = useMemo(() => {
    const first18 = setMenus.slice(0, 18);
    const chunks = [];
    for (let i = 0; i < first18.length; i += 3) {
      chunks.push(first18.slice(i, i + 3));
    }
    return chunks;
  }, [setMenus]);

  // Trang 12: Nhóm Đồ uống theo Rượu, Bia, Nước lọc & Nước ngọt
  const drinkGroups = useMemo(() => {
    const ruou = drinks.filter((d) =>
      String(d.category || '').toLowerCase().includes('rượu')
    );
    const bia = drinks.filter((d) =>
      String(d.category || '').toLowerCase().includes('bia')
    );
    const nuoc = drinks.filter(
      (d) =>
        !String(d.category || '').toLowerCase().includes('rượu') &&
        !String(d.category || '').toLowerCase().includes('bia')
    );
    return [
      { title: '1. RƯỢU', items: ruou },
      { title: '2. BIA', items: bia },
      { title: '3. NƯỚC LỌC & NƯỚC NGỌT', items: nuoc },
    ];
  }, [drinks]);

  const handleCopyBrochureLink = async () => {
    const url = `${
      typeof window !== 'undefined'
        ? window.location.origin
        : 'https://goldenpalacenamdinh.com'
    }/catalogue-tiec-cuoi`;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        throw new Error('Clipboard API unavailable');
      }
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = url;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.top = '-9999px';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
      } finally {
        document.body.removeChild(textarea);
      }
    }
    setCopiedBrochureLink(true);
    setTimeout(() => setCopiedBrochureLink(false), 3000);
  };

  const coverHallImage =
    weddingHalls[0]?.images?.[0] || '/images/hd-venues/tang-2-hd-15.jpg';

  return (
    <div className="space-y-6 print:space-y-0 font-montserrat">
      {/* macOS Safari / Chrome A4 Portrait Print Rules */}
      <style jsx global>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 10mm;
          }
          #printable-brochure,
          #printable-brochure * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          #printable-brochure .print-a4-page {
            width: 190mm !important;
            height: 277mm !important;
            max-height: 277mm !important;
            margin: 0 !important;
            padding: 0 !important;
            overflow: hidden !important;
            page-break-after: always !important;
            break-after: page !important;
            box-shadow: none !important;
            border: none !important;
          }
          #printable-brochure .print-a4-page:last-child {
            page-break-after: auto !important;
            break-after: auto !important;
          }
        }
      `}</style>

      {/* CONTROL PANEL (HIDDEN WHEN PRINTING) */}
      <div className="print:hidden bg-stone-900 text-white rounded-2xl border border-amber-500/30 p-5 shadow-xl space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-stone-800 pb-4">
          <div>
            <span className="text-[11px] uppercase tracking-widest text-amber-400 font-bold">
              Ấn phẩm Tiệc Cưới nội bộ cho Sale &amp; Phụ huynh • Chuẩn 12 Trang A4
            </span>
            <h2 className="text-xl sm:text-2xl font-playfair font-bold text-amber-300">
              Bản In Thông Tin Tiệc Cưới (Dành cho Phụ huynh)
            </h2>
            <p className="text-xs text-stone-300 mt-0.5">
              Đầy đủ Logo vàng kim, Mã QR Website sắc nét &amp; Ngày phát hành tự động cập nhật ({releaseDate}) ở chân cả 12 trang.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 w-full md:w-auto shrink-0">
            <button
              type="button"
              onClick={handleCopyBrochureLink}
              className={`min-h-[44px] px-5 py-3 font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2 shrink-0 touch-manipulation ${
                copiedBrochureLink
                  ? 'bg-emerald-600 text-white border border-emerald-400'
                  : 'bg-[#0068FF] hover:bg-[#0055d4] text-white border border-sky-400/50'
              }`}
            >
              <span className="material-symbols-outlined text-base">
                {copiedBrochureLink ? 'check_circle' : 'content_copy'}
              </span>
              <span>
                {copiedBrochureLink
                  ? 'Đã copy link Catalogue Tiệc Cưới!'
                  : 'Copy nhanh link Catalogue Tiệc Cưới gửi Zalo'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[44px] px-6 py-3 bg-gradient-to-r from-[#e3a638] to-[#a66a3a] text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg hover:opacity-90 cursor-pointer flex items-center justify-center gap-2 shrink-0 touch-manipulation"
            >
              <span className="material-symbols-outlined text-base">print</span>
              <span>In Bản Cứng / Lưu PDF (12 Trang A4)</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-bold text-stone-200 mb-1">
              Thời gian áp dụng chương trình
            </label>
            <input
              type="text"
              value={promoPeriod}
              onChange={(e) => setPromoPeriod(e.target.value)}
              className="w-full px-3 py-2 border border-stone-700 bg-stone-800 text-white rounded-lg"
            />
          </div>
          <div>
            <label className="block font-bold text-stone-200 mb-1">
              Ngày phát hành (Tự động cập nhật hàng ngày)
            </label>
            <input
              type="text"
              value={releaseDate}
              readOnly
              className="w-full px-3 py-2 border border-stone-700 bg-stone-800/70 text-amber-300 font-bold rounded-lg cursor-not-allowed"
            />
          </div>
        </div>
      </div>

      {/* PRINTABLE 12-PAGE A4 DOCUMENT */}
      <div id="printable-brochure" className="text-black">
        {/* ════════════ TRANG 01: BÌA CHƯƠNG TRÌNH QUÀ TẶNG TIỆC CƯỚI 2026 ════════════ */}
        <section className="print-a4-page w-[210mm] min-h-[297mm] max-w-full p-[10mm] mx-auto bg-white text-black shadow-xl mb-8 flex flex-col justify-between text-[12px]">
          <div className="space-y-4">
            {/* Header Brand */}
            <div className="border-b-2 border-black pb-3 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <img
                  src="/logo-icon.png"
                  alt="Golden Palace Logo"
                  loading="eager"
                  decoding="sync"
                  className="h-14 w-auto object-contain shrink-0"
                />
                <div>
                  <h1 className="text-2xl font-playfair font-bold uppercase tracking-wider text-[#8a5628]">
                    GOLDEN PALACE NAM ĐỊNH
                  </h1>
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-gray-700">
                    Trung tâm Tiệc Cưới Hoàng Gia
                  </p>
                </div>
              </div>
              <div className="text-right text-xs font-bold leading-snug">
                <div className="text-sm">Hotline: 02286 595959</div>
                <div className="text-gray-700">goldenpalacenamdinh.com</div>
              </div>
            </div>

            {/* Title Block */}
            <div className="space-y-2 pt-1">
              <span className="inline-block border-2 border-black bg-[#1c1917] text-[#e3a638] px-3 py-1 text-[10px] font-bold uppercase tracking-widest">
                Ấn phẩm tư vấn chính thức dành cho Gia đình &amp; Dâu Rể
              </span>
              <h2 className="text-3xl font-playfair font-bold uppercase leading-tight text-black">
                CHƯƠNG TRÌNH QUÀ TẶNG TIỆC CƯỚI 2026
              </h2>
              <p className="text-sm font-bold text-gray-800">
                Thời gian áp dụng: <span className="underline">{promoPeriod}</span>
              </p>
            </div>

            {/* Large Wedding Hall Photo */}
            <div className="w-full h-[80mm] border-2 border-black overflow-hidden bg-stone-100">
              <img
                src={coverHallImage}
                alt="Không gian sảnh Tiệc Cưới Golden Palace"
                loading="eager"
                decoding="sync"
                className="w-full h-full object-cover"
              />
            </div>

            {/* Policy & VAT Notice */}
            <div className="border-2 border-black p-3.5 bg-amber-50/40 space-y-1.5">
              <h3 className="font-bold uppercase text-xs tracking-wider border-b border-black pb-1">
                THÔNG TIN CHUNG &amp; LƯU Ý QUAN TRỌNG
              </h3>
              <ul className="list-disc pl-5 space-y-1 text-[11px] leading-relaxed">
                <li>
                  Địa chỉ: <strong>98 Đường Đông A, Phường Nam Định, Tỉnh Ninh Bình</strong>.
                </li>
                <li>
                  Quà tặng ưu đãi áp dụng theo từng hội trường cưới và số lượng khách thực tế. Các ưu đãi không có giá trị quy đổi thành tiền mặt.
                </li>
                <li>
                  Toàn bộ báo giá thực đơn, sảnh tiệc và dịch vụ trong tài liệu <strong>chưa bao gồm thuế VAT</strong> (8% đối với Đồ ăn &amp; Phí hội trường; 10% đối với Đồ uống).
                </li>
                <li>
                  Thực đơn tính chuẩn theo <strong>mâm 10 khách</strong>, thực phẩm có thể điều chỉnh linh hoạt theo thời giá.
                </li>
              </ul>
            </div>

            {/* Bottom Contact + Large Vector QR */}
            <div className="border-2 border-black p-3 flex items-center justify-between gap-4 bg-white">
              <div className="space-y-1 text-[11px]">
                <div className="font-bold uppercase text-xs text-[#8a5628]">
                  TRỰC TIẾP THAM QUAN &amp; ĐẶT TIỆC CƯỚI
                </div>
                <div>• Mở cửa đón khách: 8h00 – 21h00 tất cả các ngày trong tuần</div>
                <div>
                  • Hotline tư vấn Tiệc Cưới: <strong className="text-sm">02286 595959</strong>
                </div>
                <div>• Địa chỉ: 98 Đường Đông A, Phường Nam Định, Tỉnh Ninh Bình</div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0 border-l-2 border-black pl-3">
                <div className="max-w-[44mm] text-[9px] font-bold uppercase leading-tight text-right">
                  QUÉT MÃ HOẶC TRUY CẬP WEBSITE: goldenpalacenamdinh.com ĐỂ XEM THÔNG TIN TIỆC CƯỚI CẬP NHẬT HÀNG NGÀY
                </div>
                <div
                  className="w-[26mm] h-[26mm] border border-black p-0.5 bg-white shrink-0 [&>svg]:w-full [&>svg]:h-full"
                  dangerouslySetInnerHTML={{ __html: websiteQrSvg }}
                />
              </div>
            </div>
          </div>

          <MasterFooter pageNum={1} releaseDate={releaseDate} />
        </section>

        {/* ════════════ TRANG 02, 03, 04: HỘI TRƯỜNG TẦNG 2, TẦNG 3, TẦNG 4 ════════════ */}
        {weddingHalls.map((v, idx) => {
          const pageNum = idx + 2;
          const hallPhotos = (v.images || []).slice(0, 3);
          const items = Array.isArray(v.fixedPackageItems)
            ? v.fixedPackageItems
            : [];
          const discountSub =
            v.fixedPackageDiscountNote ||
            (v.fixedPackageListedTotal > v.fixedPackagePromoPrice
              ? `Ưu đãi áp dụng (giảm ${Math.round(
                  ((v.fixedPackageListedTotal - v.fixedPackagePromoPrice) /
                    v.fixedPackageListedTotal) *
                    100
                )}%)`
              : 'Giá trị ưu đãi áp dụng');

          return (
            <section
              key={v.id}
              className="print-a4-page w-[210mm] min-h-[297mm] max-w-full p-[10mm] mx-auto bg-white text-black shadow-xl mb-8 flex flex-col justify-between text-[11px]"
            >
              <div className="space-y-3">
                {/* Header */}
                <div className="border-b-2 border-black pb-2 flex items-end justify-between gap-4">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-[#8a5628]">
                      KHÔNG GIAN TIỆC CƯỚI • {v.floorTag}
                    </span>
                    <h2 className="text-2xl font-playfair font-bold uppercase text-black leading-tight">
                      {v.name}
                    </h2>
                  </div>
                  <div className="text-right">
                    <div className="px-3 py-1 bg-[#1c1917] text-[#e3a638] font-bold text-xs uppercase">
                      Sức chứa: {v.minGuests} – {v.maxGuests} khách
                    </div>
                  </div>
                </div>

                {/* Row of 3 Real Photos */}
                <div className="grid grid-cols-3 gap-2">
                  {hallPhotos.map((imgUrl, pIdx) => (
                    <div
                      key={pIdx}
                      className="h-[34mm] border border-black overflow-hidden bg-stone-100"
                    >
                      <img
                        src={imgUrl}
                        alt={`${v.name} ảnh ${pIdx + 1}`}
                        loading="eager"
                        decoding="sync"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ))}
                </div>

                {/* Package Title */}
                <div className="flex items-center justify-between bg-gray-100 border border-black px-3 py-1.5">
                  <span className="font-bold uppercase text-xs">
                    {v.fixedPackageName}
                  </span>
                  <span className="text-[10px] font-semibold text-gray-700">
                    Đơn vị tính: VNĐ (Chưa gồm VAT)
                  </span>
                </div>

                {/* Itemized Fixed Package Table */}
                <table className="w-full border-collapse border border-black text-left text-[10.5px]">
                  <thead>
                    <tr className="bg-[#1c1917] text-[#e3a638] uppercase">
                      <th className="border border-black p-1.5 w-9 text-center">STT</th>
                      <th className="border border-black p-1.5">DANH MỤC</th>
                      <th className="border border-black p-1.5 w-14 text-center">ĐV</th>
                      <th className="border border-black p-1.5 w-12 text-center">SL</th>
                      <th className="border border-black p-1.5 w-28 text-right">
                        Đơn giá niêm yết
                      </th>
                      <th className="border border-black p-1.5 w-32 text-right">
                        Thành tiền niêm yết
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((it, itIdx) => (
                      <tr key={itIdx}>
                        <td className="border border-black px-1.5 py-1 text-center font-semibold">
                          {itIdx + 1}
                        </td>
                        <td className="border border-black px-1.5 py-1 font-medium">
                          {it.name}
                        </td>
                        <td className="border border-black px-1.5 py-1 text-center">
                          {it.unit}
                        </td>
                        <td className="border border-black px-1.5 py-1 text-center font-semibold">
                          {it.qty}
                        </td>
                        <td className="border border-black px-1.5 py-1 text-right">
                          {fmt(it.unitPrice)}
                        </td>
                        <td className="border border-black px-1.5 py-1 text-right font-bold">
                          {fmt(it.totalPrice)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* 2 Symmetric Total & Promo Blocks */}
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="border-2 border-black p-3 bg-gray-50 flex flex-col justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gray-700">
                      TỔNG GIÁ TRỊ NIÊM YẾT
                    </span>
                    <div className="text-xl font-bold text-black mt-1 line-through">
                      {fmt(v.fixedPackageListedTotal)} VNĐ
                    </div>
                  </div>

                  <div className="border-2 border-black p-3 bg-[#1c1917] text-white flex flex-col justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#e3a638]">
                      GIÁ TRỊ ƯU ĐÃI ÁP DỤNG
                    </span>
                    <div className="flex items-baseline justify-between gap-2 mt-1">
                      <span className="text-xl font-bold text-[#e3a638]">
                        {fmt(v.fixedPackagePromoPrice)} VNĐ
                      </span>
                      <span className="text-[10px] font-semibold text-amber-200">
                        {discountSub}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <MasterFooter pageNum={pageNum} releaseDate={releaseDate} />
            </section>
          );
        })}

        {/* ════════════ TRANG 05: DỊCH VỤ THEO YÊU CẦU (2 BẢNG + MÃ QR) ════════════ */}
        <section className="print-a4-page w-[210mm] min-h-[297mm] max-w-full p-[10mm] mx-auto bg-white text-black shadow-xl mb-8 flex flex-col justify-between text-[11px]">
          <div className="space-y-3">
            <div className="border-b-2 border-black pb-2 flex items-end justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#8a5628]">
                  PHẦN DỊCH VỤ BỔ SUNG TIỆC CƯỚI
                </span>
                <h2 className="text-2xl font-playfair font-bold uppercase text-black">
                  DỊCH VỤ THEO YÊU CẦU
                </h2>
              </div>
              <span className="text-[10px] font-bold text-gray-700">
                Báo giá chưa bao gồm VAT
              </span>
            </div>

            {/* Table 1: GIẢI TRÍ NÂNG CAO */}
            <div className="space-y-1.5">
              <div className="bg-[#1c1917] text-[#e3a638] px-3 py-1 font-bold uppercase text-xs tracking-wider">
                1. GIẢI TRÍ NÂNG CAO
              </div>
              <table className="w-full border-collapse border border-black text-left text-[10.5px]">
                <thead>
                  <tr className="bg-gray-100 uppercase">
                    <th className="border border-black p-1.5 w-10 text-center">STT</th>
                    <th className="border border-black p-1.5">HẠNG MỤC</th>
                    <th className="border border-black p-1.5 w-48 text-right">
                      ĐƠN GIÁ NIÊM YẾT
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {entertainmentAddOns.map((a, idx) => (
                    <tr key={a.id}>
                      <td className="border border-black px-2 py-1.5 text-center font-semibold">
                        {idx + 1}
                      </td>
                      <td className="border border-black px-2 py-1.5 font-semibold">
                        {a.name}
                      </td>
                      <td className="border border-black px-2 py-1.5 text-right font-bold whitespace-nowrap">
                        {a.priceLabel}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Table 2: PHỤ KIỆN NÂNG CAO */}
            <div className="space-y-1.5">
              <div className="bg-[#1c1917] text-[#e3a638] px-3 py-1 font-bold uppercase text-xs tracking-wider">
                2. PHỤ KIỆN NÂNG CAO
              </div>
              <table className="w-full border-collapse border border-black text-left text-[10.5px]">
                <thead>
                  <tr className="bg-gray-100 uppercase">
                    <th className="border border-black p-1.5 w-10 text-center">STT</th>
                    <th className="border border-black p-1.5">HẠNG MỤC</th>
                    <th className="border border-black p-1.5 w-48 text-right">
                      ĐƠN GIÁ NIÊM YẾT
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {accessoryAddOns.map((a, idx) => (
                    <tr key={a.id}>
                      <td className="border border-black px-2 py-1.5 text-center font-semibold">
                        {idx + 1}
                      </td>
                      <td className="border border-black px-2 py-1.5 font-semibold">
                        {a.name}
                      </td>
                      <td className="border border-black px-2 py-1.5 text-right font-bold whitespace-nowrap">
                        {a.priceLabel}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Bottom Note + Compact QR Box */}
            <div className="border-2 border-black p-2.5 flex items-center justify-between gap-4 bg-gray-50">
              <div className="space-y-1 text-[10.5px] leading-snug">
                <div className="font-bold uppercase text-[#8a5628]">
                  LƯU Ý CHÍNH SÁCH DỊCH VỤ BỔ SUNG:
                </div>
                <div>
                  • <strong>Vòng ánh sáng laser trao nhẫn:</strong> TẶNG MIỄN PHÍ cho tiệc cưới chốt từ <strong>400 khách</strong> trở lên.
                </div>
                <div>
                  • Toàn bộ dịch vụ Photobooth đã bao gồm 01 kỹ thuật viên hỗ trợ, file mềm ảnh gốc, đạo cụ check-in &amp; sổ lưu giữ kỷ niệm.
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 border-l-2 border-black pl-3">
                <div className="text-right leading-tight">
                  <div className="font-bold text-[10px] uppercase">QUÉT MÃ WEBSITE</div>
                  <div className="text-[9px] text-gray-700">goldenpalacenamdinh.com</div>
                </div>
                <div
                  className="w-[21mm] h-[21mm] border border-black p-0.5 bg-white shrink-0 [&>svg]:w-full [&>svg]:h-full"
                  dangerouslySetInnerHTML={{ __html: websiteQrSvg }}
                />
              </div>
            </div>
          </div>

          <MasterFooter pageNum={5} releaseDate={releaseDate} />
        </section>

        {/* ════════════ TRANG 06 – 11: THỰC ĐƠN TIỆC CƯỚI (6 TRANG x 3 SET) ════════════ */}
        {menuChunks.map((chunk, chunkIdx) => {
          const pageNum = chunkIdx + 6;
          return (
            <section
              key={chunkIdx}
              className="print-a4-page w-[210mm] min-h-[297mm] max-w-full p-[10mm] mx-auto bg-white text-black shadow-xl mb-8 flex flex-col justify-between text-[11px]"
            >
              <div className="space-y-3 flex-1 flex flex-col">
                <div className="border-b-2 border-black pb-2 flex items-end justify-between">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-[#8a5628]">
                      ẨM THỰC TIỆC CƯỚI CHÍNH THỨC • MÂM 10 KHÁCH
                    </span>
                    <h2 className="text-2xl font-playfair font-bold uppercase text-black">
                      THỰC ĐƠN TIỆC CƯỚI
                    </h2>
                  </div>
                  <div className="text-right">
                    <span className="px-2.5 py-0.5 bg-[#1c1917] text-[#e3a638] font-bold text-xs uppercase">
                      Set {chunk[0]?.index} – {chunk[chunk.length - 1]?.index}
                    </span>
                    <div className="text-[9.5px] text-gray-700 mt-0.5">
                      Thực phẩm có thể điều chỉnh theo thời giá • Chưa gồm VAT
                    </div>
                  </div>
                </div>

                {/* 3 Equal Horizontal Columns */}
                <div className="grid grid-cols-3 gap-2.5 flex-1">
                  {chunk.map((menu) => (
                    <div
                      key={menu.id}
                      className="border-2 border-black flex flex-col bg-white"
                    >
                      <div className="bg-[#1c1917] text-white p-2.5 text-center border-b-2 border-black">
                        <div className="text-xs font-bold uppercase tracking-wider text-[#e3a638]">
                          {menu.name}
                        </div>
                        <div className="text-base font-bold mt-0.5 text-white">
                          {fmt(menu.pricePerGuest)}đ / khách
                        </div>
                        <div className="text-[10px] text-amber-200 font-semibold">
                          ({fmt(menu.pricePerTable)}đ / mâm 10 khách)
                        </div>
                      </div>

                      <div className="p-2.5 flex-1 divide-y divide-gray-200">
                        {menu.dishes.map((d, dIdx) => {
                          const num = String(dIdx + 1).padStart(2, '0');
                          const dishName = typeof d === 'string' ? d : d.name;
                          return (
                            <div
                              key={dIdx}
                              className="py-1.5 flex items-start gap-2 text-[10.5px] leading-snug"
                            >
                              <span className="w-[16px] h-[16px] border border-black text-[9px] font-bold inline-flex items-center justify-center shrink-0 mt-0.5 bg-gray-50">
                                {num}
                              </span>
                              <span className="font-medium text-black">
                                {dishName}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <MasterFooter pageNum={pageNum} releaseDate={releaseDate} />
            </section>
          );
        })}

        {/* ════════════ TRANG 12: ĐỒ UỐNG & PHÍ MANG VÀO ════════════ */}
        <section className="print-a4-page w-[210mm] min-h-[297mm] max-w-full p-[10mm] mx-auto bg-white text-black shadow-xl mb-8 flex flex-col justify-between text-[11px]">
          <div className="space-y-4">
            <div className="border-b-2 border-black pb-2 flex items-end justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#8a5628]">
                  CHÍNH SÁCH ĐỒ UỐNG TIỆC CƯỚI
                </span>
                <h2 className="text-2xl font-playfair font-bold uppercase text-black">
                  BẢNG GIÁ ĐỒ UỐNG &amp; PHÍ MANG VÀO
                </h2>
              </div>
              <span className="text-[10px] font-bold text-gray-700">
                Chốt theo số lượng thực tế sử dụng sau tiệc
              </span>
            </div>

            {/* Block 1: BẢNG GIÁ ĐỒ UỐNG (Rượu, Bia, Nước lọc & Nước ngọt) */}
            <div className="space-y-2.5">
              <div className="bg-[#1c1917] text-[#e3a638] px-3 py-1 font-bold uppercase text-xs tracking-wider">
                PHẦN I. BẢNG GIÁ ĐỒ UỐNG BÁN TẠI NHÀ HÀNG
              </div>
              <div className="grid grid-cols-1 gap-2.5">
                {drinkGroups.map((grp) => (
                  <div key={grp.title}>
                    <h3 className="font-bold text-xs uppercase bg-gray-100 border border-b-0 border-black px-2.5 py-1">
                      {grp.title}
                    </h3>
                    <table className="w-full border-collapse border border-black text-left text-[10.5px]">
                      <tbody>
                        {grp.items.map((d, i) => (
                          <tr key={d.id}>
                            <td className="border border-black px-2 py-1 w-9 text-center font-semibold">
                              {i + 1}
                            </td>
                            <td className="border border-black px-2 py-1 font-medium">
                              {d.name}
                            </td>
                            <td className="border border-black px-2 py-1 w-36 text-right font-bold whitespace-nowrap">
                              {d.priceLabel}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>
            </div>

            {/* Block 2: QUY ĐỊNH VÀ PHÍ MANG ĐỒ UỐNG TỪ NGOÀI VÀO */}
            <div className="space-y-2">
              <div className="bg-[#1c1917] text-[#e3a638] px-3 py-1 font-bold uppercase text-xs tracking-wider">
                PHẦN II. QUY ĐỊNH VÀ PHÍ MANG ĐỒ UỐNG TỪ NGOÀI VÀO
              </div>
              <table className="w-full border-collapse border border-black text-left text-[10.5px]">
                <thead>
                  <tr className="bg-gray-100 uppercase">
                    <th className="border border-black p-1.5 w-9 text-center">STT</th>
                    <th className="border border-black p-1.5">LOẠI ĐỒ UỐNG MANG VÀO</th>
                    <th className="border border-black p-1.5 w-40 text-right">
                      MỨC PHÍ DỊCH VỤ
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {corkageFees.map((f, idx) => (
                    <tr key={f.id}>
                      <td className="border border-black px-2 py-1 text-center font-semibold">
                        {idx + 1}
                      </td>
                      <td className="border border-black px-2 py-1 font-medium">
                        {f.name}
                      </td>
                      <td className="border border-black px-2 py-1 text-right font-bold whitespace-nowrap">
                        {f.priceLabel}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="border-2 border-black p-2.5 bg-amber-50/40 text-[10.5px] leading-relaxed">
                <strong>Lưu ý quan trọng:</strong> Nhà hàng không bán đồ uống theo thùng cố định — tiền đồ uống tính theo thực tế sử dụng sau tiệc. Phí mang vào đã bao gồm đá lạnh, ly, cốc, nậm sứ đựng rượu mạnh và nhân viên phục vụ tận bàn. (Giá chưa gồm 10% VAT đồ uống, 8% VAT nước lọc).
              </div>
            </div>
          </div>

          <MasterFooter pageNum={12} releaseDate={releaseDate} />
        </section>
      </div>
    </div>
  );
}
