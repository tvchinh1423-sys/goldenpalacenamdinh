'use client';
import { useState, useEffect } from 'react';
import VenueGalleryModal from '@/components/admin/VenueGalleryModal';

function safeParseJson(str, fallback = []) {
  try {
    const parsed = typeof str === 'string' ? JSON.parse(str) : str;
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export default function VenuesAdminPage() {
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedVenue, setSelectedVenue] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);

  // Modal Chỉnh sửa Thông số & Gói cố định & Bảng giá
  const [editingVenue, setEditingVenue] = useState(null);
  const [editTab, setEditTab] = useState('INFO'); // INFO | PACKAGE | PRICING
  const [saving, setSaving] = useState(false);

  // Form states for editingVenue
  const [formState, setFormState] = useState({});
  const [featuresList, setFeaturesList] = useState([]);
  const [packageItems, setPackageItems] = useState([]);
  const [pricingsList, setPricingsList] = useState([]);
  const [newPricing, setNewPricing] = useState({ guestRangeMin: '', guestRangeMax: '', price: '' });

  async function fetchVenues() {
    try {
      const res = await fetch('/api/admin/venues', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setVenues(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchVenues();
  }, []);

  const openGalleryModal = (venue) => {
    setSelectedVenue(venue);
    setModalOpen(true);
  };

  const openEditModal = (venue, initialTab = 'INFO') => {
    setEditingVenue(venue);
    setEditTab(initialTab);
    setFormState({
      name: venue.name || '',
      slug: venue.slug || '',
      subTitle: venue.subTitle || '',
      floorTag: venue.floorTag || '',
      badgeTag: venue.badgeTag || '',
      category: venue.category || 'LARGE',
      purpose: venue.purpose || 'Tiệc',
      ledHighlight: venue.ledHighlight || '',
      servicesSummary: venue.servicesSummary || '',
      decorPolicy: venue.decorPolicy || '',
      bestFor: venue.bestFor || '',
      description: venue.description || '',
      minGuests: venue.minGuests || 10,
      maxGuests: venue.maxGuests || 100,
      displayOrder: venue.displayOrder || 0,
      status: venue.status || 'PUBLISHED',
      fixedPackageName: venue.fixedPackageName || '',
      fixedPackageDesc: venue.fixedPackageDesc || '',
      fixedPackageListedTotal: venue.fixedPackageListedTotal ? Number(venue.fixedPackageListedTotal) : 0,
      fixedPackagePromoPrice: venue.fixedPackagePromoPrice ? Number(venue.fixedPackagePromoPrice) : 0,
      fixedPackageDiscountNote: venue.fixedPackageDiscountNote || '',
    });
    setFeaturesList(safeParseJson(venue.features, []));
    setPackageItems(safeParseJson(venue.fixedPackageItems, []));
    setPricingsList(venue.pricings || []);
    setNewPricing({ guestRangeMin: '', guestRangeMax: '', price: '' });
  };

  const handleSavedGallery = (updatedImages) => {
    setVenues(
      venues.map((v) =>
        v.id === selectedVenue.id ? { ...v, images: JSON.stringify(updatedImages) } : v
      )
    );
  };

  const handlePackageItemChange = (idx, field, val) => {
    setPackageItems((prev) => {
      const next = [...prev];
      const item = { ...next[idx] };
      if (field === 'qty' || field === 'unitPrice') {
        item[field] = Number(val) || 0;
        item.totalPrice = (Number(item.qty) || 0) * (Number(item.unitPrice) || 0);
      } else if (field === 'totalPrice') {
        item.totalPrice = Number(val) || 0;
      } else {
        item[field] = val;
      }
      next[idx] = item;
      const sumListed = next.reduce((acc, it) => acc + (Number(it.totalPrice) || 0), 0);
      setFormState((f) => ({ ...f, fixedPackageListedTotal: sumListed }));
      return next;
    });
  };

  const addPackageItem = () => {
    setPackageItems((prev) => [
      ...prev,
      { name: '', unit: 'Bộ', qty: 1, unitPrice: 0, totalPrice: 0 }
    ]);
  };

  const removePackageItem = (idx) => {
    setPackageItems((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      const sumListed = next.reduce((acc, it) => acc + (Number(it.totalPrice) || 0), 0);
      setFormState((f) => ({ ...f, fixedPackageListedTotal: sumListed }));
      return next;
    });
  };

  const handleSaveVenue = async (e) => {
    e.preventDefault();
    if (!editingVenue) return;
    setSaving(true);
    try {
      const payload = {
        ...formState,
        features: featuresList.map((s) => String(s).trim()).filter(Boolean),
        fixedPackageItems: packageItems.filter((it) => it.name && it.name.trim()),
      };
      const res = await fetch(`/api/admin/venues/${editingVenue.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Không lưu được hội trường');
      const updated = await res.json();
      setVenues((prev) => prev.map((v) => (v.id === updated.id ? updated : v)));
      setEditingVenue(null);
    } catch (err) {
      alert(err.message || 'Có lỗi xảy ra khi lưu');
    } finally {
      setSaving(false);
    }
  };

  const handleAddPricing = async () => {
    if (!editingVenue || !newPricing.guestRangeMin || !newPricing.guestRangeMax || !newPricing.price) return;
    try {
      const res = await fetch(`/api/admin/venues/${editingVenue.id}/pricings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          guestRangeMin: Number(newPricing.guestRangeMin),
          guestRangeMax: Number(newPricing.guestRangeMax),
          price: Number(newPricing.price),
          status: 'PUBLISHED'
        })
      });
      if (res.ok) {
        const created = await res.json();
        setPricingsList((prev) => [...prev, created].sort((a, b) => a.guestRangeMin - b.guestRangeMin));
        setNewPricing({ guestRangeMin: '', guestRangeMax: '', price: '' });
        fetchVenues();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeletePricing = async (pricingId) => {
    if (!editingVenue || !confirm('Xóa khoảng giá này?')) return;
    try {
      const res = await fetch(`/api/admin/venues/${editingVenue.id}/pricings?pricingId=${pricingId}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        setPricingsList((prev) => prev.filter((p) => p.id !== pricingId));
        fetchVenues();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const formatCurrency = (val) =>
    new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(val) || 0);

  return (
    <div className="space-y-6 font-montserrat text-gray-900">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 bg-stone-900 p-6 rounded-2xl border border-amber-500/30 shadow-xl text-white">
        <div>
          <span className="text-[10px] uppercase tracking-widest text-amber-400 font-bold block mb-1">
            Single Source of Truth • Không gian & Gói tiêu chuẩn
          </span>
          <h2 className="text-xl sm:text-2xl font-playfair font-bold text-amber-300">
            Quản lý Hội trường, Thư viện Ảnh & Gói Dịch Vụ Cố Định
          </h2>
          <p className="text-stone-300 text-xs font-light mt-1">
            Nguồn dữ liệu gốc duy nhất cho /khong-gian, /du-toan-chi-phi, Brochure Online và Bản in Phụ huynh
          </p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href="/khong-gian"
            target="_blank"
            rel="noreferrer"
            className="px-4 py-2.5 bg-amber-500 text-stone-950 rounded-xl text-xs font-bold hover:bg-amber-400 transition-colors flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-sm">open_in_new</span>
            Xem Không Gian Live
          </a>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <span className="material-symbols-outlined animate-spin text-4xl text-[#e3a638]">progress_activity</span>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-md overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[820px]">
            <thead className="bg-gray-900 text-amber-200 border-b border-gray-800 uppercase tracking-wider text-xs">
              <tr>
                <th className="px-5 py-4 font-semibold w-20">Ảnh nền</th>
                <th className="px-5 py-4 font-semibold">Hội trường / Slug</th>
                <th className="px-5 py-4 font-semibold">Sức chứa</th>
                <th className="px-5 py-4 font-semibold">Gói cố định đi kèm</th>
                <th className="px-5 py-4 font-semibold">Phí sảnh & Ảnh</th>
                <th className="px-5 py-4 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {venues.map((v) => {
                const images = safeParseJson(v.images, []);
                const pkgItems = safeParseJson(v.fixedPackageItems, []);
                const thumbnail = images[0] || '/images/hd-venues/tang-2-hd-1.jpg';

                return (
                  <tr key={v.id} className="hover:bg-amber-50/40 transition-colors">
                    <td className="px-5 py-4">
                      <img
                        src={thumbnail}
                        alt={v.name}
                        className="w-16 h-12 rounded-lg object-cover border border-gray-200 shadow-xs"
                      />
                    </td>
                    <td className="px-5 py-4">
                      <div className="font-bold text-gray-900 font-playfair text-base">{v.name}</div>
                      <div className="text-[11px] text-gray-500 font-mono">
                        /{v.slug || '—'} • {v.floorTag || '—'}
                      </div>
                      <span
                        className={`inline-block mt-1 px-2 py-0.5 text-[10px] rounded-full font-semibold ${
                          v.status === 'PUBLISHED'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {v.status === 'PUBLISHED' ? 'Đã xuất bản' : 'Bản nháp'}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-gray-700 text-xs font-semibold">
                      {v.minGuests} – {v.maxGuests} khách
                      <div className="text-[11px] text-gray-400 font-normal mt-0.5">
                        {Math.ceil(v.minGuests / 10)} – {Math.ceil(v.maxGuests / 10)} mâm
                      </div>
                    </td>
                    <td className="px-5 py-4 text-xs">
                      <div className="font-semibold text-gray-900">
                        {pkgItems.length} hạng mục cố định
                      </div>
                      {v.fixedPackagePromoPrice !== null && v.fixedPackagePromoPrice !== undefined && (
                        <div className="text-[11px] text-[#a66a3a] font-bold mt-0.5">
                          Ưu đãi: {formatCurrency(v.fixedPackagePromoPrice)}
                        </div>
                      )}
                      {v.fixedPackageDiscountNote && (
                        <div className="text-[10px] text-emerald-700">{v.fixedPackageDiscountNote}</div>
                      )}
                    </td>
                    <td className="px-5 py-4 text-xs">
                      <div className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-100 text-[#a66a3a] font-semibold rounded-full mb-1">
                        <span className="material-symbols-outlined text-xs">photo_library</span>
                        {images.length} ảnh HD
                      </div>
                      <div className="text-[11px] text-gray-500">
                        {(v.pricings || []).length} mức giá theo khách
                      </div>
                    </td>
                    <td className="px-5 py-4 text-right space-y-1.5">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openEditModal(v, 'PACKAGE')}
                          className="bg-gradient-to-r from-[#e3a638] to-[#a66a3a] text-white hover:opacity-90 px-3 py-2 rounded-lg text-xs font-semibold transition-opacity shadow-sm cursor-pointer flex items-center gap-1"
                        >
                          <span className="material-symbols-outlined text-sm">edit_note</span>
                          Sửa Thông Số & Gói
                        </button>
                        <button
                          onClick={() => openGalleryModal(v)}
                          className="bg-gray-900 text-amber-300 hover:bg-black px-3 py-2 rounded-lg text-xs font-semibold transition-colors shadow-sm cursor-pointer flex items-center gap-1"
                        >
                          <span className="material-symbols-outlined text-sm">collections</span>
                          Ảnh ({images.length})
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {venues.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-6 py-10 text-center text-gray-500 font-light">
                    Không có dữ liệu hội trường
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Gallery Modal */}
      {selectedVenue && (
        <VenueGalleryModal
          venue={selectedVenue}
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          onSave={handleSavedGallery}
        />
      )}

      {/* Edit Info & Fixed Package & Pricing Modal */}
      {editingVenue && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
          <div className="bg-white rounded-2xl border border-amber-300/60 shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden text-gray-900">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-stone-900 text-white flex items-center justify-between shrink-0">
              <div>
                <span className="text-[10px] uppercase tracking-widest text-amber-400 font-bold">
                  Cấu hình Hội trường & Gói cố định
                </span>
                <h3 className="text-lg font-playfair font-bold">{editingVenue.name}</h3>
              </div>
              <button
                onClick={() => setEditingVenue(null)}
                className="p-1.5 rounded-lg bg-stone-800 text-stone-300 hover:text-white cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            {/* Sub Tabs */}
            <div className="px-6 py-3 bg-stone-100 border-b border-gray-200 flex gap-2 shrink-0 overflow-x-auto">
              <button
                type="button"
                onClick={() => setEditTab('INFO')}
                className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                  editTab === 'INFO' ? 'bg-stone-900 text-amber-300' : 'bg-white text-gray-600 border border-gray-200'
                }`}
              >
                1. Thông số & Mô tả sảnh
              </button>
              <button
                type="button"
                onClick={() => setEditTab('PACKAGE')}
                className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                  editTab === 'PACKAGE' ? 'bg-stone-900 text-amber-300' : 'bg-white text-gray-600 border border-gray-200'
                }`}
              >
                2. Gói Dịch Vụ Cố Định ({packageItems.length} mục)
              </button>
              <button
                type="button"
                onClick={() => setEditTab('PRICING')}
                className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                  editTab === 'PRICING' ? 'bg-stone-900 text-amber-300' : 'bg-white text-gray-600 border border-gray-200'
                }`}
              >
                3. Bảng giá theo khoảng khách ({pricingsList.length})
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSaveVenue} className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
              {editTab === 'INFO' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold text-gray-700 mb-1">Tên hội trường</label>
                      <input
                        type="text"
                        required
                        value={formState.name || ''}
                        onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-gray-700 mb-1">Slug URL (/khong-gian/[slug])</label>
                      <input
                        type="text"
                        value={formState.slug || ''}
                        onChange={(e) => setFormState({ ...formState, slug: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-gray-700 mb-1">Phụ đề (SubTitle)</label>
                      <input
                        type="text"
                        value={formState.subTitle || ''}
                        onChange={(e) => setFormState({ ...formState, subTitle: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block font-bold text-gray-700 mb-1">Vị trí tầng</label>
                        <input
                          type="text"
                          value={formState.floorTag || ''}
                          onChange={(e) => setFormState({ ...formState, floorTag: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-gray-700 mb-1">Trạng thái</label>
                        <select
                          value={formState.status || 'PUBLISHED'}
                          onChange={(e) => setFormState({ ...formState, status: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                        >
                          <option value="PUBLISHED">Đã xuất bản</option>
                          <option value="DRAFT">Bản nháp</option>
                        </select>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block font-bold text-gray-700 mb-1">Khách tối thiểu</label>
                        <input
                          type="number"
                          value={formState.minGuests || 0}
                          onChange={(e) => setFormState({ ...formState, minGuests: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-gray-700 mb-1">Khách tối đa</label>
                        <input
                          type="number"
                          value={formState.maxGuests || 0}
                          onChange={(e) => setFormState({ ...formState, maxGuests: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-gray-700 mb-1">Thứ tự</label>
                        <input
                          type="number"
                          value={formState.displayOrder || 0}
                          onChange={(e) => setFormState({ ...formState, displayOrder: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block font-bold text-gray-700 mb-1">Điểm nhấn LED / Thiết bị</label>
                      <input
                        type="text"
                        value={formState.ledHighlight || ''}
                        onChange={(e) => setFormState({ ...formState, ledHighlight: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-gray-700 mb-1">Mục đích sử dụng</label>
                      <input
                        type="text"
                        value={formState.purpose || ''}
                        onChange={(e) => setFormState({ ...formState, purpose: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-gray-700 mb-1">Chính sách Decor ngoài</label>
                      <input
                        type="text"
                        value={formState.decorPolicy || ''}
                        onChange={(e) => setFormState({ ...formState, decorPolicy: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Tóm tắt dịch vụ kỹ thuật (Âm thanh/Ánh sáng/LED)</label>
                    <input
                      type="text"
                      value={formState.servicesSummary || ''}
                      onChange={(e) => setFormState({ ...formState, servicesSummary: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Mô tả chi tiết sảnh</label>
                    <textarea
                      rows={3}
                      value={formState.description || ''}
                      onChange={(e) => setFormState({ ...formState, description: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-gray-700 mb-1">
                      Tiện ích nổi bật (mỗi dòng 1 ý)
                    </label>
                    <textarea
                      rows={4}
                      value={featuresList.join('\n')}
                      onChange={(e) => setFeaturesList(e.target.value.split('\n'))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    />
                  </div>
                </div>
              )}

              {editTab === 'PACKAGE' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-amber-50/70 p-4 rounded-xl border border-amber-200">
                    <div>
                      <label className="block font-bold text-gray-800 mb-1">Tên gói cố định</label>
                      <input
                        type="text"
                        value={formState.fixedPackageName || ''}
                        onChange={(e) => setFormState({ ...formState, fixedPackageName: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-gray-800 mb-1">Ghi chú ưu đãi (VD: Ưu đãi giảm 65%)</label>
                      <input
                        type="text"
                        value={formState.fixedPackageDiscountNote || ''}
                        onChange={(e) => setFormState({ ...formState, fixedPackageDiscountNote: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-gray-800 mb-1">Tổng giá trị niêm yết (VNĐ)</label>
                      <input
                        type="number"
                        value={formState.fixedPackageListedTotal || 0}
                        onChange={(e) => setFormState({ ...formState, fixedPackageListedTotal: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white font-bold"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-gray-800 mb-1">Giá trị ưu đãi áp dụng (VNĐ)</label>
                      <input
                        type="number"
                        value={formState.fixedPackagePromoPrice || 0}
                        onChange={(e) => setFormState({ ...formState, fixedPackagePromoPrice: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white font-bold text-rose-700"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-bold text-gray-800 mb-1">Mô tả gói</label>
                      <input
                        type="text"
                        value={formState.fixedPackageDesc || ''}
                        onChange={(e) => setFormState({ ...formState, fixedPackageDesc: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-gray-900">Chi tiết các hạng mục cố định đi kèm</h4>
                    <button
                      type="button"
                      onClick={addPackageItem}
                      className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg font-semibold hover:bg-emerald-700 cursor-pointer"
                    >
                      + Thêm hạng mục
                    </button>
                  </div>

                  <div className="border border-gray-200 rounded-xl overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-gray-100 text-gray-700 uppercase">
                        <tr>
                          <th className="p-2.5">Danh mục</th>
                          <th className="p-2.5 w-20">ĐV</th>
                          <th className="p-2.5 w-16">SL</th>
                          <th className="p-2.5 w-28">Đơn giá</th>
                          <th className="p-2.5 w-28">Thành tiền</th>
                          <th className="p-2.5 w-12"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {packageItems.map((item, idx) => (
                          <tr key={idx}>
                            <td className="p-2">
                              <input
                                type="text"
                                value={item.name || ''}
                                onChange={(e) => handlePackageItemChange(idx, 'name', e.target.value)}
                                className="w-full px-2 py-1.5 border border-gray-200 rounded"
                              />
                            </td>
                            <td className="p-2">
                              <input
                                type="text"
                                value={item.unit || ''}
                                onChange={(e) => handlePackageItemChange(idx, 'unit', e.target.value)}
                                className="w-full px-2 py-1.5 border border-gray-200 rounded"
                              />
                            </td>
                            <td className="p-2">
                              <input
                                type="number"
                                value={item.qty ?? 1}
                                onChange={(e) => handlePackageItemChange(idx, 'qty', e.target.value)}
                                className="w-full px-2 py-1.5 border border-gray-200 rounded"
                              />
                            </td>
                            <td className="p-2">
                              <input
                                type="number"
                                value={item.unitPrice ?? 0}
                                onChange={(e) => handlePackageItemChange(idx, 'unitPrice', e.target.value)}
                                className="w-full px-2 py-1.5 border border-gray-200 rounded"
                              />
                            </td>
                            <td className="p-2">
                              <input
                                type="number"
                                value={item.totalPrice ?? 0}
                                onChange={(e) => handlePackageItemChange(idx, 'totalPrice', e.target.value)}
                                className="w-full px-2 py-1.5 border border-gray-200 rounded font-semibold"
                              />
                            </td>
                            <td className="p-2 text-center">
                              <button
                                type="button"
                                onClick={() => removePackageItem(idx)}
                                className="text-rose-600 hover:text-rose-800 cursor-pointer"
                              >
                                <span className="material-symbols-outlined text-base">delete</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {editTab === 'PRICING' && (
                <div className="space-y-4">
                  <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
                    <h4 className="font-bold text-gray-800 mb-3">Bảng giá phí hội trường theo khoảng khách</h4>
                    <div className="space-y-2 mb-4">
                      {pricingsList.map((pr) => (
                        <div key={pr.id} className="flex items-center justify-between bg-white p-3 rounded-lg border border-gray-200">
                          <div>
                            <span className="font-bold text-gray-900">
                              {pr.guestRangeMin} – {pr.guestRangeMax} khách
                            </span>
                            <span className="ml-3 text-[#a66a3a] font-bold">{formatCurrency(pr.price)}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeletePricing(pr.id)}
                            className="text-rose-600 hover:text-rose-800 text-xs font-semibold cursor-pointer"
                          >
                            Xóa
                          </button>
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-3 border-t border-gray-200">
                      <input
                        type="number"
                        placeholder="Từ (khách)"
                        value={newPricing.guestRangeMin}
                        onChange={(e) => setNewPricing({ ...newPricing, guestRangeMin: e.target.value })}
                        className="px-3 py-2 border border-gray-300 rounded-lg bg-white"
                      />
                      <input
                        type="number"
                        placeholder="Đến (khách)"
                        value={newPricing.guestRangeMax}
                        onChange={(e) => setNewPricing({ ...newPricing, guestRangeMax: e.target.value })}
                        className="px-3 py-2 border border-gray-300 rounded-lg bg-white"
                      />
                      <input
                        type="number"
                        placeholder="Đơn giá (VNĐ)"
                        value={newPricing.price}
                        onChange={(e) => setNewPricing({ ...newPricing, price: e.target.value })}
                        className="px-3 py-2 border border-gray-300 rounded-lg bg-white"
                      />
                      <button
                        type="button"
                        onClick={handleAddPricing}
                        className="px-4 py-2 bg-stone-900 text-amber-300 font-bold rounded-lg hover:bg-black cursor-pointer"
                      >
                        + Thêm mức giá
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Modal Footer */}
              <div className="pt-4 border-t border-gray-200 flex justify-end gap-3 sticky bottom-0 bg-white">
                <button
                  type="button"
                  onClick={() => setEditingVenue(null)}
                  className="px-5 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-semibold hover:bg-gray-50 cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#e3a638] to-[#a66a3a] text-white font-bold shadow-md hover:opacity-90 cursor-pointer"
                >
                  {saving ? 'Đang lưu...' : 'Lưu toàn bộ vào Database'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
