'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useSiteConfig } from '@/components/guest/SiteConfigContext';

export default function Navbar() {
  const siteConfig = useSiteConfig();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [khongGianOpen, setKhongGianOpen] = useState(false);
  const [dichVuOpen, setDichVuOpen] = useState(false);
  const [thucDonOpen, setThucDonOpen] = useState(false);
  const [caNhanHoaOpen, setCaNhanHoaOpen] = useState(false);

  // Mobile Accordion states
  const [mobileKhongGian, setMobileKhongGian] = useState(false);
  const [mobileDichVu, setMobileDichVu] = useState(false);
  const [mobileThucDon, setMobileThucDon] = useState(false);
  const [mobileCaNhanHoa, setMobileCaNhanHoa] = useState(false);

  const handleToggleMobileMenu = (e) => {
    if (e) {
      e.stopPropagation();
    }
    setMobileMenuOpen(prev => !prev);
  };

  return (
    <nav className="fixed top-0 inset-x-0 z-50 bg-white/95 backdrop-blur-md border-b border-gray-100 shadow-xs font-montserrat">
      
      {/* Top Bar - Hotline & Address */}
      <div className="bg-[#1c1917] text-white py-1.5 px-3 sm:px-4 text-[11px] font-medium border-b border-amber-500/20">
        <div className="max-w-7xl mx-auto flex justify-between items-center gap-2">
          <a href={`tel:${siteConfig.hotlineDigits}`} className="inline-flex items-center gap-1 text-amber-300 hover:text-amber-200 font-semibold whitespace-nowrap shrink-0">
            <span className="material-symbols-outlined text-xs">call</span>
            <span>Hotline:</span>
            <strong className="text-white">{siteConfig.hotlineDisplay}</strong>
          </a>

          <a 
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(siteConfig.address)}`} 
            target="_blank" 
            rel="noopener noreferrer" 
            className="inline-flex items-center gap-1 text-gray-300 hover:text-amber-300 transition-colors text-[10px] sm:text-[11px] font-medium truncate"
          >
            <span className="material-symbols-outlined text-xs text-amber-400 shrink-0">location_on</span>
            <span className="truncate">{siteConfig.address}</span>
          </a>
        </div>
      </div>

      {/* Main Header Navbar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-3 sm:gap-4 relative">
        
        {/* Brand Logo - Luôn hiển thị đầy đủ "GOLDEN PALACE" trên mọi kích thước màn hình */}
        <Link href="/" className="flex items-center gap-2 sm:gap-3 group shrink-0">
          <img src="/logo-icon.png" alt="Golden Palace Emblem" className="h-8 sm:h-10 md:h-11 w-auto object-contain transition-transform duration-300 group-hover:scale-105 shrink-0" />
          <span className="text-[#a66a3a] font-playfair text-base sm:text-lg xl:text-xl tracking-wider sm:tracking-widest uppercase font-bold whitespace-nowrap shrink-0">
            Golden Palace
          </span>
        </Link>

        {/* Desktop Links (Hiển thị từ màn hình lg >= 1024px) */}
        <div className="hidden lg:flex items-center gap-6 xl:gap-8 text-xs xl:text-sm tracking-wider uppercase font-medium text-gray-700 shrink-0">
          <Link href="/" className="hover:text-[#a66a3a] transition-colors py-2 whitespace-nowrap">
            Trang chủ
          </Link>
          
          {/* Dropdown: KHÔNG GIAN */}
          <div 
            className="relative group py-2"
            onMouseEnter={() => setKhongGianOpen(true)}
            onMouseLeave={() => setKhongGianOpen(false)}
          >
            <Link 
              href="/khong-gian"
              className="flex items-center gap-1 hover:text-[#a66a3a] transition-colors uppercase cursor-pointer whitespace-nowrap"
            >
              <span>Không gian</span>
              <span className="material-symbols-outlined text-base">expand_more</span>
            </Link>

            <div className={`absolute left-0 top-full w-64 bg-white border border-[#e3a638]/20 shadow-2xl rounded-xl py-3 flex flex-col transition-all duration-200 ${khongGianOpen ? 'opacity-100 visible translate-y-0' : 'opacity-0 invisible translate-y-2'}`}>
              <Link href="/khong-gian" className="px-5 py-2.5 font-bold text-[#a66a3a] hover:bg-[#e3a638]/10 transition-colors text-xs border-b border-gray-100 flex items-center justify-between">
                <span>✦ Tổng quan 5 không gian</span>
                <span className="material-symbols-outlined text-xs">arrow_forward</span>
              </Link>
              <Link href="/khong-gian/tang-2" className="px-5 py-2.5 hover:bg-[#e3a638]/10 hover:text-[#a66a3a] transition-colors text-xs font-medium">
                Hội trường Tầng 2
              </Link>
              <Link href="/khong-gian/tang-3" className="px-5 py-2.5 hover:bg-[#e3a638]/10 hover:text-[#a66a3a] transition-colors text-xs font-medium">
                Hội trường Tầng 3
              </Link>
              <Link href="/khong-gian/tang-4" className="px-5 py-2.5 hover:bg-[#e3a638]/10 hover:text-[#a66a3a] transition-colors text-xs font-medium">
                Hội trường Tầng 4
              </Link>
              <div className="my-1 border-t border-gray-100"></div>
              <Link href="/khong-gian/quay-bar" className="px-5 py-2.5 hover:bg-[#e3a638]/10 hover:text-[#a66a3a] transition-colors text-xs font-medium">
                Quầy Bar Tầng 1
              </Link>
              <Link href="/khong-gian/phong-vip" className="px-5 py-2.5 hover:bg-[#e3a638]/10 hover:text-[#a66a3a] transition-colors text-xs font-medium">
                Phòng VIP
              </Link>
            </div>
          </div>

          {/* Dropdown: DỊCH VỤ */}
          <div 
            className="relative group py-2"
            onMouseEnter={() => setDichVuOpen(true)}
            onMouseLeave={() => setDichVuOpen(false)}
          >
            <button className="flex items-center gap-1 hover:text-[#a66a3a] transition-colors uppercase cursor-pointer whitespace-nowrap">
              <span>Dịch vụ</span>
              <span className="material-symbols-outlined text-base">expand_more</span>
            </button>

            <div className={`absolute left-0 top-full w-64 bg-white border border-[#e3a638]/20 shadow-2xl rounded-xl py-3 flex flex-col transition-all duration-200 ${dichVuOpen ? 'opacity-100 visible translate-y-0' : 'opacity-0 invisible translate-y-2'}`}>
              <Link href="/dich-vu/tiec-cuoi" className="px-5 py-2.5 hover:bg-[#e3a638]/10 hover:text-[#a66a3a] transition-colors text-xs font-medium">
                Tiệc cưới
              </Link>
              <Link href="/dich-vu/to-chuc-su-kien" className="px-5 py-2.5 hover:bg-[#e3a638]/10 hover:text-[#a66a3a] transition-colors text-xs font-medium">
                Tổ chức sự kiện
              </Link>
              <Link href="/dich-vu/sinh-nhat-ky-niem" className="px-5 py-2.5 hover:bg-[#e3a638]/10 hover:text-[#a66a3a] transition-colors text-xs font-medium">
                Tiệc sinh nhật & Kỷ niệm
              </Link>
              <Link href="/dich-vu/phong-an-rieng" className="px-5 py-2.5 hover:bg-[#e3a638]/10 hover:text-[#a66a3a] transition-colors text-xs font-medium">
                Phòng ăn riêng
              </Link>
            </div>
          </div>

          {/* Dropdown: THỰC ĐƠN */}
          <div 
            className="relative group py-2"
            onMouseEnter={() => setThucDonOpen(true)}
            onMouseLeave={() => setThucDonOpen(false)}
          >
            <Link href="/thuc-don" className="flex items-center gap-1 hover:text-[#a66a3a] transition-colors uppercase cursor-pointer whitespace-nowrap">
              <span>Thực đơn</span>
              <span className="material-symbols-outlined text-base">expand_more</span>
            </Link>

            <div className={`absolute left-0 top-full w-72 bg-white border border-[#e3a638]/20 shadow-2xl rounded-xl py-3 flex flex-col transition-all duration-200 ${thucDonOpen ? 'opacity-100 visible translate-y-0' : 'opacity-0 invisible translate-y-2'}`}>
              <Link href="/thuc-don?tab=SET_TIEC" className="px-5 py-2.5 hover:bg-[#e3a638]/10 hover:text-[#a66a3a] transition-colors text-xs font-medium">
                Set Menu Tiệc
              </Link>
              <Link href="/thuc-don?tab=CHUYEN_MON" className="px-5 py-2.5 hover:bg-[#e3a638]/10 hover:text-[#a66a3a] transition-colors text-xs font-medium">
                Menu Chuyên Món Đặc Sản
              </Link>
              <Link href="/thuc-don?tab=TRE_EM" className="px-5 py-2.5 hover:bg-[#e3a638]/10 hover:text-[#a66a3a] transition-colors text-xs font-medium">
                Menu Trẻ Em & Học Sinh
              </Link>
              <Link href="/thuc-don?tab=ALACARTE" className="px-5 py-2.5 hover:bg-[#e3a638]/10 hover:text-[#a66a3a] transition-colors text-xs font-medium">
                Menu Chọn Món A la carte
              </Link>
              <div className="my-1 border-t border-gray-100"></div>
              <Link href="/thuc-don?tab=DO_UONG" className="px-5 py-2.5 hover:bg-[#e3a638]/10 hover:text-[#a66a3a] transition-colors text-xs font-medium">
                Bảng Giá Đồ Uống & Phí Mang Vào
              </Link>
            </div>
          </div>

          {/* Dropdown: CÁ NHÂN HÓA */}
          <div 
            className="relative group py-2"
            onMouseEnter={() => setCaNhanHoaOpen(true)}
            onMouseLeave={() => setCaNhanHoaOpen(false)}
          >
            <Link href="/ca-nhan-hoa" className="flex items-center gap-1 hover:text-[#a66a3a] transition-colors uppercase cursor-pointer whitespace-nowrap">
              <span className="material-symbols-outlined text-base text-[#e3a638]">auto_awesome</span>
              <span>Cá Nhân Hóa</span>
              <span className="material-symbols-outlined text-base">expand_more</span>
            </Link>

            <div className={`absolute left-0 top-full w-72 bg-white border border-[#e3a638]/20 shadow-2xl rounded-xl py-3 flex flex-col transition-all duration-200 ${caNhanHoaOpen ? 'opacity-100 visible translate-y-0' : 'opacity-0 invisible translate-y-2'}`}>
              <Link href="/ca-nhan-hoa?tab=invitation" className="px-5 py-2.5 hover:bg-[#e3a638]/10 hover:text-[#a66a3a] transition-colors text-xs font-medium flex items-center gap-2">
                <span className="material-symbols-outlined text-sm text-[#e3a638]">mark_email_read</span>
                Thiệp Cưới Điện Tử Online
              </Link>
              <Link href="/ca-nhan-hoa?tab=led" className="px-5 py-2.5 hover:bg-[#e3a638]/10 hover:text-[#a66a3a] transition-colors text-xs font-medium flex items-center gap-2">
                <span className="material-symbols-outlined text-sm text-[#e3a638]">tune</span>
                Customize Phông LED Sân Khấu
              </Link>
              <Link href="/ca-nhan-hoa?tab=music" className="px-5 py-2.5 hover:bg-[#e3a638]/10 hover:text-[#a66a3a] transition-colors text-xs font-medium flex items-center gap-2">
                <span className="material-symbols-outlined text-sm text-[#e3a638]">library_music</span>
                Kịch Bản Nhạc Tiệc Cưới
              </Link>
            </div>
          </div>
        </div>

        {/* Desktop CTA Pill (Màn hình lớn >= 1024px) */}
        <div className="hidden lg:flex items-center shrink-0">
          <Link 
            href="/du-toan-chi-phi" 
            className="px-5 py-2.5 bg-gradient-to-r from-[#e3a638] to-[#a66a3a] text-white hover:opacity-90 font-montserrat text-xs tracking-widest uppercase transition-all font-semibold rounded-full shadow-md whitespace-nowrap shrink-0"
          >
            Dự Toán Chi Phí
          </Link>
        </div>

        {/* Mobile Hamburger Button (chỉ hiển thị Logo bên trái + Hamburger >=44x44px bên phải) */}
        <div className="flex lg:hidden items-center shrink-0 ml-auto z-50">
          <button 
            type="button"
            onClick={handleToggleMobileMenu}
            className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl border border-gray-300/80 bg-white flex items-center justify-center text-gray-800 hover:bg-amber-50 active:bg-amber-100 transition-colors cursor-pointer shrink-0 select-none relative z-50 focus:outline-none touch-manipulation"
            style={{ WebkitTapHighlightColor: 'transparent' }}
            aria-label="Mở menu điều hướng"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? (
              <svg className="w-6 h-6 text-gray-800 pointer-events-none select-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="w-6 h-6 text-gray-800 pointer-events-none select-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Side Drawer Navigation */}
      {mobileMenuOpen && (
        <>
          {/* Lớp nền mờ để chạm ra ngoài tự đóng menu */}
          <div 
            className="lg:hidden fixed inset-0 bg-black/50 z-40 transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
          />

          {/* Drawer dropdown định vị chuẩn xác ngay dưới thanh Navbar (top-full) */}
          <div className="lg:hidden absolute top-full inset-x-0 bg-white border-b border-gray-200 shadow-2xl animate-fade-in max-h-[calc(100dvh-96px)] overflow-y-auto font-montserrat z-50">
            <div className="p-4 sm:p-5 space-y-3.5">
            
            {/* Primary Action Button inside Drawer */}
            <Link 
              href="/du-toan-chi-phi" 
              onClick={() => setMobileMenuOpen(false)}
              className="w-full min-h-[48px] px-4 py-3 bg-gradient-to-r from-[#e3a638] to-[#a66a3a] text-white font-bold uppercase text-xs tracking-wider rounded-xl shadow-md flex items-center justify-center gap-2 touch-manipulation"
            >
              <span className="material-symbols-outlined text-base">calculate</span>
              <span>Dự Toán Chi Phí</span>
            </Link>

            <div className="space-y-1 text-[13px] uppercase tracking-wider font-semibold text-gray-800 pt-1">
              <Link 
                href="/" 
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[44px] flex items-center px-3 py-2.5 rounded-lg hover:bg-amber-50 hover:text-[#a66a3a] transition-colors border-b border-gray-100"
              >
                Trang Chủ
              </Link>

              {/* Accordion: KHÔNG GIAN */}
              <div className="border-b border-gray-100">
                <button 
                  type="button"
                  onClick={() => setMobileKhongGian(!mobileKhongGian)}
                  className="w-full min-h-[44px] py-2.5 px-3 flex justify-between items-center text-left hover:text-[#a66a3a] cursor-pointer uppercase font-semibold touch-manipulation"
                >
                  <span>Không Gian</span>
                  <span className="material-symbols-outlined text-lg">{mobileKhongGian ? 'expand_less' : 'expand_more'}</span>
                </button>
                {mobileKhongGian && (
                  <div className="pl-5 pb-3 space-y-1 text-xs font-normal normal-case text-gray-600">
                    <Link href="/khong-gian" onClick={() => setMobileMenuOpen(false)} className="flex items-center min-h-[40px] py-2 font-bold text-[#a66a3a] border-b border-gray-100 mb-1">
                      ✦ Xem tổng quan 5 không gian
                    </Link>
                    <Link href="/khong-gian/tang-2" onClick={() => setMobileMenuOpen(false)} className="flex items-center min-h-[40px] py-2 hover:text-[#a66a3a]">Hội trường Tầng 2</Link>
                    <Link href="/khong-gian/tang-3" onClick={() => setMobileMenuOpen(false)} className="flex items-center min-h-[40px] py-2 hover:text-[#a66a3a]">Hội trường Tầng 3</Link>
                    <Link href="/khong-gian/tang-4" onClick={() => setMobileMenuOpen(false)} className="flex items-center min-h-[40px] py-2 hover:text-[#a66a3a]">Hội trường Tầng 4</Link>
                    <Link href="/khong-gian/quay-bar" onClick={() => setMobileMenuOpen(false)} className="flex items-center min-h-[40px] py-2 hover:text-[#a66a3a]">Quầy Bar Tầng 1</Link>
                    <Link href="/khong-gian/phong-vip" onClick={() => setMobileMenuOpen(false)} className="flex items-center min-h-[40px] py-2 hover:text-[#a66a3a]">Phòng VIP</Link>
                  </div>
                )}
              </div>

              {/* Accordion: DỊCH VỤ */}
              <div className="border-b border-gray-100">
                <button 
                  type="button"
                  onClick={() => setMobileDichVu(!mobileDichVu)}
                  className="w-full min-h-[44px] py-2.5 px-3 flex justify-between items-center text-left hover:text-[#a66a3a] cursor-pointer uppercase font-semibold touch-manipulation"
                >
                  <span>Dịch Vụ</span>
                  <span className="material-symbols-outlined text-lg">{mobileDichVu ? 'expand_less' : 'expand_more'}</span>
                </button>
                {mobileDichVu && (
                  <div className="pl-5 pb-3 space-y-1 text-xs font-normal normal-case text-gray-600">
                    <Link href="/dich-vu/tiec-cuoi" onClick={() => setMobileMenuOpen(false)} className="flex items-center min-h-[40px] py-2 hover:text-[#a66a3a]">Tiệc cưới Hoàng Gia</Link>
                    <Link href="/dich-vu/to-chuc-su-kien" onClick={() => setMobileMenuOpen(false)} className="flex items-center min-h-[40px] py-2 hover:text-[#a66a3a]">Tổ chức sự kiện công ty</Link>
                    <Link href="/dich-vu/sinh-nhat-ky-niem" onClick={() => setMobileMenuOpen(false)} className="flex items-center min-h-[40px] py-2 hover:text-[#a66a3a]">Tiệc sinh nhật & Kỷ niệm</Link>
                    <Link href="/dich-vu/phong-an-rieng" onClick={() => setMobileMenuOpen(false)} className="flex items-center min-h-[40px] py-2 hover:text-[#a66a3a]">Phòng ăn riêng VIP</Link>
                  </div>
                )}
              </div>

              {/* Accordion: THỰC ĐƠN */}
              <div className="border-b border-gray-100">
                <button 
                  type="button"
                  onClick={() => setMobileThucDon(!mobileThucDon)}
                  className="w-full min-h-[44px] py-2.5 px-3 flex justify-between items-center text-left hover:text-[#a66a3a] cursor-pointer uppercase font-semibold touch-manipulation"
                >
                  <span>Thực Đơn</span>
                  <span className="material-symbols-outlined text-lg">{mobileThucDon ? 'expand_less' : 'expand_more'}</span>
                </button>
                {mobileThucDon && (
                  <div className="pl-5 pb-3 space-y-1 text-xs font-normal normal-case text-gray-600">
                    <Link href="/thuc-don?tab=SET_TIEC" onClick={() => setMobileMenuOpen(false)} className="flex items-center min-h-[40px] py-2 hover:text-[#a66a3a]">Set Menu Tiệc</Link>
                    <Link href="/thuc-don?tab=CHUYEN_MON" onClick={() => setMobileMenuOpen(false)} className="flex items-center min-h-[40px] py-2 hover:text-[#a66a3a]">Menu Chuyên Món Đặc Sản</Link>
                    <Link href="/thuc-don?tab=TRE_EM" onClick={() => setMobileMenuOpen(false)} className="flex items-center min-h-[40px] py-2 hover:text-[#a66a3a]">Menu Trẻ Em & Học Sinh</Link>
                    <Link href="/thuc-don?tab=ALACARTE" onClick={() => setMobileMenuOpen(false)} className="flex items-center min-h-[40px] py-2 hover:text-[#a66a3a]">Menu Chọn Món A la carte</Link>
                    <Link href="/thuc-don?tab=DO_UONG" onClick={() => setMobileMenuOpen(false)} className="flex items-center min-h-[40px] py-2 hover:text-[#a66a3a]">Bảng Giá Đồ Uống & Phí Mang Vào</Link>
                  </div>
                )}
              </div>

              {/* Accordion: CÁ NHÂN HÓA */}
              <div className="border-b border-gray-100">
                <button 
                  type="button"
                  onClick={() => setMobileCaNhanHoa(!mobileCaNhanHoa)}
                  className="w-full min-h-[44px] py-2.5 px-3 flex justify-between items-center text-left hover:text-[#a66a3a] cursor-pointer uppercase font-semibold touch-manipulation"
                >
                  <span className="flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-base text-[#e3a638]">auto_awesome</span>
                    <span>Cá Nhân Hóa</span>
                  </span>
                  <span className="material-symbols-outlined text-lg">{mobileCaNhanHoa ? 'expand_less' : 'expand_more'}</span>
                </button>
                {mobileCaNhanHoa && (
                  <div className="pl-5 pb-3 space-y-1 text-xs font-normal normal-case text-gray-600">
                    <Link href="/ca-nhan-hoa" onClick={() => setMobileMenuOpen(false)} className="flex items-center min-h-[40px] py-2 font-bold text-[#a66a3a] border-b border-gray-100 mb-1">
                      ✦ Tổng quan Cá Nhân Hóa
                    </Link>
                    <Link href="/ca-nhan-hoa?tab=invitation" onClick={() => setMobileMenuOpen(false)} className="flex items-center min-h-[40px] py-2 hover:text-[#a66a3a]">Thiệp Cưới Điện Tử Online</Link>
                    <Link href="/ca-nhan-hoa?tab=led" onClick={() => setMobileMenuOpen(false)} className="flex items-center min-h-[40px] py-2 hover:text-[#a66a3a]">Customize Phông LED Sân Khấu</Link>
                    <Link href="/ca-nhan-hoa?tab=music" onClick={() => setMobileMenuOpen(false)} className="flex items-center min-h-[40px] py-2 hover:text-[#a66a3a]">Kịch Bản Nhạc Tiệc Cưới</Link>
                  </div>
                )}
              </div>
            </div>

            {/* Secondary subtle Catalogue Tiệc Cưới link */}
            <Link
              href="/catalogue-tiec-cuoi"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full text-xs text-[#a66a3a] bg-amber-50/70 border border-amber-200/70 rounded-xl py-2.5 px-3.5 flex items-center justify-between font-semibold hover:bg-amber-100/70 transition-colors"
            >
              <span className="flex items-center gap-2">
                <span className="material-symbols-outlined text-base text-[#e3a638]">auto_stories</span>
                <span>Catalogue Tiệc Cưới</span>
              </span>
              <span className="material-symbols-outlined text-sm">arrow_forward</span>
            </Link>

            {/* Hotline & Address Box in Mobile Menu */}
            <div className="bg-[#1c1917] text-white p-4 rounded-xl space-y-2 text-xs">
              <span className="text-[#e3a638] uppercase font-bold text-[10px] tracking-wider block">Hotline Hỗ Trợ 24/7</span>
              <a href={`tel:${siteConfig.hotlineDigits}`} className="text-white font-bold text-sm block whitespace-nowrap">
                📞 Hotline: {siteConfig.hotlineDisplay}
              </a>
              <p className="text-gray-300 text-[11px] font-light">
                📍 {siteConfig.address}
              </p>
            </div>

          </div>
        </div>
      </>
      )}

    </nav>
  );
}
