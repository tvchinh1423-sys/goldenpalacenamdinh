'use client';
import { useState, useEffect } from 'react';

const CATEGORIES = [
  'ALL',
  'Giải trí nâng cao',
  'Phụ kiện nâng cao',
];

const fmt = (val) => new Intl.NumberFormat('vi-VN').format(Number(val) || 0);

export default function AddOnsAdminPage() {
  const [addons, setAddons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('ALL');
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);

  async function fetchAddons() {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/add-ons', { cache: 'no-store' });
      if (res.ok) {
        setAddons(await res.json());
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchAddons();
  }, []);

  const openModal = (item = null) => {
    setEditingItem({ isNew: !item, id: item?.id });
    setForm({
      name: item?.name || '',
      category: item?.category || 'Giải trí nâng cao',
      price: item ? Number(item.price) : 0,
      unit: item?.unit || 'lần',
      priceLabel: item?.priceLabel || '',
      description: item?.description || '',
      displayOrder: item?.displayOrder || addons.length + 1,
      isAvailable: item ? Boolean(item.isAvailable) : true,
      status: item?.status || 'PUBLISHED',
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const priceNum = Number(form.price) || 0;
      const autoLabel =
        form.priceLabel?.trim() ||
        (priceNum > 0 ? `${fmt(priceNum)} VNĐ / ${form.unit || 'lần'}` : 'Liên hệ');
      const payload = {
        ...form,
        price: priceNum,
        priceLabel: autoLabel,
        description: form.description?.trim() || autoLabel,
        displayOrder: Number(form.displayOrder) || 0,
      };
      const url = editingItem.isNew
        ? '/api/admin/add-ons'
        : `/api/admin/add-ons/${editingItem.id}`;
      const method = editingItem.isNew ? 'POST' : 'PUT';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Không thể lưu dịch vụ bổ sung');
      setEditingItem(null);
      fetchAddons();
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (item) => {
    const nextStatus = item.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
    await fetch(`/api/admin/add-ons/${item.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: nextStatus }),
    });
    fetchAddons();
  };

  const handleDelete = async (item) => {
    if (!confirm(`Xóa dịch vụ "${item.name}"?`)) return;
    await fetch(`/api/admin/add-ons/${item.id}`, { method: 'DELETE' });
    fetchAddons();
  };

  const filtered =
    activeCategory === 'ALL'
      ? addons
      : addons.filter((a) => (a.category || '') === activeCategory);

  return (
    <div className="space-y-6 text-gray-900 font-inter">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 bg-stone-900 p-6 rounded-2xl border border-amber-500/30 shadow-xl text-white">
        <div>
          <span className="text-[10px] uppercase tracking-widest text-amber-400 font-bold block mb-1">
            Single Source of Truth • Giải trí, Photobooth & Hiệu ứng
          </span>
          <h2 className="text-xl sm:text-2xl font-playfair font-bold text-amber-300">
            Quản lý Dịch vụ Bổ sung ({addons.length} hạng mục)
          </h2>
          <p className="text-xs text-stone-300 mt-1">
            Đồng bộ trực tiếp ra Dự toán Chi phí, Brochure Online, Bản in Phụ huynh và Chatbot AI
          </p>
        </div>

        <button
          onClick={() => openModal()}
          className="bg-amber-500 text-stone-950 px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-1.5 hover:bg-amber-400 transition-colors shadow-md cursor-pointer shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          Thêm Dịch vụ mới
        </button>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2 bg-white p-3 rounded-2xl border border-gray-200 shadow-xs">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all ${
              activeCategory === cat
                ? 'bg-stone-900 text-amber-300 shadow-sm'
                : 'bg-gray-100 text-gray-700 hover:bg-amber-50'
            }`}
          >
            {cat === 'ALL' ? `Tất cả (${addons.length})` : cat}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-md overflow-x-auto">
        <table className="w-full text-left text-xs min-w-[780px]">
          <thead className="bg-gray-900 text-amber-200 border-b border-gray-800 uppercase tracking-wider">
            <tr>
              <th className="px-4 py-3.5 w-12 text-center">STT</th>
              <th className="px-4 py-3.5">Tên dịch vụ & Nhóm</th>
              <th className="px-4 py-3.5">Đơn giá niêm yết</th>
              <th className="px-4 py-3.5">Mô tả / Chính sách</th>
              <th className="px-4 py-3.5">Trạng thái</th>
              <th className="px-4 py-3.5 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-6 py-10 text-center text-gray-500">
                  Đang tải danh sách dịch vụ...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-10 text-center text-gray-500">
                  Không có dịch vụ nào trong nhóm này.
                </td>
              </tr>
            ) : (
              filtered.map((a, idx) => {
                const numericPrice = Number(a.price) || 0;
                const displayPrice =
                  a.priceLabel ||
                  (numericPrice > 0
                    ? `${fmt(numericPrice)} VNĐ / ${a.unit || 'lần'}`
                    : 'Liên hệ');

                return (
                  <tr key={a.id} className="hover:bg-amber-50/40 transition-colors">
                    <td className="px-4 py-3.5 text-center font-mono text-gray-500">
                      {a.displayOrder || idx + 1}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-bold text-gray-900 text-sm">{a.name}</div>
                      <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-amber-100 text-[#a66a3a] text-[10px] font-bold">
                        {a.category || 'Dịch vụ nâng cao'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-bold text-[#a66a3a] text-sm whitespace-nowrap">
                        {displayPrice}
                      </div>
                      {numericPrice > 0 && (
                        <div className="text-[11px] text-gray-400 font-mono">
                          {fmt(numericPrice)} đ / {a.unit || 'lần'}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-gray-700 max-w-xs">{a.description}</td>
                    <td className="px-4 py-3.5">
                      <button
                        onClick={() => toggleStatus(a)}
                        className={`px-3 py-1 text-[11px] rounded-full font-semibold flex items-center gap-1 border cursor-pointer ${
                          a.status === 'PUBLISHED'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-gray-100 text-gray-600 border-gray-200'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[13px]">
                          {a.status === 'PUBLISHED' ? 'public' : 'visibility_off'}
                        </span>
                        {a.status === 'PUBLISHED' ? 'Đã xuất bản' : 'Bản nháp'}
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-right space-x-3 whitespace-nowrap font-semibold">
                      <button
                        onClick={() => openModal(a)}
                        className="text-[#a66a3a] hover:underline cursor-pointer"
                      >
                        Sửa
                      </button>
                      <button
                        onClick={() => handleDelete(a)}
                        className="text-rose-600 hover:underline cursor-pointer"
                      >
                        Xóa
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Add / Edit */}
      {editingItem && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden text-xs"
          >
            <div className="bg-stone-900 text-white px-6 py-4 flex justify-between items-center">
              <h3 className="font-bold text-base text-amber-300">
                {editingItem.isNew ? 'Thêm Dịch Vụ Bổ Sung Mới' : `Chỉnh sửa: ${form.name}`}
              </h3>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="text-stone-400 hover:text-white cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block font-bold mb-1">Tên dịch vụ</label>
                <input
                  required
                  value={form.name || ''}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Nhóm dịch vụ</label>
                  <select
                    value={form.category || 'Giải trí nâng cao'}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  >
                    <option value="Giải trí nâng cao">Giải trí nâng cao</option>
                    <option value="Phụ kiện nâng cao">Phụ kiện nâng cao</option>
                    {form.category &&
                      form.category !== 'Giải trí nâng cao' &&
                      form.category !== 'Phụ kiện nâng cao' && (
                        <option value={form.category}>{form.category}</option>
                      )}
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">Đơn vị tính</label>
                  <input
                    value={form.unit || ''}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    placeholder="lần, người, máy, hộp..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Đơn giá (VNĐ — 0 nếu Liên hệ)</label>
                  <input
                    type="number"
                    value={form.price ?? 0}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Nhãn giá hiển thị</label>
                  <input
                    value={form.priceLabel || ''}
                    onChange={(e) => setForm({ ...form, priceLabel: e.target.value })}
                    placeholder="VD: 800.000 VNĐ / người"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Thứ tự hiển thị</label>
                  <input
                    type="number"
                    value={form.displayOrder ?? 1}
                    onChange={(e) => setForm({ ...form, displayOrder: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Trạng thái</label>
                  <select
                    value={form.status || 'PUBLISHED'}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  >
                    <option value="PUBLISHED">PUBLISHED</option>
                    <option value="DRAFT">DRAFT</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1">Mô tả chi tiết & Ưu đãi đi kèm</label>
                <textarea
                  rows={3}
                  value={form.description || ''}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                />
              </div>
            </div>

            <div className="p-4 border-t border-gray-200 flex justify-end gap-2 bg-gray-50">
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="px-4 py-2 rounded-lg border border-gray-300 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-lg bg-[#a66a3a] text-white font-bold cursor-pointer"
              >
                {saving ? 'Đang lưu...' : 'Lưu vào Database'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
