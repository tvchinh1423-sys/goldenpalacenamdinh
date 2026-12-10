'use client';
import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import BookingConsultationModal from '@/components/layout/BookingConsultationModal';
import { useSiteConfig } from '@/components/guest/SiteConfigContext';

function safeParseJson(str, fallback = []) {
  try {
    const parsed = typeof str === 'string' ? JSON.parse(str) : str;
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

const ALACARTE_ICONS = ['soup_kitchen', 'flatware', 'icecream'];

function MenuContent() {
  const siteConfig = useSiteConfig();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get('tab');
  const fromCatalogue = searchParams.get('from') === 'catalogue';

  const [activeTab, setActiveTab] = useState('SET_TIEC');
  const [selectedDishes, setSelectedDishes] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showDraftModal, setShowDraftModal] = useState(false);

  const [loading, setLoading] = useState(true);
  const [setMenus, setSetMenus] = useState([]);
  const [specialtyMenus, setSpecialtyMenus] = useState([]);
  const [kidsMenus, setKidsMenus] = useState([]);
  const [alacarteSections, setAlacarteSections] = useState([]);
  const [drinksList, setDrinksList] = useState([]);
  const [bringFees, setBringFees] = useState([]);

  const [setMenuIndex, setSetMenuIndex] = useState(0);
  const [activeAlacarteSec, setActiveAlacarteSec] = useState('ALL');
  const [touchStart, setTouchStart] = useState(null);
  const [isFlipping, setIsFlipping] = useState(false);

  useEffect(() => {
    async function loadMenuData() {
      try {
        const [mRes, bRes] = await Promise.all([
          fetch('/api/guest/menus', { cache: 'no-store' }),
          fetch('/api/guest/beverages', { cache: 'no-store' })
        ]);

        if (mRes.ok) {
          const allMenus = await mRes.json();
          setSetMenus(
            allMenus
              .filter((m) => m.category === 'SET_TIEC')
              .map((m) => ({
                id: m.id,
                title: m.name,
                price:
                  m.priceLabel ||
                  `${new Intl.NumberFormat('vi-VN').format(Number(m.estimatedPrice))} VNĐ / 1 KHÁCH`,
                dishes: safeParseJson(m.dishes, [])
              }))
          );
          setSpecialtyMenus(
            allMenus
              .filter((m) => m.category === 'CHUYEN_MON')
              .map((m) => ({
                id: m.id,
                title: m.name,
                subtitle: m.subtitle || '',
                items: safeParseJson(m.dishes, [])
              }))
          );
          setKidsMenus(
            allMenus
              .filter((m) => m.category === 'TRE_EM')
              .map((m) => ({
                id: m.id,
                code: m.name,
                note: m.subtitle || '',
                price:
                  m.priceLabel ||
                  `${new Intl.NumberFormat('vi-VN').format(Number(m.estimatedPrice))} VNĐ / suất`,
                items: safeParseJson(m.dishes, [])
              }))
          );
          setAlacarteSections(
            allMenus
              .filter((m) => m.category === 'ALACARTE')
              .map((m, idx) => ({
                id: m.id || `sec-${idx + 1}`,
                sectionTitle: m.name,
                sectionDesc: m.subtitle || '',
                icon: ALACARTE_ICONS[idx % ALACARTE_ICONS.length],
                groups: safeParseJson(m.dishes, [])
              }))
          );
        }

        if (bRes.ok) {
          const allBev = await bRes.json();
          setDrinksList(
            allBev
              .filter((b) => !b.isCorkageFee)
              .map((b, i) => ({
                stt: i + 1,
                name: b.name,
                unitPrice: b.priceLabel || (Number(b.price) > 0 ? `${new Intl.NumberFormat('vi-VN').format(Number(b.price))}/${b.unit || 'chai'}` : 'Liên hệ')
              }))
          );
          setBringFees(
            allBev
              .filter((b) => b.isCorkageFee)
              .map((b) => ({
                item: b.name,
                fee: b.priceLabel || `${new Intl.NumberFormat('vi-VN').format(Number(b.price))}/${b.unit || 'người'}`
              }))
          );
        }
      } catch (err) {
        console.error('Error loading menu data from DB:', err);
      } finally {
        setLoading(false);
      }
    }
    loadMenuData();
  }, []);

  const MENU_CATEGORIES = [
    { id: 'SET_TIEC', label: 'Set Menu Tiệc', icon: 'restaurant_menu', count: `${setMenus.length || 18} Set cỗ chính thức` },
    { id: 'CHUYEN_MON', label: 'Menu Chuyên Món Đặc Sắc', icon: 'workspace_premium', count: `${specialtyMenus.length || 6} Bộ đặc sản` },
    { id: 'TRE_EM', label: 'Menu Trẻ Em & Học Sinh', icon: 'child_care', count: `${kidsMenus.length || 7} Combo ưu đãi 10%` },
    { id: 'ALACARTE', label: 'Menu Chọn Món A la carte', icon: 'menu_book', count: 'Tích chọn tạo bản nháp' },
    { id: 'DO_UONG', label: 'Menu Đồ Uống & Phí Mang Vào', icon: 'wine_bar', count: 'Bảng giá chính thức' },
  ];

  const handleNextPage = () => {
    if (setMenuIndex < setMenus.length - 1) {
      setIsFlipping(true);
      setTimeout(() => {
        setSetMenuIndex((prev) => prev + 1);
        setIsFlipping(false);
      }, 150);
    }
  };

  const handlePrevPage = () => {
    if (setMenuIndex > 0) {
      setIsFlipping(true);
      setTimeout(() => {
        setSetMenuIndex((prev) => prev - 1);
        setIsFlipping(false);
      }, 150);
    }
  };

  const handleTouchStart = (e) => {
    const t = e.touches[0];
    setTouchStart({ x: t.clientX, y: t.clientY });
  };
  const handleTouchEnd = (e) => {
    if (!touchStart) return;
    const t = e.changedTouches[0];
    const dx = touchStart.x - t.clientX;
    const dy = touchStart.y - t.clientY;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.35) {
      if (dx > 0) handleNextPage();
      else handlePrevPage();
    }
    setTouchStart(null);
  };

  useEffect(() => {
    if (tabParam && ['SET_TIEC', 'CHUYEN_MON', 'TRE_EM', 'ALACARTE', 'DO_UONG'].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [tabParam]);

  const toggleSelectDish = (dishName) => {
    if (selectedDishes.includes(dishName)) {
      setSelectedDishes(selectedDishes.filter((d) => d !== dishName));
    } else {
      setSelectedDishes([...selectedDishes, dishName]);
    }
  };

  const handleShareZalo = () => {
    const text =
      `BẢN NHÁP THỰC ĐƠN ĐÃ CHỌN TẠI GOLDEN PALACE (${selectedDishes.length} món):\n` +
      selectedDishes.map((d, i) => `${i + 1}. ${d}`).join('\n') +
      `\n\nNhờ chuyên viên Golden Palace kiểm tra thời giá và báo giá chi tiết giúp mình!`;
    navigator.clipboard.writeText(text);
    alert('Đã sao chép bản nháp thực đơn! Bạn có thể dán (Paste) để gửi trực tiếp qua Zalo cho chuyên viên.');
    window.open('/api/zalo', '_blank');
  };

  const activeSet = setMenus[setMenuIndex];

  return (
    <div className="bg-[#fcf9f2] text-gray-900 font-montserrat min-h-screen flex flex-col pt-6 sm:pt-12 pb-28 w-full overflow-x-hidden">
      {fromCatalogue && (
        <div className="max-w-7xl w-full mx-auto px-3.5 sm:px-6 mb-4 flex justify-start">
          <Link
            href="/catalogue-tiec-cuoi"
            className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-full bg-white border border-[#c59a3f]/60 text-[#a66a3a] text-xs font-semibold shadow-xs hover:bg-amber-50 transition-colors"
          >
            <span>← Quay lại Catalogue Tiệc Cưới</span>
          </Link>
        </div>
      )}
      {/* Banner Title */}
      <section className="max-w-7xl mx-auto px-3.5 sm:px-6 mb-6 sm:mb-8 text-center">
        <span className="text-[#a66a3a] uppercase tracking-[0.2em] sm:tracking-[0.25em] text-[10px] sm:text-xs font-bold inline-block">
          Ẩm Thực Đỉnh Cao Golden Palace
        </span>
        <h1 className="text-2xl sm:text-5xl font-playfair font-bold text-gray-900 mt-1 sm:mt-2 mb-2 sm:mb-3">
          Thực Đơn Tiệc & Bảng Giá Chính Thức
        </h1>
        <p className="text-gray-600 font-light text-xs sm:text-sm max-w-3xl mx-auto leading-relaxed">
          Khám phá trọn bộ {setMenus.length || 18} Set Menu Tiệc Cưới & Hội Nghị, Menu Chuyên Món Đặc Sản, Combo Trẻ Em, Menu Chọn Món và Bảng Giá Đồ Uống & Phí Mang Đồ Vào.
        </p>
      </section>

      {/* 5 CATEGORY TABS SELECTOR */}
      <section className="max-w-7xl mx-auto px-3.5 sm:px-6 mb-6 sm:mb-10">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 sm:gap-3 bg-white p-2 sm:p-3 rounded-2xl shadow-xl border border-[#e3a638]/30">
          {MENU_CATEGORIES.map((cat) => {
            const isActive = activeTab === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setActiveTab(cat.id)}
                className={`p-2.5 sm:p-3.5 rounded-xl flex flex-col items-center justify-center text-center transition-all duration-300 cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-br from-[#1c1917] via-[#2a2419] to-[#0d0d0d] text-white shadow-lg border border-[#e3a638]'
                    : 'hover:bg-amber-50/60 text-gray-700'
                }`}
              >
                <span className={`material-symbols-outlined text-xl sm:text-2xl mb-1 ${isActive ? 'text-[#e3a638]' : 'text-[#a66a3a]'}`}>
                  {cat.icon}
                </span>
                <span className="font-playfair font-semibold text-[11px] sm:text-xs leading-tight mb-1">{cat.label}</span>
                <span className={`text-[9px] sm:text-[10px] font-light ${isActive ? 'text-amber-200/80' : 'text-gray-400'}`}>{cat.count}</span>
              </button>
            );
          })}
        </div>
      </section>

      {loading ? (
        <div className="flex justify-center py-24">
          <span className="material-symbols-outlined animate-spin text-4xl text-[#e3a638]">progress_activity</span>
        </div>
      ) : (
        <>
          {/* TAB 1: SET MENU TIỆC CƯỚI & HỘI NGHỊ */}
          {activeTab === 'SET_TIEC' && activeSet && (
            <section className="max-w-4xl mx-auto px-2.5 sm:px-6 space-y-4 sm:space-y-6 w-full overflow-hidden">
              <div className="text-center mb-1 px-1">
                <h2 className="text-xl sm:text-3xl font-playfair font-bold text-gray-900 leading-tight">
                  Menu Tiệc Cưới & Hội Nghị
                </h2>
                <p className="text-gray-600 text-[11px] sm:text-xs font-light mt-0.5">
                  Bấm nút <strong>Trang tiếp ➔</strong> hoặc vuốt màn hình để lật xem từng trang menu
                </p>
              </div>

              <div className="bg-white px-2 sm:px-4 py-2 rounded-2xl border border-[#e3a638]/30 shadow-md flex flex-col gap-2 w-full">
                <div className="flex items-center justify-between gap-2">
                  <button
                    onClick={handlePrevPage}
                    disabled={setMenuIndex === 0}
                    className="min-h-[44px] flex items-center gap-1 text-xs font-bold uppercase px-3 py-2 rounded-xl bg-amber-50 text-[#a66a3a] border border-[#e3a638]/40 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-[#e3a638] hover:text-white transition-all cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span className="material-symbols-outlined text-sm">arrow_back</span>
                    <span className="hidden xs:inline">Trang</span> trước
                  </button>

                  <span className="text-xs sm:text-sm font-bold text-[#a66a3a] font-playfair tracking-wide text-center">
                    Trang {setMenuIndex + 1} / {setMenus.length}
                  </span>

                  <button
                    onClick={handleNextPage}
                    disabled={setMenuIndex === setMenus.length - 1}
                    className="min-h-[44px] flex items-center gap-1 text-xs font-bold uppercase px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#e3a638] to-[#a66a3a] text-white shadow-md disabled:opacity-30 disabled:cursor-not-allowed hover:opacity-90 transition-all cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>Trang tiếp</span>
                    <span className="material-symbols-outlined text-sm">arrow_forward</span>
                  </button>
                </div>

                <div className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto min-w-0 w-full justify-start sm:justify-center py-1 no-scrollbar border-t border-gray-100 pt-2">
                  {setMenus.map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        setIsFlipping(true);
                        setTimeout(() => {
                          setSetMenuIndex(idx);
                          setIsFlipping(false);
                        }, 120);
                      }}
                      className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full text-[10px] sm:text-xs font-bold transition-all cursor-pointer flex items-center justify-center shrink-0 ${
                        setMenuIndex === idx
                          ? 'bg-gradient-to-r from-[#e3a638] to-[#a66a3a] text-white shadow-md scale-110'
                          : 'bg-gray-100 text-gray-600 hover:bg-amber-100'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  ))}
                </div>
              </div>

              <div className="w-full">
                <div
                  onTouchStart={handleTouchStart}
                  onTouchEnd={handleTouchEnd}
                  className="bg-gradient-to-b from-[#2a2419] via-[#1c1917] to-[#12100e] p-2 sm:p-4 rounded-2xl sm:rounded-3xl shadow-2xl border-2 sm:border-4 border-[#e3a638] relative overflow-hidden book-perspective w-full"
                >
                  <div className={`bg-[#fffdfa] rounded-xl sm:rounded-2xl border border-amber-200/80 shadow-inner overflow-hidden flex flex-col justify-between transition-all duration-300 transform ${isFlipping ? 'page-flip-anim' : ''} relative w-full`}>
                    <div className="bg-gradient-to-r from-gray-900 via-amber-950 to-gray-900 text-white p-3.5 sm:p-6 border-b-2 border-[#e3a638]/60 relative">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <h3 className="text-lg sm:text-2xl font-playfair font-bold text-[#e3a638] leading-tight">{activeSet.title}</h3>
                        <span className="bg-[#e3a638]/20 border border-[#e3a638] text-[#e3a638] text-[9px] sm:text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider shrink-0 flex items-center gap-1">
                          <span className="material-symbols-outlined text-xs">auto_stories</span>
                          <span>Trang {setMenuIndex + 1}/{setMenus.length}</span>
                        </span>
                      </div>
                      <p className="text-sm sm:text-lg font-bold text-amber-200 font-playfair">{activeSet.price}</p>
                    </div>

                    <div className="p-3 sm:p-6 space-y-1.5 sm:space-y-2.5 bg-[#fffdfa] text-xs">
                      {activeSet.dishes.map((dish, dIdx) => (
                        <div key={dIdx} className="flex justify-between items-center text-[11px] sm:text-sm py-1 border-b border-amber-100 last:border-0 gap-1.5">
                          <span className="font-medium text-gray-800 leading-snug min-w-0 flex-1">
                            {dIdx + 1}. {typeof dish === 'string' ? dish : dish.name}
                          </span>
                          {dish?.type && (
                            <span className="text-[8px] sm:text-[10px] font-semibold text-[#a66a3a] bg-amber-100/70 border border-amber-300/40 px-2 py-0.5 rounded-full shrink-0 ml-1 whitespace-nowrap">
                              {dish.type}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="p-3 sm:p-5 bg-[#fcf9f2] border-t border-amber-200 flex flex-col gap-2.5">
                      <div className="flex flex-col sm:flex-row justify-between items-center gap-2">
                        <div className="text-[11px] sm:text-xs text-gray-600 font-light text-center sm:text-left space-y-0.5">
                          <p>{siteConfig.menuSubNote || siteConfig.vatNote}</p>
                          {siteConfig.vatNote && siteConfig.menuSubNote && (
                            <p className="text-[10.5px] text-amber-900/90 font-medium">{siteConfig.vatNote}</p>
                          )}
                        </div>
                        <button
                          onClick={() => setIsModalOpen(true)}
                          className="w-full sm:w-auto px-5 py-2.5 bg-gradient-to-r from-[#e3a638] to-[#a66a3a] text-white hover:opacity-90 text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-md cursor-pointer whitespace-nowrap text-center"
                        >
                          Đặt Thực Đơn {activeSet.title}
                        </button>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-amber-200/80 gap-2">
                        <button
                          onClick={handlePrevPage}
                          disabled={setMenuIndex === 0}
                          className="min-h-[44px] flex items-center gap-1 text-xs font-bold px-3 py-2 rounded-xl bg-gray-900 text-amber-300 border border-[#e3a638]/40 disabled:opacity-30 cursor-pointer whitespace-nowrap"
                        >
                          <span className="material-symbols-outlined text-xs sm:text-sm">arrow_back_ios_new</span>
                          <span>Trang trước</span>
                        </button>
                        <span className="text-[10px] sm:text-[11px] font-medium text-gray-500 text-center truncate">
                          Vuốt màn hình để lật
                        </span>
                        <button
                          onClick={handleNextPage}
                          disabled={setMenuIndex === setMenus.length - 1}
                          className="min-h-[44px] flex items-center gap-1 text-xs font-bold px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#e3a638] via-amber-500 to-[#a66a3a] text-white shadow-md disabled:opacity-30 cursor-pointer whitespace-nowrap"
                        >
                          <span>Trang tiếp</span>
                          <span className="material-symbols-outlined text-xs sm:text-sm">arrow_forward_ios</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-2 sm:pt-4">
                <h3 className="text-center font-playfair font-bold text-base sm:text-xl text-gray-900 mb-3">
                  Danh Mục Tất Cả {setMenus.length} Trang Set Menu
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                  {setMenus.map((m, idx) => (
                    <button
                      key={idx}
                      onClick={() => setSetMenuIndex(idx)}
                      className={`p-2 sm:p-3 rounded-xl border text-center transition-all cursor-pointer ${
                        setMenuIndex === idx
                          ? 'bg-amber-900 text-amber-300 border-[#e3a638] shadow-md font-bold scale-105'
                          : 'bg-white text-gray-800 border-gray-200 hover:border-amber-400'
                      }`}
                    >
                      <span className="block text-[9px] sm:text-[10px] uppercase text-[#a66a3a] font-bold">TRANG {idx + 1}</span>
                      <span className="block text-[11px] sm:text-xs font-bold mt-0.5 whitespace-nowrap">{m.price.split(' ')[0]}</span>
                    </button>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* TAB 2: MENU CHUYÊN MÓN */}
          {activeTab === 'CHUYEN_MON' && (
            <section className="max-w-7xl mx-auto px-3.5 sm:px-6 space-y-8">
              <div className="text-center mb-4">
                <h2 className="text-2xl sm:text-3xl font-playfair font-bold text-gray-900">
                  Menu Chuyên Món Đặc Sắc
                </h2>
                <div className="mt-3 inline-flex items-center gap-2 bg-amber-100/80 border border-amber-300 text-amber-950 px-4 py-2 rounded-full text-xs font-semibold shadow-xs">
                  <span className="material-symbols-outlined text-base text-amber-700">warning</span>
                  <span>Lưu ý: Thực đơn không có sẵn, quý khách vui lòng đặt trước 1 ngày.</span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {specialtyMenus.map((sp, idx) => (
                  <div key={idx} className="bg-white rounded-2xl border border-amber-200 p-6 shadow-lg flex flex-col justify-between hover:shadow-2xl hover:border-[#e3a638] transition-all">
                    <div>
                      <div className="w-10 h-10 rounded-full bg-amber-100 text-[#a66a3a] flex items-center justify-center mb-3">
                        <span className="material-symbols-outlined text-xl">workspace_premium</span>
                      </div>
                      <h3 className="text-lg font-playfair font-bold text-gray-900 mb-1">{sp.title}</h3>
                      <p className="text-xs text-[#a66a3a] font-medium mb-4">{sp.subtitle}</p>
                      <div className="space-y-2 border-t border-gray-100 pt-3">
                        {sp.items.map((item, itemIdx) => (
                          <div key={itemIdx} className="text-xs text-gray-800 font-medium leading-relaxed flex items-start gap-2">
                            <span className="text-[#e3a638] font-bold">•</span>
                            <span>{item}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="mt-6 pt-4 border-t border-gray-100">
                      <button
                        onClick={() => setIsModalOpen(true)}
                        className="w-full py-2.5 bg-gradient-to-r from-[#e3a638] to-[#a66a3a] text-white text-xs font-semibold uppercase tracking-wider rounded-lg shadow-md hover:opacity-90 transition-opacity cursor-pointer"
                      >
                        Đặt Tiệc Đặc Sản
                      </button>
                    </div>
                  </div>
                ))}

                <div className="bg-gradient-to-br from-gray-900 via-amber-950 to-black text-white rounded-2xl border-2 border-[#e3a638] p-6 shadow-xl flex flex-col justify-between items-center text-center">
                  <div>
                    <div className="w-12 h-12 rounded-full bg-[#e3a638]/20 border border-[#e3a638] text-[#e3a638] flex items-center justify-center mx-auto mb-4">
                      <span className="material-symbols-outlined text-2xl">restaurant</span>
                    </div>
                    <h3 className="text-xl font-playfair font-bold text-[#e3a638] mb-2">Còn Nhiều Loại Khác...</h3>
                    <p className="text-xs text-gray-300 font-light leading-relaxed mb-4">
                      Golden Palace đáp ứng đầy đủ các loại thực đơn đặc sản cao cấp theo khẩu vị và yêu cầu riêng của quý khách.
                    </p>
                  </div>
                  <a
                    href={`tel:${siteConfig.hotlineDigits}`}
                    className="w-full py-3 bg-[#e3a638] text-gray-900 font-bold text-xs uppercase tracking-wider rounded-xl hover:bg-amber-400 transition-colors shadow-lg block"
                  >
                    Liên Hệ Hotline {siteConfig.hotlineDisplay}
                  </a>
                </div>
              </div>
            </section>
          )}

          {/* TAB 3: MENU TRẺ EM */}
          {activeTab === 'TRE_EM' && (
            <section className="max-w-7xl mx-auto px-3.5 sm:px-6 space-y-8">
              <div className="bg-gradient-to-r from-amber-900 via-amber-950 to-gray-900 text-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-[#e3a638]/40 mb-8 flex flex-col md:flex-row justify-between items-center gap-6">
                <div>
                  <span className="bg-red-600 text-white text-[10px] uppercase font-bold px-3 py-1 rounded-full tracking-widest inline-block mb-2">
                    CHƯƠNG TRÌNH MENU HÈ RỰC RỠ
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-playfair font-bold text-white mb-2">
                    Ưu Đãi Đặc Biệt Cho Học Sinh & Thầy Cô
                  </h2>
                  <p className="text-amber-100/90 text-xs font-light max-w-2xl leading-relaxed">
                    • Menu đã được giảm <strong>10%</strong> trực tiếp so với giá gốc.<br />
                    • Giảm <strong>50%</strong> Phí dịch vụ sân khấu bao gồm: Âm thanh, Ánh sáng & Màn hình LED trình chiếu.<br />
                    • Áp dụng từ 1/5 - 31/7 cho tiệc trẻ em & hội khóa học sinh.
                  </p>
                </div>
                <button
                  onClick={() => setIsModalOpen(true)}
                  className="w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-[#e3a638] to-[#a66a3a] text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-xl hover:scale-105 transition-transform cursor-pointer"
                >
                  Đặt Tiệc Hè Rực Rỡ ➔
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {kidsMenus.map((kids, idx) => (
                  <div key={idx} className="bg-white rounded-2xl border border-gray-200 p-6 shadow-lg flex flex-col justify-between hover:border-[#e3a638] transition-all">
                    <div>
                      <div className="flex justify-between items-start gap-3 mb-1">
                        <div>
                          <h3 className="font-playfair font-bold text-gray-900 text-lg">{kids.code}</h3>
                          <p className="text-xs text-[#a66a3a] font-medium mt-0.5">{kids.note}</p>
                        </div>
                        <span className="bg-amber-100/90 border border-amber-300/60 text-[#a66a3a] font-bold text-xs px-3 py-1.5 rounded-full whitespace-nowrap shrink-0">
                          {kids.price}
                        </span>
                      </div>
                      <div className="space-y-2 border-t border-gray-100 pt-4 mt-3">
                        {kids.items.map((item, itemIdx) => (
                          <div key={itemIdx} className="text-xs text-gray-700 font-medium flex items-center gap-2">
                            <span className="material-symbols-outlined text-[#e3a638] text-sm shrink-0">check_circle</span>
                            <span>{item}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="mt-6 pt-4 border-t border-gray-100">
                      <button
                        onClick={() => setIsModalOpen(true)}
                        className="w-full py-2.5 bg-gray-900 text-amber-300 text-xs font-semibold uppercase tracking-wider rounded-lg hover:bg-black transition-colors cursor-pointer"
                      >
                        Chọn Combo Này
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* TAB 4: MENU CHỌN MÓN A LA CARTE */}
          {activeTab === 'ALACARTE' && (
            <section className="max-w-7xl mx-auto px-3.5 sm:px-6 space-y-8">
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 sm:p-6 shadow-md flex items-start gap-3 sm:gap-4 text-amber-900">
                <span className="material-symbols-outlined text-amber-700 text-2xl sm:text-3xl shrink-0 mt-0.5">info</span>
                <div>
                  <h3 className="font-playfair font-bold text-base sm:text-lg text-amber-950 mb-1">
                    Lưu ý về Thực Đơn Chọn Món Tươi Sống:
                  </h3>
                  <p className="text-xs text-amber-900/90 font-light leading-relaxed">
                    • <strong>Món ăn thực phẩm tươi sống được nhập mới hằng ngày, giá thay đổi theo thời giá thị trường.</strong><br />
                    • Quý khách vui lòng <strong>tích chọn các món ăn ưa thích</strong> để tạo Bản Nháp Thực Đơn gửi trực tiếp cho chuyên viên báo giá.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap justify-center gap-2 sm:gap-3">
                <button
                  onClick={() => setActiveAlacarteSec('ALL')}
                  className={`px-4 sm:px-5 py-2 sm:py-2.5 rounded-full text-[11px] sm:text-xs font-bold transition-all cursor-pointer ${
                    activeAlacarteSec === 'ALL'
                      ? 'bg-gray-900 text-amber-300 shadow-md'
                      : 'bg-white text-gray-700 border border-gray-200 hover:border-amber-400'
                  }`}
                >
                  Tất Cả Món
                </button>
                {alacarteSections.map((sec) => (
                  <button
                    key={sec.id}
                    onClick={() => setActiveAlacarteSec(sec.id)}
                    className={`px-4 sm:px-5 py-2 sm:py-2.5 rounded-full text-[11px] sm:text-xs font-bold transition-all cursor-pointer ${
                      activeAlacarteSec === sec.id
                        ? 'bg-gradient-to-r from-[#e3a638] to-[#a66a3a] text-white shadow-md'
                        : 'bg-white text-gray-700 border border-gray-200 hover:border-amber-400'
                    }`}
                  >
                    {sec.sectionTitle}
                  </button>
                ))}
              </div>

              <div className="space-y-6 sm:space-y-10">
                {alacarteSections
                  .filter((sec) => activeAlacarteSec === 'ALL' || activeAlacarteSec === sec.id)
                  .map((sec, secIdx) => (
                    <div key={secIdx} className="bg-white rounded-2xl sm:rounded-3xl border border-gray-200 p-4 sm:p-8 shadow-xl">
                      <div className="flex items-center gap-3 pb-3 sm:pb-4 mb-4 sm:mb-6 border-b-2 border-[#e3a638]/40">
                        <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-amber-100 text-[#a66a3a] flex items-center justify-center shadow-inner shrink-0">
                          <span className="material-symbols-outlined text-xl sm:text-2xl">{sec.icon}</span>
                        </div>
                        <div>
                          <h2 className="text-xl sm:text-2xl font-playfair font-bold text-gray-900">{sec.sectionTitle}</h2>
                          <p className="text-[11px] sm:text-xs text-gray-500 font-light mt-0.5">{sec.sectionDesc}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                        {sec.groups.map((grp, grpIdx) => (
                          <div key={grpIdx} className="bg-[#fcf9f2] rounded-2xl border border-gray-200 p-4 sm:p-5 flex flex-col justify-between">
                            <div>
                              <h3 className="text-sm sm:text-base font-playfair font-bold text-gray-900 pb-2 border-b border-[#e3a638]/30">
                                {grp.subTitle}
                              </h3>
                              <div className="mt-3 sm:mt-4 space-y-2 max-h-[400px] overflow-y-auto pr-1">
                                {(grp.dishes || []).map((dish, dIdx) => {
                                  const isChecked = selectedDishes.includes(dish);
                                  return (
                                    <div
                                      key={dIdx}
                                      onClick={() => toggleSelectDish(dish)}
                                      className={`min-h-[44px] p-3 rounded-xl border text-[13px] sm:text-xs flex items-center justify-between cursor-pointer transition-all ${
                                        isChecked
                                          ? 'bg-amber-100/80 border-[#e3a638] font-semibold text-gray-900 shadow-xs'
                                          : 'bg-white border-gray-200/80 text-gray-700 hover:border-amber-300'
                                      }`}
                                    >
                                      <div className="flex items-center gap-2.5 pr-2 leading-snug">
                                        <input
                                          type="checkbox"
                                          checked={isChecked}
                                          onChange={() => {}}
                                          className="accent-[#e3a638] w-5 h-5 cursor-pointer shrink-0"
                                        />
                                        <span>{dish}</span>
                                      </div>
                                      <span className={`text-[10px] px-2.5 py-1 rounded-full shrink-0 whitespace-nowrap ${isChecked ? 'bg-[#e3a638] text-white font-bold' : 'bg-gray-100 text-gray-500'}`}>
                                        {isChecked ? 'Đã chọn' : '+ Chọn món'}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
              </div>

              {selectedDishes.length > 0 && (
                <div className="fixed bottom-4 left-3 right-16 sm:right-auto sm:left-1/2 sm:-translate-x-1/2 z-40 bg-[#1c1917] border-2 border-[#e3a638] text-white px-3.5 sm:px-6 py-2.5 sm:py-3.5 rounded-2xl shadow-2xl flex items-center justify-between gap-2.5 sm:gap-6 max-w-xl">
                  <div className="flex-grow min-w-0">
                    <span className="text-[9px] sm:text-[10px] uppercase tracking-widest text-[#e3a638] font-bold block truncate">
                      Bản Nháp Thực Đơn
                    </span>
                    <span className="text-xs sm:text-sm font-semibold truncate block">
                      Đã chọn <strong className="text-[#e3a638] font-bold text-xs sm:text-base">{selectedDishes.length}</strong> món
                    </span>
                  </div>
                  <button
                    onClick={() => setShowDraftModal(true)}
                    className="px-3.5 sm:px-5 py-2.5 bg-gradient-to-r from-[#e3a638] to-[#a66a3a] text-white text-[11px] sm:text-xs font-semibold uppercase tracking-wider rounded-xl shadow-lg hover:opacity-90 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Xem Bản Nháp & Gửi Zalo
                  </button>
                </div>
              )}
            </section>
          )}

          {/* TAB 5: ĐỒ UỐNG & PHÍ MANG VÀO */}
          {activeTab === 'DO_UONG' && (
            <section className="max-w-7xl mx-auto px-3.5 sm:px-6 space-y-6 sm:space-y-10">
              <div className="text-center mb-4 sm:mb-6">
                <h2 className="text-xl sm:text-2xl font-playfair font-bold text-gray-900">
                  Bảng Giá Đồ Uống & Phí Mang Đồ Vào Nhà Hàng
                </h2>
                {siteConfig.drinksSubNote && (
                  <p className="text-gray-500 text-xs font-light mt-1">
                    {siteConfig.drinksSubNote}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8">
                <div className="lg:col-span-7 bg-white rounded-2xl border border-gray-200 p-4 sm:p-6 shadow-xl">
                  <div className="flex items-center gap-2 mb-4 pb-3 border-b border-[#e3a638]/40">
                    <span className="material-symbols-outlined text-[#e3a638]">local_bar</span>
                    <h3 className="text-lg sm:text-xl font-playfair font-bold text-gray-900">Đồ Uống Bán Tại Nhà Hàng</h3>
                  </div>

                  {/* Mobile Stacked Cards */}
                  <div className="sm:hidden space-y-2">
                    {drinksList.map((row) => (
                      <div key={row.stt} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#fcf9f2] border border-amber-200/70">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-6 h-6 rounded-full bg-gray-900 text-amber-300 text-[11px] font-bold flex items-center justify-center shrink-0">
                            {row.stt}
                          </span>
                          <span className="text-[13px] font-semibold text-gray-900 leading-snug">{row.name}</span>
                        </div>
                        <span className="text-xs font-bold text-[#a66a3a] whitespace-nowrap shrink-0">{row.unitPrice}</span>
                      </div>
                    ))}
                  </div>

                  {/* Desktop Table */}
                  <div className="hidden sm:block overflow-x-auto">
                    <table className="w-full text-left text-xs font-medium">
                      <thead className="bg-gray-900 text-amber-200 uppercase text-[11px] tracking-wider">
                        <tr>
                          <th className="p-3 rounded-l-lg w-12 text-center">STT</th>
                          <th className="p-3">Tên Đồ Uống</th>
                          <th className="p-3 text-right rounded-r-lg">Đơn Giá (ĐVT)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {drinksList.map((row) => (
                          <tr key={row.stt} className="hover:bg-amber-50/40 transition-colors">
                            <td className="p-3 text-center text-gray-400 font-mono text-[11px]">{row.stt}</td>
                            <td className="p-3 font-semibold text-gray-900">{row.name}</td>
                            <td className="p-3 text-right font-bold text-[#a66a3a] whitespace-nowrap">{row.unitPrice}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="lg:col-span-5 bg-gradient-to-b from-amber-950 via-gray-900 to-black text-white rounded-2xl border-2 border-[#e3a638]/60 p-4 sm:p-6 shadow-2xl flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-4 pb-3 border-b border-[#e3a638]/40">
                      <span className="material-symbols-outlined text-[#e3a638]">warning</span>
                      <h3 className="text-lg sm:text-xl font-playfair font-bold text-[#e3a638]">Phí Mang Đồ Uống Vào Nhà Hàng</h3>
                    </div>
                    <p className="text-xs text-amber-200/80 font-light mb-4 leading-relaxed">
                      Quy định áp dụng đối với quý khách mang đồ uống từ bên ngoài vào sử dụng tại sảnh nhà hàng:
                    </p>

                    {/* Mobile Stacked Cards */}
                    <div className="sm:hidden space-y-2">
                      {bringFees.map((feeRow, fIdx) => (
                        <div key={fIdx} className="flex items-center justify-between gap-2 p-3 rounded-xl bg-white/10 border border-white/10">
                          <span className="text-[13px] text-gray-100 font-medium leading-snug">{feeRow.item}</span>
                          <span className="text-xs font-bold text-amber-300 whitespace-nowrap shrink-0">{feeRow.fee}</span>
                        </div>
                      ))}
                    </div>

                    {/* Desktop Table */}
                    <div className="hidden sm:block">
                      <table className="w-full text-left text-xs font-medium">
                        <thead className="bg-[#e3a638]/20 text-[#e3a638] uppercase text-[11px] tracking-wider">
                          <tr>
                            <th className="p-3 rounded-l-lg">Loại Đồ Uống</th>
                            <th className="p-3 text-right rounded-r-lg">Mức Phí Quy Định</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/10">
                          {bringFees.map((feeRow, fIdx) => (
                            <tr key={fIdx} className="hover:bg-white/5 transition-colors">
                              <td className="p-3 text-gray-200 font-medium">{feeRow.item}</td>
                              <td className="p-3 text-right font-bold text-amber-300 whitespace-nowrap">{feeRow.fee}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                  {siteConfig.drinksNote && (
                    <div className="mt-5 sm:mt-6 p-4 rounded-xl bg-white/10 border border-[#e3a638]/40 text-xs text-amber-100 leading-relaxed font-light">
                      <em>Ghi chú: {siteConfig.drinksNote}</em>
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}
        </>
      )}

      {showDraftModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm font-montserrat">
          <div className="bg-white border border-gray-200 w-full max-w-xl rounded-2xl shadow-2xl overflow-hidden flex flex-col">
            <div className="bg-gray-900 text-white p-5 flex justify-between items-center border-b border-gray-800">
              <div>
                <span className="text-xs uppercase tracking-widest text-[#e3a638] font-bold">Bản Nháp Thực Đơn Đã Chọn</span>
                <h3 className="text-xl font-playfair font-bold text-white mt-0.5">Danh Sách {selectedDishes.length} Món Ăn</h3>
              </div>
              <button onClick={() => setShowDraftModal(false)} className="text-gray-400 hover:text-white w-8 h-8 rounded-full bg-white/10 flex items-center justify-center cursor-pointer">
                <span className="material-symbols-outlined text-base">close</span>
              </button>
            </div>
            <div className="p-6 max-h-[60vh] overflow-y-auto space-y-2">
              {selectedDishes.map((dish, idx) => (
                <div key={idx} className="flex justify-between items-center text-xs p-3 rounded-lg bg-[#fcf9f2] border border-[#e3a638]/20">
                  <span className="font-semibold text-gray-900">{idx + 1}. {dish}</span>
                  <button onClick={() => toggleSelectDish(dish)} className="text-red-600 hover:text-red-700 text-[11px] font-medium cursor-pointer">
                    Xóa
                  </button>
                </div>
              ))}
            </div>
            <div className="bg-gray-50 p-4 border-t border-gray-200 flex justify-between items-center gap-3">
              <button onClick={() => setSelectedDishes([])} className="text-xs text-gray-500 hover:text-red-600 font-medium cursor-pointer">
                Xóa tất cả
              </button>
              <div className="flex gap-3">
                <button onClick={() => setShowDraftModal(false)} className="px-4 py-2.5 rounded-lg border border-gray-300 text-xs font-semibold text-gray-700 uppercase tracking-wider cursor-pointer">
                  Đóng
                </button>
                <button onClick={handleShareZalo} className="px-5 py-2.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold uppercase tracking-wider hover:bg-emerald-700 shadow-md cursor-pointer flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-base">share</span>
                  Sao Chép & Gửi Zalo
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <BookingConsultationModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </div>
  );
}

export default function MenuShowcasePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#fcf9f2] flex items-center justify-center text-amber-900">Đang tải thực đơn...</div>}>
      <MenuContent />
    </Suspense>
  );
}
