"use client";
import Link from 'next/link';
import { useState } from 'react';
import { useSiteConfig } from '@/components/guest/SiteConfigContext';

export default function Footer() {
  const siteConfig = useSiteConfig();
  const [phone, setPhone] = useState("");
  const [status, setStatus] = useState("idle"); // idle, loading, success, error

  const handleConsultationSubmit = async (e) => {
    e.preventDefault();
    if (!phone) return;
    setStatus("loading");
    
    try {
      const res = await fetch('/api/guest/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: '',
          phone: phone,
          guestCount: 200,
          budgetPerTable: 1850000,
          notes: 'Yêu cầu tư vấn nhanh từ ô Nhận Tư Vấn chân trang Website',
        })
      });

      if (res.ok) {
        setStatus("success");
        setPhone("");
        setTimeout(() => setStatus("idle"), 4000);
      } else {
        setStatus("error");
        setTimeout(() => setStatus("idle"), 4000);
      }
    } catch (err) {
      console.error(err);
      setStatus("error");
      setTimeout(() => setStatus("idle"), 4000);
    }
  };

  return (
    <footer className="bg-[#fcf9f2] border-t border-[#e3a638]/20 pt-10 sm:pt-16 pb-8 text-gray-600 font-montserrat overflow-x-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7 sm:gap-10 mb-10 sm:mb-12">
        
        {/* Brand & Ấn Phẩm / Khám Phá */}
        <div className="col-span-1 space-y-5">
          <div>
            <Link href="/" className="flex items-center gap-2.5 mb-3 group">
              <img src="/logo-icon.png" alt="Golden Palace Emblem" className="h-9 sm:h-10 w-auto object-contain transition-transform duration-300 group-hover:scale-105 shrink-0" />
              <span className="text-[#a66a3a] font-playfair text-base sm:text-lg tracking-wider sm:tracking-widest uppercase font-semibold whitespace-nowrap">Golden Palace</span>
            </Link>
            <p className="text-xs sm:text-sm font-light leading-relaxed">
              Nơi tôn vinh những khoảnh khắc trọn vẹn. Không gian hoàng gia, dịch vụ đẳng cấp 5 sao tại trung tâm thành phố Nam Định.
            </p>
          </div>

          <div className="pt-3 border-t border-[#e3a638]/20">
            <h4 className="text-gray-900 font-semibold mb-3 uppercase tracking-wider text-xs">
              Ấn Phẩm &amp; Khám Phá
            </h4>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs sm:text-sm">
              <li>
                <Link href="/catalogue-tiec-cuoi" className="font-semibold text-[#a66a3a] hover:text-[#e3a638] transition-colors inline-flex items-center gap-1">
                  <span>Catalogue Tiệc Cưới</span>
                </Link>
              </li>
              <li>
                <Link href="/cam-nang" className="font-semibold text-[#a66a3a] hover:text-[#e3a638] transition-colors inline-flex items-center gap-1">
                  <span>Cẩm nang sự kiện</span>
                </Link>
              </li>
              <li>
                <Link href="/khong-gian" className="hover:text-[#a66a3a] transition-colors">
                  Không gian sảnh tiệc
                </Link>
              </li>
              <li>
                <Link href="/thuc-don" className="hover:text-[#a66a3a] transition-colors">
                  Thực đơn 2026
                </Link>
              </li>
              <li>
                <Link href="/du-toan-chi-phi" className="hover:text-[#a66a3a] transition-colors">
                  Dự toán chi phí
                </Link>
              </li>
              <li>
                <Link href="/ca-nhan-hoa" className="hover:text-[#a66a3a] transition-colors">
                  Cá nhân hóa tiệc cưới
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Contact */}
        <div className="col-span-1">
          <h4 className="text-gray-900 font-semibold mb-4 sm:mb-5 uppercase tracking-wider text-xs sm:text-sm">Liên Hệ</h4>
          <ul className="space-y-3 text-xs sm:text-sm font-light">
            <li>
              <span className="block text-[#a66a3a] text-[11px] mb-0.5 uppercase tracking-widest font-medium">Địa chỉ</span>
              {siteConfig.address}
            </li>
            <li>
              <span className="block text-[#a66a3a] text-[11px] mb-0.5 uppercase tracking-widest font-medium">Hotline</span>
              <a href={`tel:${siteConfig.hotlineDigits}`} className="whitespace-nowrap inline-block text-gray-900 font-semibold hover:text-[#a66a3a]">{siteConfig.hotlineDisplay}</a>
            </li>
            <li>
              <span className="block text-[#a66a3a] text-[11px] mb-0.5 uppercase tracking-widest font-medium">Email</span>
              <span className="break-all text-xs">cungdienvang98donga@gmail.com</span>
            </li>
          </ul>
        </div>

        {/* Map */}
        <div className="col-span-1">
          <h4 className="text-gray-900 font-semibold mb-4 sm:mb-5 uppercase tracking-wider text-xs sm:text-sm flex items-center justify-between">
            Bản Đồ
            <a 
              href="https://www.google.com/maps/search/?api=1&query=98+Đông+A,+KĐT+Hòa+Vượng,+Nam+Định" 
              target="_blank" 
              rel="noreferrer"
              className="text-[#a66a3a] hover:text-[#e3a638] text-xs font-normal flex items-center gap-1 normal-case"
            >
              Mở trong Maps
              <span className="material-symbols-outlined text-sm">open_in_new</span>
            </a>
          </h4>
          <div className="w-full h-[130px] sm:h-[150px] bg-gray-100 rounded-lg overflow-hidden border border-gray-200">
            <iframe 
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3736.657685608757!2d106.16278857416391!3d20.43813631055745!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3135e0aa06c11b15%3A0xc3b832b85e0bf712!2zOTggxJDDtG5nIEEsIEzhu5ljIEjDsmEsIFRQLiBOYW0gxJDhu4tuaCwgTmFtIMSQ4buLbmgsIFZpZXRuYW0!5e0!3m2!1sen!2s!4v1714901234567!5m2!1sen!2s" 
              width="100%" 
              height="100%" 
              style={{ border: 0 }} 
              allowFullScreen="" 
              loading="lazy" 
              referrerPolicy="no-referrer-when-downgrade"
              title="Google Map Golden Palace"
            ></iframe>
          </div>
        </div>

        {/* Newsletter / Contact form */}
        <div className="col-span-1">
          <h4 className="text-gray-900 font-semibold mb-4 sm:mb-5 uppercase tracking-wider text-xs sm:text-sm">Nhận Tư Vấn</h4>
          <p className="text-xs sm:text-sm font-light mb-3.5">Để lại số điện thoại để nhận tư vấn và báo giá chi tiết nhất từ chúng tôi.</p>
          <form onSubmit={handleConsultationSubmit} className="flex flex-col">
            <div className="flex">
              <input 
                type="tel" 
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Số điện thoại của bạn" 
                required
                className="min-h-[44px] bg-white border border-gray-300 px-3.5 py-2.5 w-full text-base sm:text-xs focus:outline-none focus:border-[#e3a638] transition-colors text-gray-900 rounded-l-lg font-mono"
              />
              <button 
                type="submit" 
                disabled={status === 'loading'}
                className="min-h-[44px] bg-gradient-to-r from-[#e3a638] to-[#a66a3a] text-white px-5 py-2.5 text-xs font-bold uppercase tracking-wider hover:opacity-90 transition-opacity disabled:opacity-70 disabled:cursor-not-allowed whitespace-nowrap rounded-r-lg shadow-sm cursor-pointer"
              >
                {status === 'loading' ? 'ĐANG GỬI...' : 'GỬI'}
              </button>
            </div>
            
            {status === 'success' && (
              <p className="text-emerald-700 bg-emerald-50 border border-emerald-200 text-xs mt-2 p-2 rounded-lg font-bold">
                ✅ Đã tiếp nhận SĐT! Chuyên viên sẽ gọi tư vấn trong ít phút.
              </p>
            )}
            {status === 'error' && (
              <p className="text-red-600 bg-red-50 border border-red-200 text-xs mt-2 p-2 rounded-lg font-medium">
                ❌ Có lỗi xảy ra, vui lòng thử lại sau.
              </p>
            )}
          </form>
        </div>

      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 border-t border-[#e3a638]/20 pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-light text-center sm:text-left">
        <p>© 2026 Toàn bộ bản quyền thuộc GoldenPalace</p>
        <div className="text-gray-500">
          Design by Trần Vân Chinh
        </div>
      </div>
    </footer>
  );
}
