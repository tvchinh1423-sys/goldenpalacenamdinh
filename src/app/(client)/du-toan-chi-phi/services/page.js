'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useEstimate } from '@/components/guest/EstimateContext';
import { useSiteConfig } from '@/components/guest/SiteConfigContext';

function parseFixedItems(str) {
  try {
    const arr = JSON.parse(str || '[]');
    if (!Array.isArray(arr)) return [];
    return arr.map((it) =>
      typeof it === 'string'
        ? it
        : `${it.name}${it.qty && it.unit ? ` (${it.qty} ${it.unit})` : ''}`
    );
  } catch {
    return [];
  }
}

export default function Step3Services() {
  const { estimateData, updateEstimate } = useEstimate();
  const siteConfig = useSiteConfig();
  const { guestCount, selectedVenues, selectedAddOns } = estimateData;

  const [allVenues, setAllVenues] = useState([]);
  const [addons, setAddons] = useState([]);
  const [loading, setLoading] = useState(true);

  const selectedVenueId = selectedVenues[0];

  useEffect(() => {
    async function fetchData() {
      try {
        const [venueRes, addonRes] = await Promise.all([
          fetch('/api/guest/venues?weddingOnly=true', { cache: 'no-store' }),
          fetch('/api/guest/add-ons', { cache: 'no-store' })
        ]);
        
        const venueDataRaw = await venueRes.json();
        const venueData = (Array.isArray(venueDataRaw) ? venueDataRaw : []).filter(
          (v) => v.isWeddingVenue !== false && v.slug !== 'phong-vip'
        );
        const addonData = await addonRes.json();
        
        setAllVenues(venueData);
        setAddons(addonData);
      } catch (error) {
        console.error('Failed to fetch services:', error);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const currentVenue = allVenues.find(v => v.id === selectedVenueId) || allVenues[0];
  const currentVenueName = currentVenue?.name || 'Hội trường';
  const venueIncludedInfo = {
    name: currentVenue?.fixedPackageName || `Hạng mục Dịch vụ Cơ bản ${currentVenueName}`,
    description: currentVenue?.fixedPackageDesc || currentVenue?.description || '',
    items: parseFixedItems(currentVenue?.fixedPackageItems)
  };

  const addonsNotesList = Array.isArray(siteConfig.addonsNotes)
    ? siteConfig.addonsNotes.filter(Boolean)
    : [];
  const laserPolicyNote = addonsNotesList.find((n) => n.toLowerCase().includes('laser')) || '';
  const isEligibleForFreeLaserRing =
    Boolean(laserPolicyNote && laserPolicyNote.toLowerCase().includes('miễn phí') && laserPolicyNote.includes('400')) &&
    Number(guestCount) >= 400;

  const toggleAddon = (id) => {
    if (selectedAddOns.includes(id)) {
      updateEstimate({ selectedAddOns: selectedAddOns.filter(a => a !== id) });
    } else {
      updateEstimate({ selectedAddOns: [...selectedAddOns, id] });
    }
  };

  const parseAddonDetails = (addon) => {
    const raw = addon.description || '';
    const numeric = Number(addon.price) || 0;

    if (addon.name.includes('Vòng ánh sáng laser')) {
      if (isEligibleForFreeLaserRing) {
        return {
          mainPrice: '0 VNĐ (Tặng miễn phí)',
          note: `🎁 ${laserPolicyNote}`,
          numericPrice: 0,
          isFree: true
        };
      }
      return {
        mainPrice: addon.priceLabel || (numeric > 0 ? `${new Intl.NumberFormat('vi-VN').format(numeric)} VNĐ / lần` : 'Liên hệ'),
        note: laserPolicyNote ? `🎁 ${laserPolicyNote}` : null,
        numericPrice: numeric,
        isFree: false
      };
    }

    if (numeric > 0) {
      const parenIndex = raw.indexOf('(');
      const note = parenIndex !== -1 ? raw.substring(parenIndex + 1, raw.lastIndexOf(')')).trim() : null;
      return {
        mainPrice: addon.priceLabel || `${new Intl.NumberFormat('vi-VN').format(numeric)} VNĐ / ${addon.unit || 'lần'}`,
        note,
        numericPrice: numeric,
        isFree: false
      };
    }

    return {
      mainPrice: addon.priceLabel ? `Báo giá: ${addon.priceLabel}` : 'Báo giá: Liên hệ',
      note: raw && raw !== addon.priceLabel ? raw : 'Trao đổi kịch bản & báo giá riêng',
      numericPrice: 0,
      isContact: true
    };
  };

  return (
    <div className="bg-[#fcf9f2] text-gray-900 font-montserrat min-h-screen pt-6 sm:pt-12 pb-28 sm:pb-40 overflow-x-hidden">
      
      {/* Context Bar */}
      <div className="bg-white border-b border-gray-200 shadow-xs py-3 px-3.5 sm:px-6 mb-6 sm:mb-8">
        <div className="max-w-7xl mx-auto flex flex-wrap justify-between items-center gap-2">
          <Link href="/du-toan-chi-phi/venues" className="flex items-center gap-1 text-[#a66a3a] hover:underline text-xs uppercase font-bold min-h-[36px]">
            <span className="material-symbols-outlined text-sm">arrow_back</span>
            <span>Đổi chọn sảnh</span>
          </Link>
          <span className="text-[11px] sm:text-xs uppercase tracking-wider font-bold text-[#a66a3a]">
            Bước 3 / 5: Dịch Vụ Cơ Bản & Dịch Vụ Nâng Cao
          </span>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-3.5 sm:px-6 space-y-8 sm:space-y-12">
        <div className="text-center mb-8">
          <span className="text-[#a66a3a] uppercase tracking-[0.2em] text-xs font-bold block mb-1">Bước 3 / 5 • Áp dụng riêng cho Tiệc Cưới</span>
          <h2 className="text-3xl sm:text-4xl font-playfair font-bold text-gray-900">
            Dịch Vụ Đi Kèm & Dịch Vụ Nâng Cao
          </h2>
          <p className="text-gray-600 font-light text-xs sm:text-sm max-w-2xl mx-auto mt-1">
            Xem các hạng mục dịch vụ cơ bản đã bao gồm theo sảnh và tùy chọn các dịch vụ bổ sung cao cấp cho ngày cưới.
          </p>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <span className="material-symbols-outlined animate-spin text-4xl text-[#e3a638]">progress_activity</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* COLUMN 1: HẠNG MỤC DỊCH VỤ CƠ BẢN CỦA SẢNH ĐÃ CHỌN */}
            <div className="lg:col-span-6 space-y-6">
              <div className="bg-white rounded-3xl border border-[#e3a638]/40 shadow-xl p-6 sm:p-8 space-y-6">
                
                <div className="border-b border-gray-100 pb-4">
                  <span className="text-xs text-[#a66a3a] font-bold uppercase tracking-widest block mb-1">
                    Đã bao gồm trong phí sảnh (Áp dụng riêng cho Tiệc Cưới)
                  </span>
                  <h3 className="text-2xl font-playfair font-bold text-gray-900">
                    {venueIncludedInfo.name}
                  </h3>
                  <p className="text-gray-500 text-xs font-light mt-1 leading-relaxed">
                    {venueIncludedInfo.description}
                  </p>
                </div>

                <div className="space-y-2.5">
                  {venueIncludedInfo.items.map((item, idx) => (
                    <div key={idx} className="flex items-start gap-3 p-3 rounded-xl bg-[#fcf9f2] border border-amber-200/60 text-xs font-medium text-gray-800">
                      <span className="material-symbols-outlined text-[#e3a638] text-base shrink-0 mt-0.5">check_circle</span>
                      <span>{item}</span>
                    </div>
                  ))}
                </div>

                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-start gap-2.5">
                  <span className="material-symbols-outlined text-amber-700 text-base shrink-0 mt-0.5">verified</span>
                  <span>Toàn bộ {venueIncludedInfo.items.length} hạng mục trang trí và thiết bị trên đã nằm trọn gói trong Phí dịch vụ hội trường ({currentVenueName}).</span>
                </div>

                {addonsNotesList.length > 0 && (
                  <div className="mt-5 p-4 rounded-2xl bg-amber-50 border border-amber-200/80 text-xs text-amber-950 space-y-1.5 leading-relaxed">
                    <div className="font-bold text-[#a66a3a] uppercase tracking-wider text-[11px]">
                      Lưu ý &amp; Quyền lợi Dịch vụ Bổ Sung
                    </div>
                    {addonsNotesList.map((note, nIdx) => (
                      <p key={nIdx} className="font-light">• {note}</p>
                    ))}
                  </div>
                )}

              </div>
            </div>

            {/* COLUMN 2: DỊCH VỤ NÂNG CAO BỔ SUNG */}
            <div className="lg:col-span-6 space-y-6">
              <div className="bg-white rounded-3xl border border-[#e3a638]/40 shadow-xl p-6 sm:p-8 space-y-6">
                
                <div className="border-b border-gray-100 pb-4">
                  <span className="text-xs text-[#a66a3a] font-bold uppercase tracking-widest block mb-1">
                    Tùy chọn bổ sung
                  </span>
                  <h3 className="text-2xl font-playfair font-bold text-gray-900">
                    Danh Mục Dịch Vụ Nâng Cao
                  </h3>
                  <p className="text-gray-500 text-xs font-light mt-1">
                    Tích chọn thêm các dịch vụ biểu diễn, MC, PhotoBooth, hoặc trang trí concept riêng.
                  </p>
                </div>

                <div className="space-y-4">
                  {addons.map(addon => {
                    const isSelected = selectedAddOns.includes(addon.id);
                    const details = parseAddonDetails(addon);

                    return (
                      <div 
                        key={addon.id}
                        onClick={() => toggleAddon(addon.id)}
                        className={`p-4 rounded-2xl border transition-all duration-200 cursor-pointer flex items-start gap-3.5 ${
                          isSelected 
                            ? 'bg-amber-50/70 border-[#e3a638] ring-2 ring-[#e3a638]/30 shadow-md' 
                            : 'bg-white border-gray-200 hover:border-[#e3a638]'
                        }`}
                      >
                        <input 
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => {}}
                          className="accent-[#e3a638] w-5 h-5 rounded-md mt-1 cursor-pointer shrink-0"
                        />

                        <div className="flex-grow min-w-0 space-y-1">
                          <div className="flex flex-wrap justify-between items-start gap-1.5">
                            <h4 className="font-bold text-sm text-gray-900 font-playfair leading-snug">{addon.name}</h4>
                            <span className="text-xs font-bold text-[#a66a3a] whitespace-nowrap bg-amber-100/80 px-2.5 py-0.5 rounded-full">
                              {details.mainPrice}
                            </span>
                          </div>

                          {details.note && (
                            <p className="text-[11px] text-amber-800 font-semibold">{details.note}</p>
                          )}

                          {addon.description &&
                            addon.description.trim() !== (addon.priceLabel || '').trim() && (
                              <p className="text-xs text-gray-500 font-light leading-relaxed">
                                {addon.description}
                              </p>
                            )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {addonsNotesList.length > 0 && (
                  <div className="mt-5 p-4 rounded-2xl bg-amber-50 border border-amber-200/80 text-xs text-amber-950 space-y-1.5 leading-relaxed">
                    <div className="font-bold text-[#a66a3a] uppercase tracking-wider text-[11px]">
                      Lưu ý &amp; Quyền lợi Dịch vụ Bổ Sung
                    </div>
                    {addonsNotesList.map((note, nIdx) => (
                      <p key={nIdx} className="font-light">• {note}</p>
                    ))}
                  </div>
                )}

              </div>
            </div>

          </div>
        )}

        {/* NAVIGATION BOTTOM BAR */}
        <div className="flex flex-col-reverse sm:flex-row justify-between items-stretch sm:items-center gap-3 bg-white p-4 sm:p-6 rounded-3xl border border-[#e3a638]/40 shadow-xl">
          <Link href="/du-toan-chi-phi/venues" className="w-full sm:w-auto">
            <button type="button" className="w-full sm:w-auto min-h-[44px] text-xs font-bold text-gray-600 hover:text-gray-900 flex items-center justify-center sm:justify-start gap-1 cursor-pointer">
              <span className="material-symbols-outlined text-base">arrow_back</span>
              Quay lại chọn sảnh
            </button>
          </Link>

          <Link href="/du-toan-chi-phi/menu" className="w-full sm:w-auto">
            <button 
              type="button"
              className="w-full sm:w-auto min-h-[48px] bg-gradient-to-r from-[#e3a638] to-[#a66a3a] text-white font-bold text-xs uppercase tracking-wider py-3.5 px-6 sm:px-10 rounded-full shadow-xl hover:scale-105 transition-transform flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Sang Bước 4: Xem Thực Đơn & Đồ Uống</span>
              <span className="material-symbols-outlined text-sm">arrow_forward</span>
            </button>
          </Link>
        </div>

      </main>
    </div>
  );
}
