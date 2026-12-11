'use client';
import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useEstimate } from '@/components/guest/EstimateContext';
import { useSiteConfig } from '@/components/guest/SiteConfigContext';

const FALLBACK_MIN_BUDGET_PER_TABLE = 3200000;
const FALLBACK_PRESETS = [3200000, 3800000, 4500000, 6000000];

function safeParseJson(str, fallback = []) {
  try {
    const parsed = typeof str === 'string' ? JSON.parse(str) : str;
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export default function Step4Menu() {
  const { estimateData, updateEstimate } = useEstimate();
  const siteConfig = useSiteConfig();
  const { guestCount, budgetPerTable } = estimateData;

  const [currentBudget, setCurrentBudget] = useState(budgetPerTable || FALLBACK_MIN_BUDGET_PER_TABLE);
  const [activeMenuTab, setActiveMenuTab] = useState('SETS');
  const [setMenuIndex, setSetMenuIndex] = useState(0);

  const [setMenus, setSetMenus] = useState([]);
  const [drinkPrices, setDrinkPrices] = useState([]);
  const [bringDrinkFees, setBringDrinkFees] = useState([]);
  const [loading, setLoading] = useState(true);

  const { minBudgetPerTable, budgetPresets } = useMemo(() => {
    const prices = setMenus
      .map((m) => Number(m.perTablePrice) || 0)
      .filter((p) => p > 0)
      .sort((a, b) => a - b);

    if (prices.length === 0) {
      return {
        minBudgetPerTable: FALLBACK_MIN_BUDGET_PER_TABLE,
        budgetPresets: FALLBACK_PRESETS,
      };
    }

    const minVal = prices[0];
    const uniquePrices = Array.from(new Set(prices));
    let presets;
    if (uniquePrices.length <= 4) {
      presets = uniquePrices;
    } else {
      const idx1 = Math.floor((uniquePrices.length - 1) * 0.35);
      const idx2 = Math.floor((uniquePrices.length - 1) * 0.7);
      presets = Array.from(
        new Set([
          uniquePrices[0],
          uniquePrices[idx1],
          uniquePrices[idx2],
          uniquePrices[uniquePrices.length - 1],
        ])
      );
    }

    return {
      minBudgetPerTable: minVal,
      budgetPresets: presets,
    };
  }, [setMenus]);

  useEffect(() => {
    async function loadFromDb() {
      try {
        const [mRes, bRes] = await Promise.all([
          fetch('/api/guest/menus?category=SET_TIEC', { cache: 'no-store' }),
          fetch('/api/guest/beverages', { cache: 'no-store' })
        ]);
        if (mRes.ok) {
          const rows = await mRes.json();
          const mapped = rows.map((r) => ({
            id: r.id,
            title: r.name,
            perTablePrice: Number(r.estimatedPrice) * 10,
            price: `${new Intl.NumberFormat('vi-VN').format(Number(r.estimatedPrice))} VNĐ / KHÁCH`,
            dishes: safeParseJson(r.dishes, [])
          }));
          setSetMenus(mapped);

          const livePrices = mapped
            .map((m) => Number(m.perTablePrice) || 0)
            .filter((p) => p > 0);
          if (livePrices.length > 0) {
            const liveMin = Math.min(...livePrices);
            setCurrentBudget((prev) => {
              const next = Math.max(prev || liveMin, liveMin);
              if (next !== prev) {
                updateEstimate({ budgetPerTable: next });
              }
              return next;
            });
          }
        }
        if (bRes.ok) {
          const bevs = await bRes.json();
          setDrinkPrices(
            bevs
              .filter((b) => !b.isCorkageFee)
              .map((b, idx) => ({
                stt: idx + 1,
                name: b.name,
                unitPrice: b.priceLabel || 'Liên hệ'
              }))
          );
          setBringDrinkFees(
            bevs
              .filter((b) => b.isCorkageFee)
              .map((b) => ({
                item: b.name,
                fee: b.priceLabel || ''
              }))
          );
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    loadFromDb();
  }, []);

  const tableCount = Math.ceil(guestCount / 10);

  const handleBudgetChange = (val) => {
    let num = Number(val);
    if (isNaN(num)) num = minBudgetPerTable;
    setCurrentBudget(num);
    updateEstimate({ budgetPerTable: Math.max(num, minBudgetPerTable) });
  };

  const handleBudgetBlur = () => {
    if (currentBudget < minBudgetPerTable) {
      setCurrentBudget(minBudgetPerTable);
      updateEstimate({ budgetPerTable: minBudgetPerTable });
    }
  };

  const formatCurrency = (val) =>
    new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);

  const activeSet = setMenus[setMenuIndex];

  return (
    <div className="bg-[#fcf9f2] text-gray-900 font-montserrat min-h-screen pt-6 sm:pt-12 pb-28 sm:pb-40 overflow-x-hidden">
      <div className="bg-white border-b border-gray-200 shadow-xs py-3 px-3.5 sm:px-6 mb-6 sm:mb-8">
        <div className="max-w-7xl mx-auto flex flex-wrap justify-between items-center gap-2">
          <Link href="/du-toan-chi-phi/services" className="flex items-center gap-1 text-[#a66a3a] hover:underline text-xs uppercase font-bold min-h-[36px]">
            <span className="material-symbols-outlined text-sm">arrow_back</span>
            <span>Quay lại chọn dịch vụ</span>
          </Link>
          <span className="text-[11px] sm:text-xs uppercase tracking-wider font-bold text-[#a66a3a]">
            Bước 4 / 5: Ngân Sách Mâm Cỗ & Tham Khảo Thực Đơn
          </span>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-3.5 sm:px-6 space-y-8 sm:space-y-12">
        <div className="text-center mb-8">
          <span className="text-[#a66a3a] uppercase tracking-[0.2em] text-xs font-bold block mb-1">Bước 4 / 5 • Áp dụng riêng cho Tiệc Cưới</span>
          <h2 className="text-3xl sm:text-4xl font-playfair font-bold text-gray-900">
            Ngân Sách Thực Đơn & Bảng Giá Đồ Uống
          </h2>
          <p className="text-gray-600 font-light text-xs sm:text-sm max-w-2xl mx-auto mt-1">
            Điền mức ngân sách mâm mong muốn và tham khảo trực quan trọn bộ {setMenus.length || 18} Set Menu &amp; Bảng giá đồ uống áp dụng riêng cho hạng mục Tiệc Cưới.
          </p>
        </div>

        {/* 1. Ô NHẬP NGÂN SÁCH MÂM MONG MUỐN */}
        <div className="bg-white rounded-3xl border border-[#e3a638]/40 shadow-xl p-6 sm:p-10 space-y-8">
          <div className="border-b border-gray-100 pb-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
            <div>
              <span className="text-xs text-[#a66a3a] uppercase tracking-widest font-bold block mb-0.5">Mức ngân sách mâm</span>
              <h3 className="text-2xl font-playfair font-bold text-gray-900">Điền Ngân Sách Mâm Cỗ Mong Muốn</h3>
            </div>
            <div className="bg-amber-100/80 text-[#a66a3a] px-3.5 py-1.5 rounded-full text-xs font-bold border border-amber-300">
              Quy mô: {tableCount} mâm ({guestCount} khách)
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="p-4 rounded-2xl bg-[#fcf9f2] border border-amber-200 text-xs space-y-2">
                <div className="flex items-center gap-2 font-bold text-[#a66a3a]">
                  <span className="material-symbols-outlined text-base">verified</span>
                  <span>Mức ngân sách niêm yết tối thiểu: {formatCurrency(minBudgetPerTable)} / mâm</span>
                </div>
                <p className="text-gray-500 text-[11px] font-light leading-relaxed">
                  Mức ngân sách tối thiểu cho tiệc tại Golden Palace là {formatCurrency(minBudgetPerTable)} / mâm 10 khách{siteConfig.menuSubNote ? ` (${siteConfig.menuSubNote})` : ''}.
                </p>
                {Array.isArray(siteConfig.menuStandardNotes) && siteConfig.menuStandardNotes.filter(Boolean).length > 0 && (
                  <ul className="space-y-0.5 text-[11px] text-gray-600 font-light pt-1">
                    {siteConfig.menuStandardNotes.filter(Boolean).map((note, idx) => (
                      <li key={idx}>• {note}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <label className="block text-xs uppercase font-bold text-gray-700 mb-2">Chọn mức ngân sách gợi ý:</label>
                <div className="flex flex-wrap gap-2">
                  {budgetPresets.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => handleBudgetChange(amt)}
                      className={`py-2 px-4 rounded-full border text-xs font-bold transition-all cursor-pointer ${
                        currentBudget === amt
                          ? 'bg-gradient-to-r from-[#e3a638] to-[#a66a3a] text-white border-transparent shadow-md'
                          : 'bg-white text-gray-700 border-gray-300 hover:border-amber-400'
                      }`}
                    >
                      {(amt / 1000000).toFixed(1)}M / mâm
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 bg-gradient-to-br from-[#1c1917] to-[#2a2419] p-6 rounded-3xl text-white shadow-xl space-y-4">
              <span className="text-[11px] uppercase tracking-widest text-[#e3a638] font-bold block">Ngân Sách Chọn</span>
              <div className="relative">
                <input
                  type="number"
                  inputMode="numeric"
                  min={minBudgetPerTable}
                  step="100000"
                  value={currentBudget}
                  onChange={(e) => handleBudgetChange(e.target.value)}
                  onBlur={handleBudgetBlur}
                  className="w-full min-h-[48px] bg-white/10 border border-white/20 rounded-2xl py-3 pl-4 pr-28 text-base sm:text-xl font-bold text-white focus:border-[#e3a638] focus:outline-none"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-[#e3a638] pointer-events-none">VNĐ / mâm</span>
              </div>

              {currentBudget < minBudgetPerTable && (
                <p className="text-[11px] text-red-400 font-semibold">
                  Mức ngân sách tối thiểu của nhà hàng là {formatCurrency(minBudgetPerTable)} / mâm
                </p>
              )}

              <div className="pt-2 border-t border-white/10 flex justify-between items-center text-xs">
                <span className="text-gray-300">Tổng tiền mâm cỗ ({tableCount} mâm):</span>
                <span className="text-xl font-playfair font-bold text-[#e3a638]">
                  {formatCurrency(Math.max(currentBudget, minBudgetPerTable) * tableCount)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 2. THAM KHẢO SET MENU & BẢNG GIÁ ĐỒ UỐNG TỪ DB */}
        <div className="bg-white rounded-3xl border border-[#e3a638]/40 shadow-xl p-4 sm:p-10 space-y-6 sm:space-y-8">
          <div className="flex justify-center border-b border-gray-200 pb-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 w-full sm:w-auto p-1.5 bg-gray-100 rounded-2xl gap-1.5">
              <button
                onClick={() => setActiveMenuTab('SETS')}
                className={`min-h-[44px] px-5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeMenuTab === 'SETS'
                    ? 'bg-gradient-to-r from-[#e3a638] to-[#a66a3a] text-white shadow-md'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Tham Khảo {setMenus.length || 18} Set Menu Tiệc Cưới
              </button>
              <button
                onClick={() => setActiveMenuTab('DRINKS')}
                className={`min-h-[44px] px-5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeMenuTab === 'DRINKS'
                    ? 'bg-gradient-to-r from-[#e3a638] to-[#a66a3a] text-white shadow-md'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Bảng Giá Đồ Uống & Phí Mang Vào
              </button>
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center py-12">
              <span className="material-symbols-outlined animate-spin text-3xl text-[#e3a638]">progress_activity</span>
            </div>
          ) : (
            <>
              {activeMenuTab === 'SETS' && activeSet && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between bg-[#fcf9f2] p-4 rounded-2xl border border-amber-200">
                    <button
                      onClick={() => setSetMenuIndex((prev) => Math.max(0, prev - 1))}
                      disabled={setMenuIndex === 0}
                      className="px-4 py-2 bg-white text-[#a66a3a] border border-[#e3a638] font-bold text-xs rounded-xl disabled:opacity-30 cursor-pointer"
                    >
                      ◄ Set Trước
                    </button>
                    <span className="text-xs font-bold text-gray-900 font-playfair uppercase text-center">
                      Đang xem: {activeSet.title} ({setMenuIndex + 1} / {setMenus.length} SETS)
                    </span>
                    <button
                      onClick={() => setSetMenuIndex((prev) => Math.min(setMenus.length - 1, prev + 1))}
                      disabled={setMenuIndex === setMenus.length - 1}
                      className="px-4 py-2 bg-white text-[#a66a3a] border border-[#e3a638] font-bold text-xs rounded-xl disabled:opacity-30 cursor-pointer"
                    >
                      Set Tiếp ►
                    </button>
                  </div>

                  <div className="bg-white rounded-3xl border-2 border-[#e3a638] p-6 shadow-xl max-w-2xl mx-auto space-y-4">
                    <div className="bg-gradient-to-r from-gray-900 to-amber-950 text-white p-4 rounded-2xl flex flex-wrap justify-between items-center gap-2">
                      <h4 className="text-xl font-playfair font-bold text-[#e3a638]">{activeSet.title}</h4>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold bg-amber-500/20 text-amber-300 px-3 py-1 rounded-full border border-amber-400">
                          {activeSet.price}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleBudgetChange(activeSet.perTablePrice)}
                          className="text-[11px] font-bold bg-[#e3a638] text-gray-900 px-3 py-1 rounded-full hover:bg-amber-300 cursor-pointer"
                        >
                          Áp dụng mức giá này
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      {activeSet.dishes.map((d, dIdx) => (
                        <div key={dIdx} className="flex justify-between items-center text-xs py-1.5 border-b border-gray-100">
                          <span className="font-medium text-gray-800">{dIdx + 1}. {d.name}</span>
                          <span className="text-[10px] font-semibold text-[#a66a3a] bg-amber-50 px-2 py-0.5 rounded-full">{d.type}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-gray-100">
                    <h4 className="text-center font-playfair font-bold text-sm text-gray-900 mb-3">
                      Tất Cả {setMenus.length} Set Menu (Bấm để xem nhanh)
                    </h4>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                      {setMenus.map((_, idx) => (
                        <button
                          key={idx}
                          onClick={() => setSetMenuIndex(idx)}
                          className={`p-2 rounded-xl border text-center transition-all cursor-pointer ${
                            setMenuIndex === idx
                              ? 'bg-amber-900 text-amber-300 border-[#e3a638] shadow-md font-bold'
                              : 'bg-white text-gray-800 border-gray-200 hover:border-amber-400'
                          }`}
                        >
                          <span className="block text-[10px] uppercase text-[#a66a3a] font-bold">SET {idx + 1}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeMenuTab === 'DRINKS' && (
                <div className="space-y-8">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-7 bg-[#fcf9f2] p-4 sm:p-6 rounded-2xl border border-gray-200">
                      <h4 className="font-playfair font-bold text-lg text-gray-900 mb-3">Đồ Uống Bán Tại Nhà Hàng</h4>

                      {/* Mobile Stacked Cards */}
                      <div className="sm:hidden space-y-2">
                        {drinkPrices.map((d) => (
                          <div key={d.stt} className="flex items-center justify-between gap-2 bg-white p-3 rounded-xl border border-gray-200/80 text-xs">
                            <span className="font-bold text-gray-900">{d.stt}. {d.name}</span>
                            <span className="font-bold text-[#a66a3a] whitespace-nowrap shrink-0">{d.unitPrice}</span>
                          </div>
                        ))}
                      </div>

                      {/* Desktop Table */}
                      <div className="hidden sm:block overflow-x-auto">
                        <table className="w-full text-xs text-left">
                          <thead className="bg-gray-900 text-amber-200">
                            <tr>
                              <th className="p-2.5">STT</th>
                              <th className="p-2.5">Tên Đồ Uống</th>
                              <th className="p-2.5 text-right">Đơn Giá</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-200">
                            {drinkPrices.map((d) => (
                              <tr key={d.stt}>
                                <td className="p-2.5 text-gray-500">{d.stt}</td>
                                <td className="p-2.5 font-bold text-gray-900">{d.name}</td>
                                <td className="p-2.5 text-right font-bold text-[#a66a3a]">{d.unitPrice}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="lg:col-span-5 bg-gradient-to-br from-amber-950 to-gray-900 text-white p-6 rounded-2xl border border-[#e3a638]/40 space-y-4">
                      <h4 className="font-playfair font-bold text-lg text-[#e3a638]">Phí Mang Đồ Uống Vào</h4>
                      <div className="space-y-2 text-xs">
                        {bringDrinkFees.map((f, fIdx) => (
                          <div key={fIdx} className="flex justify-between items-center border-b border-white/10 pb-2">
                            <span>{f.item}</span>
                            <span className="font-bold text-amber-300">{f.fee}</span>
                          </div>
                        ))}
                      </div>
                      {siteConfig.drinksNote && (
                        <div className="p-3 bg-white/10 rounded-xl text-[11px] text-amber-100 font-light">
                          <em>Ghi chú: {siteConfig.drinksNote}</em>
                        </div>
                      )}
                    </div>
                  </div>

                  {siteConfig.drinksSubNote && (
                    <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-start gap-3">
                      <span className="material-symbols-outlined text-amber-700 text-xl shrink-0 mt-0.5">info</span>
                      <div>
                        <strong className="block text-sm font-bold mb-1 text-amber-900">Lưu ý về Đồ uống:</strong>
                        <p className="font-light leading-relaxed text-amber-950">
                          {siteConfig.drinksSubNote}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        <div className="flex flex-col-reverse sm:flex-row justify-between items-stretch sm:items-center gap-3 bg-white p-4 sm:p-6 rounded-3xl border border-[#e3a638]/40 shadow-xl">
          <Link href="/du-toan-chi-phi/services" className="w-full sm:w-auto">
            <button type="button" className="w-full sm:w-auto min-h-[44px] text-xs font-bold text-gray-600 hover:text-gray-900 flex items-center justify-center sm:justify-start gap-1 cursor-pointer">
              <span className="material-symbols-outlined text-base">arrow_back</span>
              Quay lại chọn dịch vụ
            </button>
          </Link>
          <Link href="/du-toan-chi-phi/estimate" className="w-full sm:w-auto">
            <button
              type="button"
              className="w-full sm:w-auto min-h-[48px] bg-gradient-to-r from-[#e3a638] to-[#a66a3a] text-white font-bold text-xs uppercase tracking-wider py-3.5 px-6 sm:px-10 rounded-full shadow-xl hover:scale-105 transition-transform flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Sang Bước 5: Xem Bảng Báo Giá Chi Tiết</span>
              <span className="material-symbols-outlined text-sm">arrow_forward</span>
            </button>
          </Link>
        </div>
      </main>
    </div>
  );
}
