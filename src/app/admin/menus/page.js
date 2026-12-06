'use client';
import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';

function safeParseJson(str, fallback = []) {
  try {
    const parsed = typeof str === 'string' ? JSON.parse(str) : str;
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function AdminMenusContent() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') || 'SET_TIEC';

  const [activeSubTab, setActiveSubTab] = useState(initialTab);
  const [menus, setMenus] = useState([]);
  const [beverages, setBeverages] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal state for MenuCombo
  const [editingMenu, setEditingMenu] = useState(null);
  const [menuForm, setMenuForm] = useState({});
  const [dishesText, setDishesText] = useState('');
  const [savingMenu, setSavingMenu] = useState(false);

  // Modal state for BeverageItem
  const [editingBev, setEditingBev] = useState(null);
  const [bevForm, setBevForm] = useState({});
  const [savingBev, setSavingBev] = useState(false);

  async function loadAll() {
    setLoading(true);
    try {
      const [mRes, bRes] = await Promise.all([
        fetch('/api/admin/menus', { cache: 'no-store' }),
        fetch('/api/admin/beverages', { cache: 'no-store' })
      ]);
      if (mRes.ok) setMenus(await mRes.json());
      if (bRes.ok) setBeverages(await bRes.json());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    const t = searchParams.get('tab');
    if (t) setActiveSubTab(t);
  }, [searchParams]);

  const setMenusList = menus.filter((m) => m.category === 'SET_TIEC');
  const specialtyList = menus.filter((m) => m.category === 'CHUYEN_MON');
  const kidsList = menus.filter((m) => m.category === 'TRE_EM');
  const alacarteList = menus.filter((m) => m.category === 'ALACARTE');

  const drinksList = beverages.filter((b) => !b.isCorkageFee);
  const corkageList = beverages.filter((b) => b.isCorkageFee);

  // Open Menu Modal (Add or Edit)
  const openMenuModal = (item, category) => {
    const isNew = !item;
    const targetCat = item?.category || category || activeSubTab;
    setEditingMenu({ isNew, id: item?.id });
    setMenuForm({
      name: item?.name || '',
      category: targetCat,
      subtitle: item?.subtitle || '',
      estimatedPrice: item ? Number(item.estimatedPrice) : 0,
      priceLabel: item?.priceLabel || '',
      displayOrder: item?.displayOrder || menus.filter((m) => m.category === targetCat).length + 1,
      status: item?.status || 'PUBLISHED',
    });

    const parsedDishes = safeParseJson(item?.dishes, []);
    if (targetCat === 'SET_TIEC') {
      setDishesText(
        parsedDishes
          .map((d) => (typeof d === 'string' ? `Món chính | ${d}` : `${d.type || 'Món chính'} | ${d.name || ''}`))
          .join('\n')
      );
    } else if (targetCat === 'ALACARTE') {
      // Group format: [SUBTITLE] Tên nhóm \n món 1 \n món 2
      const lines = [];
      parsedDishes.forEach((grp) => {
        if (grp?.subTitle) {
          lines.push(`[NHÓM] ${grp.subTitle}`);
          (grp.dishes || []).forEach((d) => lines.push(d));
        }
      });
      setDishesText(lines.join('\n'));
    } else {
      setDishesText(parsedDishes.map((d) => (typeof d === 'string' ? d : d?.name || '')).join('\n'));
    }
  };

  const handleSaveMenu = async (e) => {
    e.preventDefault();
    setSavingMenu(true);
    try {
      const cat = menuForm.category;
      let dishesArr = [];
      const lines = dishesText.split('\n').map((s) => s.trim()).filter(Boolean);

      if (cat === 'SET_TIEC') {
        dishesArr = lines.map((line) => {
          const parts = line.split('|');
          if (parts.length >= 2) {
            return { type: parts[0].trim(), name: parts.slice(1).join('|').trim() };
          }
          return { type: 'Món chính', name: line };
        });
      } else if (cat === 'ALACARTE') {
        let currentGrp = null;
        lines.forEach((line) => {
          if (line.toUpperCase().startsWith('[NHÓM]')) {
            if (currentGrp) dishesArr.push(currentGrp);
            currentGrp = { subTitle: line.replace(/^\[NHÓM\]/i, '').trim(), dishes: [] };
          } else {
            if (!currentGrp) currentGrp = { subTitle: 'Danh sách món', dishes: [] };
            currentGrp.dishes.push(line);
          }
        });
        if (currentGrp) dishesArr.push(currentGrp);
      } else {
        dishesArr = lines;
      }

      const payload = {
        ...menuForm,
        estimatedPrice: Number(menuForm.estimatedPrice) || 0,
        displayOrder: Number(menuForm.displayOrder) || 0,
        dishes: dishesArr
      };

      const url = editingMenu.isNew ? '/api/admin/menus' : `/api/admin/menus/${editingMenu.id}`;
      const method = editingMenu.isNew ? 'POST' : 'PUT';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Không thể lưu thực đơn');
      setEditingMenu(null);
      loadAll();
    } catch (err) {
      alert(err.message);
    } finally {
      setSavingMenu(false);
    }
  };

  const handleDeleteMenu = async (id, name) => {
    if (!confirm(`Xóa "${name}" khỏi Database?`)) return;
    await fetch(`/api/admin/menus/${id}`, { method: 'DELETE' });
    loadAll();
  };

  // Beverage CRUD
  const openBevModal = (item, isCorkage = false) => {
    setEditingBev({ isNew: !item, id: item?.id });
    setBevForm({
      name: item?.name || '',
      category: item?.category || (isCorkage ? 'Phí mang vào' : 'Nước ngọt & Nước lọc'),
      price: item ? Number(item.price) : 0,
      unit: item?.unit || (isCorkage ? 'người' : 'lon'),
      priceLabel: item?.priceLabel || '',
      isCorkageFee: item ? Boolean(item.isCorkageFee) : isCorkage,
      displayOrder: item?.displayOrder || beverages.length + 1,
      status: item?.status || 'PUBLISHED',
    });
  };

  const handleSaveBev = async (e) => {
    e.preventDefault();
    setSavingBev(true);
    try {
      const priceNum = Number(bevForm.price) || 0;
      const autoLabel =
        bevForm.priceLabel?.trim() ||
        (priceNum > 0
          ? `${new Intl.NumberFormat('vi-VN').format(priceNum)}/${bevForm.unit || 'suất'}`
          : 'Liên hệ');

      const payload = {
        ...bevForm,
        price: priceNum,
        priceLabel: autoLabel,
        displayOrder: Number(bevForm.displayOrder) || 0,
      };
      const url = editingBev.isNew ? '/api/admin/beverages' : `/api/admin/beverages/${editingBev.id}`;
      const method = editingBev.isNew ? 'POST' : 'PUT';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Không thể lưu đồ uống');
      setEditingBev(null);
      loadAll();
    } catch (err) {
      alert(err.message);
    } finally {
      setSavingBev(false);
    }
  };

  const handleDeleteBev = async (id, name) => {
    if (!confirm(`Xóa đồ uống "${name}"?`)) return;
    await fetch(`/api/admin/beverages/${id}`, { method: 'DELETE' });
    loadAll();
  };

  return (
    <div className="space-y-6 font-inter text-gray-900">
      <div className="flex flex-col lg:flex-row justify-between lg:items-center gap-4 bg-stone-900 p-6 rounded-2xl border border-amber-500/30 shadow-xl text-white">
        <div>
          <span className="text-[10px] uppercase tracking-widest text-amber-400 font-bold block mb-1">
            Single Source of Truth • Ẩm thực & Đồ uống
          </span>
          <h2 className="text-xl sm:text-2xl font-playfair font-bold text-amber-300">
            Quản Lý Thực Đơn & Đồ Uống
          </h2>
          <p className="text-xs text-stone-300 mt-1">
            Mọi chỉnh sửa tại đây đồng bộ trực tiếp ra /thuc-don, /du-toan-chi-phi/menu, Brochure Online, Bản in Phụ huynh và Chatbot AI
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href="/admin/menus/table-designer"
            className="px-4 py-2.5 bg-gradient-to-r from-amber-500 to-amber-400 text-stone-950 font-bold text-xs rounded-xl hover:brightness-110 transition-all flex items-center gap-1.5 shadow-md"
          >
            <span className="material-symbols-outlined text-base">restaurant_menu</span>
            In Menu Tiệc Để Bàn
          </a>
          <a
            href="/thuc-don"
            target="_blank"
            rel="noreferrer"
            className="px-4 py-2.5 bg-stone-800 text-amber-300 border border-amber-500/40 text-xs font-semibold rounded-xl hover:bg-stone-700 transition-colors flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-base">open_in_new</span>
            Xem Trang Thực Đơn
          </a>
        </div>
      </div>

      {/* Sub Tabs */}
      <div className="flex flex-wrap gap-2 bg-gray-100 p-2 rounded-xl border border-gray-200">
        {[
          { id: 'SET_TIEC', label: `Set Menu Tiệc (${setMenusList.length} Set)` },
          { id: 'CHUYEN_MON', label: `Menu Chuyên Món (${specialtyList.length})` },
          { id: 'TRE_EM', label: `Combo Trẻ Em (${kidsList.length})` },
          { id: 'ALACARTE', label: `Menu A la carte (${alacarteList.length} Nhóm)` },
          { id: 'DO_UONG', label: `Đồ uống & Phí mang vào (${beverages.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveSubTab(tab.id)}
            className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer transition-all ${
              activeSubTab === tab.id
                ? 'bg-gray-900 text-amber-300 shadow-md'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <span className="material-symbols-outlined animate-spin text-4xl text-[#e3a638]">progress_activity</span>
        </div>
      ) : (
        <>
          {/* TAB 1: SET TIỆC */}
          {activeSubTab === 'SET_TIEC' && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button
                  onClick={() => openMenuModal(null, 'SET_TIEC')}
                  className="px-4 py-2.5 bg-gradient-to-r from-[#e3a638] to-[#a66a3a] text-white font-bold text-xs rounded-xl shadow-md hover:opacity-90 cursor-pointer"
                >
                  + Thêm Set Menu Mới
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {setMenusList.map((m) => {
                  const dishes = safeParseJson(m.dishes, []);
                  return (
                    <div key={m.id} className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs flex flex-col justify-between space-y-3">
                      <div>
                        <div className="flex justify-between items-start gap-2">
                          <div>
                            <span className="text-[10px] uppercase font-bold text-[#a66a3a]">
                              STT #{m.displayOrder} • {m.status}
                            </span>
                            <h3 className="font-bold text-gray-900 text-base">{m.name}</h3>
                          </div>
                          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full whitespace-nowrap">
                            {m.priceLabel || `${new Intl.NumberFormat('vi-VN').format(Number(m.estimatedPrice))}đ`}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                          {dishes.length} món • {new Intl.NumberFormat('vi-VN').format(Number(m.estimatedPrice) * 10)}đ/mâm 10
                        </p>
                        <ul className="mt-3 space-y-1 text-[11px] text-gray-700 border-t border-gray-100 pt-2 max-h-40 overflow-y-auto">
                          {dishes.map((d, idx) => (
                            <li key={idx}>
                              {idx + 1}. {typeof d === 'string' ? d : d.name}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="pt-3 border-t border-gray-100 flex justify-between items-center text-xs">
                        <button
                          onClick={() => openMenuModal(m, 'SET_TIEC')}
                          className="text-[#a66a3a] font-bold hover:underline cursor-pointer"
                        >
                          Chỉnh sửa
                        </button>
                        <button
                          onClick={() => handleDeleteMenu(m.id, m.name)}
                          className="text-rose-600 font-semibold hover:underline cursor-pointer"
                        >
                          Xóa
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: CHUYÊN MÓN */}
          {activeSubTab === 'CHUYEN_MON' && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button
                  onClick={() => openMenuModal(null, 'CHUYEN_MON')}
                  className="px-4 py-2.5 bg-gradient-to-r from-[#e3a638] to-[#a66a3a] text-white font-bold text-xs rounded-xl shadow-md cursor-pointer"
                >
                  + Thêm Menu Chuyên Món
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {specialtyList.map((sp) => {
                  const dishes = safeParseJson(sp.dishes, []);
                  return (
                    <div key={sp.id} className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs flex flex-col justify-between space-y-3">
                      <div>
                        <h3 className="font-bold text-gray-900 text-base">{sp.name}</h3>
                        <p className="text-xs text-amber-800 font-medium mt-0.5">{sp.subtitle}</p>
                        <ul className="mt-3 space-y-1 text-xs text-gray-700 border-t border-gray-100 pt-2">
                          {dishes.map((d, i) => (
                            <li key={i}>{typeof d === 'string' ? d : d.name}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="pt-3 border-t border-gray-100 flex justify-between text-xs">
                        <button onClick={() => openMenuModal(sp, 'CHUYEN_MON')} className="text-[#a66a3a] font-bold cursor-pointer">
                          Chỉnh sửa
                        </button>
                        <button onClick={() => handleDeleteMenu(sp.id, sp.name)} className="text-rose-600 font-semibold cursor-pointer">
                          Xóa
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: TRẺ EM */}
          {activeSubTab === 'TRE_EM' && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button
                  onClick={() => openMenuModal(null, 'TRE_EM')}
                  className="px-4 py-2.5 bg-gradient-to-r from-[#e3a638] to-[#a66a3a] text-white font-bold text-xs rounded-xl shadow-md cursor-pointer"
                >
                  + Thêm Combo Trẻ Em
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {kidsList.map((k) => {
                  const dishes = safeParseJson(k.dishes, []);
                  return (
                    <div key={k.id} className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs flex flex-col justify-between space-y-3">
                      <div>
                        <div className="flex justify-between items-start gap-2">
                          <div>
                            <h3 className="font-bold text-gray-900 text-base">{k.name}</h3>
                            <p className="text-xs text-gray-500">{k.subtitle}</p>
                          </div>
                          <span className="text-xs font-bold text-amber-800 bg-amber-100 px-2.5 py-1 rounded-full whitespace-nowrap">
                            {k.priceLabel}
                          </span>
                        </div>
                        <ul className="mt-3 space-y-1 text-xs text-gray-700 border-t border-gray-100 pt-2">
                          {dishes.map((d, i) => (
                            <li key={i}>• {typeof d === 'string' ? d : d.name}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="pt-3 border-t border-gray-100 flex justify-between text-xs">
                        <button onClick={() => openMenuModal(k, 'TRE_EM')} className="text-[#a66a3a] font-bold cursor-pointer">
                          Chỉnh sửa
                        </button>
                        <button onClick={() => handleDeleteMenu(k.id, k.name)} className="text-rose-600 font-semibold cursor-pointer">
                          Xóa
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 4: ALACARTE */}
          {activeSubTab === 'ALACARTE' && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button
                  onClick={() => openMenuModal(null, 'ALACARTE')}
                  className="px-4 py-2.5 bg-gradient-to-r from-[#e3a638] to-[#a66a3a] text-white font-bold text-xs rounded-xl shadow-md cursor-pointer"
                >
                  + Thêm Phần A la carte
                </button>
              </div>
              <div className="space-y-5">
                {alacarteList.map((sec) => {
                  const groups = safeParseJson(sec.dishes, []);
                  return (
                    <div key={sec.id} className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-4">
                      <div className="flex justify-between items-start gap-4 border-b border-gray-100 pb-3">
                        <div>
                          <h3 className="font-bold text-gray-900 text-lg">{sec.name}</h3>
                          <p className="text-xs text-gray-500">{sec.subtitle}</p>
                        </div>
                        <div className="flex gap-3 text-xs">
                          <button onClick={() => openMenuModal(sec, 'ALACARTE')} className="text-[#a66a3a] font-bold cursor-pointer">
                            Chỉnh sửa nhóm món
                          </button>
                          <button onClick={() => handleDeleteMenu(sec.id, sec.name)} className="text-rose-600 font-semibold cursor-pointer">
                            Xóa
                          </button>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {groups.map((g, gIdx) => (
                          <div key={gIdx} className="bg-stone-50 p-4 rounded-xl border border-gray-200">
                            <h4 className="font-bold text-xs uppercase text-[#a66a3a] mb-2">{g.subTitle} ({(g.dishes || []).length} món)</h4>
                            <p className="text-xs text-gray-700 leading-relaxed">
                              {(g.dishes || []).join(' • ')}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 5: ĐỒ UỐNG & PHÍ MANG VÀO (GỘP TỪ /admin/beverages) */}
          {activeSubTab === 'DO_UONG' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-gray-200 shadow-xs space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="font-bold text-gray-900 text-base">
                    Đồ Uống Bán Tại Nhà Hàng ({drinksList.length} loại)
                  </h3>
                  <button
                    onClick={() => openBevModal(null, false)}
                    className="px-3.5 py-2 bg-gray-900 text-amber-300 text-xs font-bold rounded-xl cursor-pointer"
                  >
                    + Thêm Đồ Uống
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gray-900 text-amber-200 uppercase font-semibold">
                      <tr>
                        <th className="p-3">Tên Đồ Uống</th>
                        <th className="p-3">Nhóm</th>
                        <th className="p-3 text-right">Đơn Giá</th>
                        <th className="p-3 text-right">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 font-medium">
                      {drinksList.map((d) => (
                        <tr key={d.id} className="hover:bg-gray-50">
                          <td className="p-3 text-gray-900 font-semibold">{d.name}</td>
                          <td className="p-3 text-gray-500">{d.category}</td>
                          <td className="p-3 text-right text-amber-800 font-bold">{d.priceLabel}</td>
                          <td className="p-3 text-right space-x-2">
                            <button onClick={() => openBevModal(d, false)} className="text-[#a66a3a] font-bold cursor-pointer">
                              Sửa
                            </button>
                            <button onClick={() => handleDeleteBev(d.id, d.name)} className="text-rose-600 cursor-pointer">
                              Xóa
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="lg:col-span-5 bg-gradient-to-b from-gray-900 to-black text-white p-6 rounded-2xl border border-amber-500/40 shadow-xl space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="font-bold text-[#e3a638] text-base">
                    Phí Mang Đồ Uống Vào ({corkageList.length} mục)
                  </h3>
                  <button
                    onClick={() => openBevModal(null, true)}
                    className="px-3 py-1.5 bg-[#e3a638] text-stone-950 text-xs font-bold rounded-lg cursor-pointer"
                  >
                    + Thêm Mức Phí
                  </button>
                </div>
                <table className="w-full text-left text-xs">
                  <thead className="bg-white/10 text-amber-300 font-semibold uppercase">
                    <tr>
                      <th className="p-3">Loại Đồ Uống</th>
                      <th className="p-3 text-right">Mức Phí</th>
                      <th className="p-3 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10 font-medium">
                    {corkageList.map((f) => (
                      <tr key={f.id} className="hover:bg-white/5">
                        <td className="p-3 text-gray-200">{f.name}</td>
                        <td className="p-3 text-right font-bold text-amber-300">{f.priceLabel}</td>
                        <td className="p-3 text-right space-x-2">
                          <button onClick={() => openBevModal(f, true)} className="text-amber-300 hover:underline cursor-pointer">
                            Sửa
                          </button>
                          <button onClick={() => handleDeleteBev(f.id, f.name)} className="text-rose-400 hover:underline cursor-pointer">
                            Xóa
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="p-3 rounded-xl bg-white/10 border border-amber-400/30 text-xs text-amber-100 font-light">
                  Ghi chú: Phí đã bao gồm đá lạnh, ly, cốc, nậm sứ, nhân viên phục vụ.
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Modal Edit/Create MenuCombo */}
      {editingMenu && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form onSubmit={handleSaveMenu} className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden text-xs">
            <div className="bg-stone-900 text-white px-6 py-4 flex justify-between items-center">
              <h3 className="font-bold text-base">
                {editingMenu.isNew ? 'Thêm Thực Đơn Mới' : `Chỉnh sửa: ${menuForm.name}`}
              </h3>
              <button type="button" onClick={() => setEditingMenu(null)} className="text-stone-400 hover:text-white cursor-pointer">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold mb-1">Tên thực đơn</label>
                  <input
                    required
                    value={menuForm.name || ''}
                    onChange={(e) => setMenuForm({ ...menuForm, name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Phân loại</label>
                  <select
                    value={menuForm.category || 'SET_TIEC'}
                    onChange={(e) => setMenuForm({ ...menuForm, category: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  >
                    <option value="SET_TIEC">SET_TIEC (Set Menu 10 khách)</option>
                    <option value="CHUYEN_MON">CHUYEN_MON (Đặc sản)</option>
                    <option value="TRE_EM">TRE_EM (Combo trẻ em)</option>
                    <option value="ALACARTE">ALACARTE (Chọn món)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">Đơn giá (VNĐ / khách hoặc suất)</label>
                  <input
                    type="number"
                    value={menuForm.estimatedPrice ?? 0}
                    onChange={(e) => setMenuForm({ ...menuForm, estimatedPrice: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Nhãn giá hiển thị</label>
                  <input
                    placeholder="VD: 320.000 VNĐ / 1 KHÁCH"
                    value={menuForm.priceLabel || ''}
                    onChange={(e) => setMenuForm({ ...menuForm, priceLabel: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Mô tả ngắn (SubTitle)</label>
                  <input
                    value={menuForm.subtitle || ''}
                    onChange={(e) => setMenuForm({ ...menuForm, subtitle: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold mb-1">Thứ tự</label>
                    <input
                      type="number"
                      value={menuForm.displayOrder ?? 1}
                      onChange={(e) => setMenuForm({ ...menuForm, displayOrder: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Trạng thái</label>
                    <select
                      value={menuForm.status || 'PUBLISHED'}
                      onChange={(e) => setMenuForm({ ...menuForm, status: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    >
                      <option value="PUBLISHED">PUBLISHED</option>
                      <option value="DRAFT">DRAFT</option>
                    </select>
                  </div>
                </div>
              </div>
              <div>
                <label className="block font-bold mb-1">
                  Danh sách món (mỗi dòng 1 món
                  {menuForm.category === 'SET_TIEC' ? ' — định dạng "Loại món | Tên món"' : ''}
                  {menuForm.category === 'ALACARTE' ? ' — dùng "[NHÓM] Tên nhóm" trước các món' : ''})
                </label>
                <textarea
                  rows={10}
                  value={dishesText}
                  onChange={(e) => setDishesText(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg font-mono"
                />
              </div>
            </div>
            <div className="p-4 border-t border-gray-200 flex justify-end gap-2 bg-gray-50">
              <button type="button" onClick={() => setEditingMenu(null)} className="px-4 py-2 rounded-lg border border-gray-300 cursor-pointer">
                Hủy
              </button>
              <button type="submit" disabled={savingMenu} className="px-5 py-2 rounded-lg bg-[#a66a3a] text-white font-bold cursor-pointer">
                {savingMenu ? 'Đang lưu...' : 'Lưu vào Database'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Edit/Create BeverageItem */}
      {editingBev && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form onSubmit={handleSaveBev} className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden text-xs">
            <div className="bg-stone-900 text-white px-6 py-4 flex justify-between items-center">
              <h3 className="font-bold text-base">
                {editingBev.isNew ? 'Thêm Đồ Uống / Phí Mang Vào' : `Sửa: ${bevForm.name}`}
              </h3>
              <button type="button" onClick={() => setEditingBev(null)} className="text-stone-400 hover:text-white cursor-pointer">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="p-6 space-y-3">
              <div>
                <label className="block font-bold mb-1">Tên đồ uống / loại phí</label>
                <input
                  required
                  value={bevForm.name || ''}
                  onChange={(e) => setBevForm({ ...bevForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Danh mục</label>
                  <input
                    value={bevForm.category || ''}
                    onChange={(e) => setBevForm({ ...bevForm, category: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Đơn vị (lon, chai, lít, người)</label>
                  <input
                    value={bevForm.unit || ''}
                    onChange={(e) => setBevForm({ ...bevForm, unit: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Đơn giá (VNĐ)</label>
                  <input
                    type="number"
                    value={bevForm.price ?? 0}
                    onChange={(e) => setBevForm({ ...bevForm, price: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Nhãn giá hiển thị</label>
                  <input
                    placeholder="VD: 15.000/lon"
                    value={bevForm.priceLabel || ''}
                    onChange={(e) => setBevForm({ ...bevForm, priceLabel: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 pt-1 font-semibold">
                <input
                  type="checkbox"
                  checked={Boolean(bevForm.isCorkageFee)}
                  onChange={(e) => setBevForm({ ...bevForm, isCorkageFee: e.target.checked })}
                />
                <span>Là Phí Mang Đồ Uống Vào Nhà Hàng</span>
              </label>
            </div>
            <div className="p-4 border-t border-gray-200 flex justify-end gap-2 bg-gray-50">
              <button type="button" onClick={() => setEditingBev(null)} className="px-4 py-2 rounded-lg border border-gray-300 cursor-pointer">
                Hủy
              </button>
              <button type="submit" disabled={savingBev} className="px-5 py-2 rounded-lg bg-[#a66a3a] text-white font-bold cursor-pointer">
                {savingBev ? 'Đang lưu...' : 'Lưu'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default function AdminMenusPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-gray-500">Đang tải...</div>}>
      <AdminMenusContent />
    </Suspense>
  );
}
