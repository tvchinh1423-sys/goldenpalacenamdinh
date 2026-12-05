'use client';

import { useState, useMemo } from 'react';

const fmt = (n) => new Intl.NumberFormat('vi-VN').format(Number(n) || 0);

export default function PrintBrochureClient({
  venues = [],
  setMenus = [],
  drinks = [],
  corkageFees = [],
  addOns = [],
}) {
  const [paperSize, setPaperSize] = useState('A4'); // A4 | A5
  const [promoPeriod, setPromoPeriod] = useState('01/09/2026 - 31/12/2026');
  const [releaseDate, setReleaseDate] = useState('05/12/2026');
  const [copiedBrochureLink, setCopiedBrochureLink] = useState(false);

  const [sections, setSections] = useState({
    cover: true,
    matrix: true,
    venuePackages: true,
    addons: true,
    menus: true,
    beverages: true,
  });

  const menuChunks = useMemo(() => {
    const chunks = [];
    for (let i = 0; i < setMenus.length; i += 3) {
      chunks.push(setMenus.slice(i, i + 3));
    }
    return chunks;
  }, [setMenus]);

  const toggleSection = (key) =>
    setSections((prev) => ({ ...prev, [key]: !prev[key] }));

  const handleCopyBrochureLink = async () => {
    const url = `${typeof window !== 'undefined' ? window.location.origin : 'https://goldenpalacenamdinh.com'}/catalogue-tiec-cuoi`;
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

  return (
    <div className="space-y-6 print:space-y-0 font-montserrat">
      {/* Dynamic @page size */}
      <style jsx global>{`
        @media print {
          @page {
            size: ${paperSize} portrait;
            margin: ${paperSize === 'A5' ? '8mm' : '12mm'};
          }
        }
      `}</style>

      {/* CONTROL PANEL (HIDDEN WHEN PRINTING) */}
      <div className="print:hidden bg-stone-900 text-white rounded-2xl border border-amber-500/30 p-5 shadow-xl space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-stone-800 pb-4">
          <div>
            <span className="text-[11px] uppercase tracking-widest text-amber-400 font-bold">
              Ấn phẩm Tiệc Cưới nội bộ cho Sale &amp; Phụ huynh
            </span>
            <h2 className="text-xl sm:text-2xl font-playfair font-bold text-amber-300">
              Bản In Thông Tin Tiệc Cưới (Dành cho Phụ huynh)
            </h2>
            <p className="text-xs text-stone-300 mt-0.5">
              Dữ liệu lấy trực tiếp từ Database — Chữ to, tương phản cao, tối giản ảnh nền để phụ huynh dễ đọc.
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
                {copiedBrochureLink ? 'Đã copy link Catalogue Tiệc Cưới!' : 'Copy nhanh link Catalogue Tiệc Cưới gửi Zalo'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[44px] px-6 py-3 bg-gradient-to-r from-[#e3a638] to-[#a66a3a] text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg hover:opacity-90 cursor-pointer flex items-center justify-center gap-2 shrink-0 touch-manipulation"
            >
              <span className="material-symbols-outlined text-base">print</span>
              <span>In Bản Cứng / Lưu PDF ({paperSize})</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-stone-900">
          <div>
            <label className="block font-bold text-stone-200 mb-1">Khổ giấy in</label>
            <div className="flex gap-2">
              {['A4', 'A5'].map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setPaperSize(sz)}
                  className={`flex-1 py-2 rounded-lg font-bold border cursor-pointer ${
                    paperSize === sz
                      ? 'bg-amber-500 text-stone-950 border-amber-400'
                      : 'bg-stone-800 text-stone-200 border-stone-700'
                  }`}
                >
                  Khổ {sz}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-bold text-stone-200 mb-1">Thời gian áp dụng</label>
            <input
              type="text"
              value={promoPeriod}
              onChange={(e) => setPromoPeriod(e.target.value)}
              className="w-full px-3 py-2 border border-stone-700 bg-stone-800 text-white rounded-lg"
            />
          </div>

          <div>
            <label className="block font-bold text-stone-200 mb-1">Ngày phát hành</label>
            <input
              type="text"
              value={releaseDate}
              onChange={(e) => setReleaseDate(e.target.value)}
              className="w-full px-3 py-2 border border-stone-700 bg-stone-800 text-white rounded-lg"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-2 border-t border-stone-800 text-xs">
          {[
            { key: 'cover', label: 'Trang Bìa & Điều khoản' },
            { key: 'matrix', label: 'Bảng So Sánh 5 Sảnh' },
            { key: 'venuePackages', label: 'Chi Tiết Gói Từng Tầng' },
            { key: 'addons', label: 'Dịch Vụ Nâng Cao' },
            { key: 'menus', label: '18 Set Menu Tiệc Cưới' },
            { key: 'beverages', label: 'Đồ Uống & Phí Mang Vào' },
          ].map((item) => (
            <label key={item.key} className="inline-flex items-center gap-1.5 cursor-pointer bg-stone-800 px-3 py-1.5 rounded-lg border border-stone-700">
              <input
                type="checkbox"
                checked={sections[item.key]}
                onChange={() => toggleSection(item.key)}
                className="accent-amber-400"
              />
              <span className="font-medium text-stone-100">{item.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* PRINTABLE DOCUMENT AREA */}
      <div
        id="printable-brochure"
        className={`bg-white text-black mx-auto shadow-lg print:shadow-none ${
          paperSize === 'A5' ? 'max-w-[148mm] text-[10px]' : 'max-w-[210mm] text-[13px]'
        }`}
      >
        {/* PAGE 1: COVER & TERMS */}
        {sections.cover && (
          <section className="p-8 print:p-2 border-b-2 border-gray-200 print:border-0 break-after-page flex flex-col justify-between min-h-[240mm] print:min-h-[94vh]">
            <div className="border-b-2 border-black pb-4 flex justify-between items-center">
              <div>
                <h1 className="text-2xl sm:text-3xl font-playfair font-bold uppercase tracking-wide">
                  GOLDEN PALACE NAM ĐỊNH
                </h1>
                <p className="text-xs font-semibold uppercase tracking-widest text-gray-700 mt-1">
                  Trung tâm Tiệc Cưới Hoàng Gia • 98 Đông A, Nam Định
                </p>
              </div>
              <div className="text-right text-xs font-bold">
                <div>Hotline: 0228 659 5959</div>
                <div>goldenpalacenamdinh.com</div>
              </div>
            </div>

            <div className="my-auto py-10 space-y-6">
              <div className="inline-block border-2 border-black px-4 py-1.5 font-bold uppercase text-xs tracking-widest">
                Tài liệu tư vấn chính thức dành cho Gia đình
              </div>
              <h2 className="text-4xl sm:text-5xl font-playfair font-bold leading-tight uppercase">
                CHƯƠNG TRÌNH QUÀ TẶNG & BẢNG GIÁ TIỆC CƯỚI 2026
              </h2>
              <p className="text-base font-semibold text-gray-800">
                Thời gian áp dụng: <span className="underline">{promoPeriod}</span>
              </p>

              <div className="border-2 border-black p-5 space-y-2.5 bg-gray-50">
                <h3 className="font-bold uppercase text-sm">Thông tin & Lưu ý quan trọng:</h3>
                <ul className="list-disc pl-5 space-y-1.5 text-sm leading-relaxed">
                  <li>Địa chỉ: <strong>98 Đường Đông A, KĐT Hòa Vượng, TP Nam Định</strong>.</li>
                  <li>Quà tặng ưu đãi áp dụng theo từng hội trường và số lượng khách thực tế.</li>
                  <li>Các ưu đãi không có giá trị quy đổi thành tiền mặt.</li>
                  <li>Toàn bộ báo giá thực đơn, sảnh tiệc và dịch vụ <strong>chưa bao gồm thuế VAT</strong> (8% đồ ăn & phí hội trường; 10% đồ uống).</li>
                  <li>Thực đơn tính chuẩn theo <strong>mâm 10 khách</strong>, có thể điều chỉnh linh hoạt theo thời giá.</li>
                </ul>
              </div>
            </div>

            <div>
              <div className="border-t-2 border-black pt-3 flex justify-between items-center text-xs font-semibold">
                <span>goldenpalacenamdinh.com | 02286 595959</span>
                <span>Ngày phát hành: {releaseDate}</span>
              </div>
              <p className="mt-2 pt-2 border-t border-gray-300 text-[10px] italic text-gray-600 text-center">
                Chính sách và thực đơn trong tài liệu này áp dụng riêng cho Tiệc Cưới.
              </p>
            </div>
          </section>
        )}

        {/* MATRIX OVERVIEW */}
        {sections.matrix && (
          <section className="p-8 print:p-2 break-after-page">
            <div className="border-b-2 border-black pb-3 mb-5 flex justify-between items-end">
              <div>
                <h2 className="text-2xl font-playfair font-bold uppercase">BẢNG TIÊU CHUẨN CHỌN PHÒNG TIỆC</h2>
                <p className="text-xs text-gray-700 mt-0.5">Đối chiếu nhanh sức chứa, vị trí và trang thiết bị các tầng</p>
              </div>
              <span className="text-xs font-bold">0228 659 5959</span>
            </div>

            <table className="w-full border-collapse border border-black text-left">
              <thead>
                <tr className="bg-gray-900 text-white print:bg-gray-200 print:text-black">
                  <th className="border border-black p-2.5">Hội trường / Phòng</th>
                  <th className="border border-black p-2.5">Sức chứa</th>
                  <th className="border border-black p-2.5">Vị trí</th>
                  <th className="border border-black p-2.5">Âm thanh / Ánh sáng / LED</th>
                  <th className="border border-black p-2.5">Quy định Trang trí</th>
                </tr>
              </thead>
              <tbody>
                {venues.map((v) => (
                  <tr key={v.id} className="break-inside-avoid">
                    <td className="border border-black p-2.5 font-bold">{v.name}</td>
                    <td className="border border-black p-2.5 font-bold whitespace-nowrap">
                      {v.minGuests} – {v.maxGuests} khách
                    </td>
                    <td className="border border-black p-2.5">{v.floorTag}</td>
                    <td className="border border-black p-2.5">{v.servicesSummary || v.ledHighlight}</td>
                    <td className="border border-black p-2.5">{v.decorPolicy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-4 pt-2 border-t border-gray-300 text-[10px] italic text-gray-600 text-center">
              Chính sách và thực đơn trong tài liệu này áp dụng riêng cho Tiệc Cưới.
            </p>
          </section>
        )}

        {/* VENUE FIXED PACKAGES */}
        {sections.venuePackages &&
          venues.map((v) => (
            <section key={v.id} className="p-8 print:p-2 break-after-page break-inside-avoid">
              <div className="border-b-2 border-black pb-3 mb-4 flex justify-between items-end">
                <div>
                  <h2 className="text-2xl font-playfair font-bold uppercase">{v.name}</h2>
                  <p className="text-sm font-bold text-gray-800 mt-0.5">
                    Sức chứa: Từ {v.minGuests} đến {v.maxGuests} khách ({v.floorTag})
                  </p>
                </div>
                <div className="text-right text-xs font-bold">
                  <div>{v.fixedPackageName}</div>
                </div>
              </div>

              <table className="w-full border-collapse border border-black text-left">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="border border-black p-2 w-10 text-center">STT</th>
                    <th className="border border-black p-2">Danh mục hạng mục đi kèm</th>
                    <th className="border border-black p-2 text-center w-16">ĐV</th>
                    <th className="border border-black p-2 text-center w-14">SL</th>
                    <th className="border border-black p-2 text-right w-28">Đơn giá niêm yết</th>
                    <th className="border border-black p-2 text-right w-28">Thành tiền</th>
                  </tr>
                </thead>
                <tbody>
                  {(v.fixedPackageItems || []).map((it, idx) => (
                    <tr key={idx}>
                      <td className="border border-black p-1.5 text-center">{idx + 1}</td>
                      <td className="border border-black p-1.5 font-medium">{it.name}</td>
                      <td className="border border-black p-1.5 text-center">{it.unit}</td>
                      <td className="border border-black p-1.5 text-center">{it.qty}</td>
                      <td className="border border-black p-1.5 text-right">{fmt(it.unitPrice)}</td>
                      <td className="border border-black p-1.5 text-right font-semibold">{fmt(it.totalPrice)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-gray-50 font-bold">
                    <td colSpan={5} className="border border-black p-2.5 text-right uppercase">
                      Tổng giá trị niêm yết
                    </td>
                    <td className="border border-black p-2.5 text-right text-base">
                      {fmt(v.fixedPackageListedTotal)}đ
                    </td>
                  </tr>
                  <tr className="bg-gray-200 font-bold">
                    <td colSpan={5} className="border border-black p-2.5 text-right uppercase">
                      Giá trị ưu đãi áp dụng {v.fixedPackageDiscountNote ? `(${v.fixedPackageDiscountNote})` : ''}
                    </td>
                    <td className="border border-black p-2.5 text-right text-lg">
                      {fmt(v.fixedPackagePromoPrice)}đ
                    </td>
                  </tr>
                </tfoot>
              </table>

              <div className="mt-4 flex justify-between text-[11px] text-gray-700 font-medium">
                <span>goldenpalacenamdinh.com | 02286 595959</span>
                <span>Ngày phát hành: {releaseDate}</span>
              </div>
              <p className="mt-2 pt-2 border-t border-gray-300 text-[10px] italic text-gray-600 text-center">
                Chính sách và thực đơn trong tài liệu này áp dụng riêng cho Tiệc Cưới.
              </p>
            </section>
          ))}

        {/* ADD-ONS */}
        {sections.addons && (
          <section className="p-8 print:p-2 break-after-page break-inside-avoid">
            <div className="border-b-2 border-black pb-3 mb-4 flex justify-between items-end">
              <div>
                <h2 className="text-2xl font-playfair font-bold uppercase">DỊCH VỤ THEO YÊU CẦU & NÂNG CAO</h2>
                <p className="text-xs text-gray-700 mt-0.5">MC, Ca sĩ, Ban nhạc, Nghi thức sân khấu & Photobooth</p>
              </div>
              <span className="text-xs font-bold">0228 659 5959</span>
            </div>

            <table className="w-full border-collapse border border-black text-left">
              <thead>
                <tr className="bg-gray-100">
                  <th className="border border-black p-2 w-12 text-center">STT</th>
                  <th className="border border-black p-2">Nhóm</th>
                  <th className="border border-black p-2">Tên dịch vụ bổ sung</th>
                  <th className="border border-black p-2 text-right">Đơn giá niêm yết</th>
                  <th className="border border-black p-2">Ghi chú</th>
                </tr>
              </thead>
              <tbody>
                {addOns.map((a, idx) => (
                  <tr key={a.id}>
                    <td className="border border-black p-2 text-center">{idx + 1}</td>
                    <td className="border border-black p-2 text-xs">{a.category}</td>
                    <td className="border border-black p-2 font-bold">{a.name}</td>
                    <td className="border border-black p-2 text-right font-bold whitespace-nowrap">{a.priceLabel}</td>
                    <td className="border border-black p-2 text-xs">{a.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-4 pt-2 border-t border-gray-300 text-[10px] italic text-gray-600 text-center">
              Chính sách và thực đơn trong tài liệu này áp dụng riêng cho Tiệc Cưới.
            </p>
          </section>
        )}

        {/* 18 SET MENUS (3 SETS PER PRINT PAGE) */}
        {sections.menus &&
          menuChunks.map((chunk, chunkIdx) => (
            <section key={chunkIdx} className="p-8 print:p-2 break-after-page">
              <div className="border-b-2 border-black pb-2 mb-4 flex justify-between items-end">
                <div>
                  <h2 className="text-xl font-playfair font-bold uppercase">
                    THỰC ĐƠN TIỆC CƯỚI (MÂM 10 KHÁCH)
                  </h2>
                  <p className="text-xs text-gray-700">Thực phẩm có thể thay đổi theo thời giá • Chưa bao gồm VAT</p>
                </div>
                <span className="text-xs font-bold">
                  Set {chunk[0]?.index} – {chunk[chunk.length - 1]?.index}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {chunk.map((menu) => (
                  <div key={menu.id} className="border-2 border-black p-3 break-inside-avoid flex flex-col justify-between">
                    <div>
                      <div className="border-b-2 border-black pb-2 mb-2 text-center">
                        <div className="font-bold text-xs uppercase">{menu.name}</div>
                        <div className="font-bold text-base mt-0.5">{fmt(menu.pricePerGuest)}đ / khách</div>
                        <div className="text-[11px] font-semibold">({fmt(menu.pricePerTable)}đ / mâm 10)</div>
                      </div>
                      <ol className="space-y-1 text-xs">
                        {menu.dishes.map((d, dIdx) => (
                          <li key={dIdx} className="border-b border-gray-200 pb-0.5 last:border-0">
                            <strong>{String(dIdx + 1).padStart(2, '0')}.</strong>{' '}
                            {typeof d === 'string' ? d : d.name}
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-4 pt-2 border-t border-gray-300 text-[10px] italic text-gray-600 text-center">
                Chính sách và thực đơn trong tài liệu này áp dụng riêng cho Tiệc Cưới.
              </p>
            </section>
          ))}

        {/* BEVERAGES & CORKAGE */}
        {sections.beverages && (
          <section className="p-8 print:p-2 break-inside-avoid">
            <div className="border-b-2 border-black pb-3 mb-5 flex justify-between items-end">
              <div>
                <h2 className="text-2xl font-playfair font-bold uppercase">
                  BẢNG GIÁ ĐỒ UỐNG & PHÍ MANG VÀO
                </h2>
                <p className="text-xs text-gray-700 mt-0.5">Đồ uống chốt theo số lượng thực tế sử dụng sau tiệc</p>
              </div>
              <span className="text-xs font-bold">0228 659 5959</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-bold uppercase text-sm mb-2">1. Đồ uống bán tại nhà hàng</h3>
                <table className="w-full border-collapse border border-black text-left">
                  <thead>
                    <tr className="bg-gray-100">
                      <th className="border border-black p-2">Tên đồ uống</th>
                      <th className="border border-black p-2 text-right">Đơn giá</th>
                    </tr>
                  </thead>
                  <tbody>
                    {drinks.map((d) => (
                      <tr key={d.id}>
                        <td className="border border-black p-2 font-medium">{d.name}</td>
                        <td className="border border-black p-2 text-right font-bold">{d.priceLabel}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div>
                <h3 className="font-bold uppercase text-sm mb-2">2. Quy định & Phí mang đồ uống từ ngoài vào</h3>
                <table className="w-full border-collapse border border-black text-left mb-4">
                  <thead>
                    <tr className="bg-gray-100">
                      <th className="border border-black p-2">Loại đồ uống</th>
                      <th className="border border-black p-2 text-right">Mức phí dịch vụ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {corkageFees.map((f) => (
                      <tr key={f.id}>
                        <td className="border border-black p-2 font-medium">{f.name}</td>
                        <td className="border border-black p-2 text-right font-bold">{f.priceLabel}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="border border-black p-3 bg-gray-50 text-xs leading-relaxed">
                  <strong>Ghi chú:</strong> Mức phí đã bao gồm đá lạnh, ly, cốc, nậm sứ đựng rượu mạnh và nhân viên phục vụ tận bàn.
                </div>
              </div>
            </div>
            <p className="mt-4 pt-2 border-t border-gray-300 text-[10px] italic text-gray-600 text-center">
              Chính sách và thực đơn trong tài liệu này áp dụng riêng cho Tiệc Cưới.
            </p>
          </section>
        )}
      </div>
    </div>
  );
}
