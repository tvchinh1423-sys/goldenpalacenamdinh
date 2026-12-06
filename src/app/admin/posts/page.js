'use client';
import { useState, useEffect } from 'react';

function slugifyVN(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// Chuẩn nén ảnh cross-platform về < 1600px JPEG để tránh vượt Payload Limit 4.5MB trên Vercel
async function compressImageToJpeg(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 1200;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = reject;
      img.src = ev.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function AdminPostsPage() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingPost, setEditingPost] = useState(null);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);

  async function fetchPosts() {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/posts', { cache: 'no-store' });
      if (res.ok) setPosts(await res.json());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchPosts();
  }, []);

  const openModal = (post = null) => {
    setEditingPost({ isNew: !post, id: post?.id });
    setForm({
      title: post?.title || '',
      slug: post?.slug || '',
      category: post?.category || 'Cẩm nang cưới',
      type: post?.type || 'NEWS',
      excerpt: post?.excerpt || '',
      image: post?.image || '/images/hd-venues/tang-2-hd-15.jpg',
      metaTitle: post?.metaTitle || '',
      metaDescription: post?.metaDescription || '',
      author: post?.author || 'Golden Palace Nam Định',
      content: post?.content || '',
      published: post ? Boolean(post.published) : true,
    });
  };

  const handleTitleChange = (val) => {
    setForm((prev) => ({
      ...prev,
      title: val,
      slug: editingPost?.isNew ? slugifyVN(val) : prev.slug,
      metaTitle: prev.metaTitle || val,
    }));
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToJpeg(file);
      setForm((prev) => ({ ...prev, image: compressed }));
    } catch {
      alert('Không xử lý được ảnh đã chọn.');
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editingPost.isNew ? '/api/admin/posts' : `/api/admin/posts/${editingPost.id}`;
      const method = editingPost.isNew ? 'POST' : 'PUT';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Không thể lưu bài viết');
      }
      setEditingPost(null);
      fetchPosts();
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublished = async (post) => {
    await fetch(`/api/admin/posts/${post.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ published: !post.published })
    });
    fetchPosts();
  };

  const handleDelete = async (post) => {
    if (!confirm(`Xóa bài viết "${post.title}"?`)) return;
    await fetch(`/api/admin/posts/${post.id}`, { method: 'DELETE' });
    fetchPosts();
  };

  const filtered = posts.filter((p) => {
    const q = searchTerm.toLowerCase();
    return (
      p.title.toLowerCase().includes(q) ||
      (p.category || '').toLowerCase().includes(q) ||
      p.slug.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6 font-inter text-gray-900">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 bg-stone-900 p-6 rounded-2xl border border-amber-500/30 shadow-xl text-white">
        <div>
          <span className="text-[10px] uppercase tracking-widest text-amber-400 font-bold block mb-1">
            Content & SEO / GEO Marketing
          </span>
          <h2 className="text-xl sm:text-2xl font-playfair font-bold text-amber-300">
            Quản Lý Bài Viết & Ưu Đãi (Chuẩn SEO / GEO)
          </h2>
          <p className="text-xs text-stone-300 mt-1">
            Tự động nhúng Schema.org Article và đồng bộ ra trang /cam-nang & /sitemap.xml
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <a
            href="/cam-nang"
            target="_blank"
            rel="noreferrer"
            className="px-4 py-2.5 bg-stone-800 text-amber-300 border border-amber-500/40 text-xs font-semibold rounded-xl hover:bg-stone-700 flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-sm">open_in_new</span>
            Xem Trang Cẩm Nang
          </a>
          <button
            onClick={() => openModal()}
            className="bg-gradient-to-r from-[#e3a638] to-[#a66a3a] text-white px-4 py-2.5 rounded-xl shadow-md hover:opacity-90 font-bold text-xs cursor-pointer"
          >
            + Viết bài mới
          </button>
        </div>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-gray-200 flex items-center gap-3">
        <span className="material-symbols-outlined text-gray-400">search</span>
        <input
          type="text"
          placeholder="Tìm theo tiêu đề, chuyên mục hoặc slug..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full text-xs focus:outline-none"
        />
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200 text-xs">
          <thead className="bg-gray-900 text-amber-200 uppercase tracking-wider">
            <tr>
              <th className="px-5 py-3.5 text-left">Bài viết</th>
              <th className="px-5 py-3.5 text-left">Chuyên mục</th>
              <th className="px-5 py-3.5 text-left">Ngày tạo</th>
              <th className="px-5 py-3.5 text-left">Trạng thái</th>
              <th className="px-5 py-3.5 text-right">Hành động</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-6 py-10 text-center text-gray-500">
                  Đang tải dữ liệu...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-10 text-center text-gray-500">
                  Chưa có bài viết nào.
                </td>
              </tr>
            ) : (
              filtered.map((post) => (
                <tr key={post.id} className="hover:bg-amber-50/30">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      {post.image && (
                        <img src={post.image} alt={post.title} className="w-12 h-10 object-cover rounded-lg border border-gray-200 shrink-0" />
                      )}
                      <div>
                        <div className="font-bold text-gray-900 text-sm">{post.title}</div>
                        <div className="text-[11px] text-gray-500 font-mono">/cam-nang/{post.slug}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <span className="px-2.5 py-1 bg-amber-50 text-[#a66a3a] rounded-full font-semibold">
                      {post.category}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-gray-500">
                    {new Date(post.createdAt).toLocaleDateString('vi-VN')}
                  </td>
                  <td className="px-5 py-4">
                    <button
                      onClick={() => handleTogglePublished(post)}
                      className={`px-2.5 py-1 rounded-full font-semibold cursor-pointer ${
                        post.published
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                    >
                      {post.published ? 'Công khai' : 'Bản nháp'}
                    </button>
                  </td>
                  <td className="px-5 py-4 text-right font-semibold space-x-3 whitespace-nowrap">
                    <a
                      href={`/cam-nang/${post.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-gray-600 hover:text-gray-900"
                    >
                      Xem
                    </a>
                    <button onClick={() => openModal(post)} className="text-[#a66a3a] hover:underline cursor-pointer">
                      Sửa
                    </button>
                    <button onClick={() => handleDelete(post)} className="text-rose-600 hover:underline cursor-pointer">
                      Xóa
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {editingPost && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-6">
          <form onSubmit={handleSave} className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden text-xs">
            <div className="bg-stone-900 text-white px-6 py-4 flex justify-between items-center">
              <h3 className="font-bold text-base">
                {editingPost.isNew ? 'Soạn Bài Viết Chuẩn SEO / GEO Mới' : `Chỉnh Sửa: ${form.title}`}
              </h3>
              <button type="button" onClick={() => setEditingPost(null)} className="text-stone-400 hover:text-white cursor-pointer">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block font-bold mb-1">Tiêu đề bài viết (H1)</label>
                  <input
                    required
                    value={form.title || ''}
                    onChange={(e) => handleTitleChange(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Slug URL (/cam-nang/...)</label>
                  <input
                    required
                    value={form.slug || ''}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg font-mono"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold mb-1">Chuyên mục</label>
                    <select
                      value={form.category || 'Cẩm nang cưới'}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    >
                      <option value="Cẩm nang cưới">Cẩm nang cưới</option>
                      <option value="Kinh nghiệm cưới">Kinh nghiệm cưới</option>
                      <option value="Ưu đãi & Sự kiện">Ưu đãi & Sự kiện</option>
                      <option value="Ẩm thực tiệc">Ẩm thực tiệc</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Loại tin</label>
                    <select
                      value={form.type || 'NEWS'}
                      onChange={(e) => setForm({ ...form, type: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    >
                      <option value="NEWS">Tin tức / Cẩm nang</option>
                      <option value="PROMOTION">Ưu đãi</option>
                    </select>
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold mb-1">Ảnh đại diện (URL hoặc tải ảnh từ máy)</label>
                  <div className="flex flex-wrap gap-2 items-center">
                    <input
                      value={form.image || ''}
                      onChange={(e) => setForm({ ...form, image: e.target.value })}
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg"
                      placeholder="/images/hd-venues/tang-2-hd-15.jpg"
                    />
                    <label
                      htmlFor="post-image-upload"
                      className="px-4 py-2 bg-stone-900 text-amber-300 rounded-lg font-bold cursor-pointer hover:bg-black"
                    >
                      Tải ảnh lên
                    </label>
                    <input
                      id="post-image-upload"
                      type="file"
                      accept="image/*,image/heic,image/heif,.heic,.heif"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold mb-1">Tóm tắt ngắn (Excerpt)</label>
                  <textarea
                    rows={2}
                    value={form.excerpt || ''}
                    onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>

                {/* SEO / GEO Box */}
                <div className="sm:col-span-2 bg-amber-50/70 p-4 rounded-xl border border-amber-200 space-y-3">
                  <div className="font-bold text-[#a66a3a] uppercase text-[11px]">
                    Tối Ưu SEO / GEO (Tự động nhúng Schema Article)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold mb-1">
                        Meta Title ({(form.metaTitle || '').length}/60)
                      </label>
                      <input
                        value={form.metaTitle || ''}
                        onChange={(e) => setForm({ ...form, metaTitle: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">Tác giả</label>
                      <input
                        value={form.author || 'Golden Palace Nam Định'}
                        onChange={(e) => setForm({ ...form, author: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-bold mb-1">
                      Meta Description ({(form.metaDescription || '').length}/160)
                    </label>
                    <textarea
                      rows={2}
                      value={form.metaDescription || ''}
                      onChange={(e) => setForm({ ...form, metaDescription: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white"
                    />
                  </div>
                  <div className="bg-white p-3 rounded-lg border border-gray-200 space-y-0.5">
                    <div className="text-[11px] text-emerald-700 font-mono">
                      goldenpalacenamdinh.com/cam-nang/{form.slug || 'duong-dan-bai-viet'}
                    </div>
                    <div className="text-sm text-blue-700 font-semibold truncate">
                      {form.metaTitle || form.title || 'Tiêu đề hiển thị trên Google'}
                    </div>
                    <div className="text-[11px] text-gray-600 line-clamp-2">
                      {form.metaDescription || form.excerpt || 'Mô tả bài viết hiển thị trên công cụ tìm kiếm & AI Search...'}
                    </div>
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold mb-1">
                    Nội dung chi tiết (Hỗ trợ Markdown cơ bản: ## Tiêu đề mục, - Gạch đầu dòng, **In đậm**, [Link](/url))
                  </label>
                  <textarea
                    required
                    rows={10}
                    value={form.content || ''}
                    onChange={(e) => setForm({ ...form, content: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg font-mono leading-relaxed"
                  />
                </div>

                <label className="flex items-center gap-2 font-bold text-gray-800">
                  <input
                    type="checkbox"
                    checked={Boolean(form.published)}
                    onChange={(e) => setForm({ ...form, published: e.target.checked })}
                  />
                  <span>Xuất bản công khai trên /cam-nang</span>
                </label>
              </div>
            </div>

            <div className="p-4 border-t border-gray-200 flex justify-end gap-2 bg-gray-50">
              <button type="button" onClick={() => setEditingPost(null)} className="px-4 py-2 rounded-lg border border-gray-300 cursor-pointer">
                Hủy
              </button>
              <button type="submit" disabled={saving} className="px-6 py-2 rounded-lg bg-[#a66a3a] text-white font-bold cursor-pointer">
                {saving ? 'Đang lưu...' : 'Lưu bài viết'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
