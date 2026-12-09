'use client';
import { useState, useEffect, useRef } from 'react';

// Cross-Platform Canvas Image Auto-Compressor & HEIC/PNG/JPEG Normalizer
function compressImageToJpeg(file, maxWidth = 1280, maxHeight = 1280, quality = 0.78) {
  return new Promise((resolve, reject) => {
    if (!file) return reject(new Error('Không có tệp nào được chọn'));

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > maxWidth || height > maxHeight) {
          if (width > height) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const jpegBase64 = canvas.toDataURL('image/jpeg', quality);
        resolve(jpegBase64);
      };
      img.onerror = () => {
        let res = e.target.result || '';
        if (typeof res === 'string' && res.startsWith('data:;base64,')) {
          res = res.replace('data:;base64,', 'data:image/jpeg;base64,');
        }
        resolve(res);
      };
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function VenueGalleryModal({ venue, isOpen, onClose, onSave }) {
  const [images, setImages] = useState(() => {
    try {
      return JSON.parse(venue?.images || '[]');
    } catch (e) {
      return [];
    }
  });
  const [newUrl, setNewUrl] = useState('');
  const [loadingDrive, setLoadingDrive] = useState(false);
  const [uploadingLocal, setUploadingLocal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savingText, setSavingText] = useState('');
  const [draggedIdx, setDraggedIdx] = useState(null);
  const [statusMsg, setStatusMsg] = useState('');
  const initialCountRef = useRef(0);

  useEffect(() => {
    if (isOpen && venue) {
      try {
        const parsed = JSON.parse(venue.images || '[]');
        const list = Array.isArray(parsed) ? parsed : [];
        setImages(list);
        initialCountRef.current = list.length;
      } catch (e) {
        setImages([]);
        initialCountRef.current = 0;
      }
      setStatusMsg('');
      setNewUrl('');
    }
  }, [venue, isOpen]);

  if (!isOpen || !venue) return null;

  const uploadInputId = `venue-local-upload-${venue.id}`;

  const handleLocalUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    setUploadingLocal(true);
    setStatusMsg('');

    try {
      const uploadedUrls = [];
      const folder = venue.slug || venue.id || 'venues';
      for (const file of files) {
        const dataUrl = await compressImageToJpeg(file);
        if (!dataUrl) continue;
        const res = await fetch('/api/admin/upload-image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dataUrl, folder }),
        });
        const data = await res.json();
        if (!res.ok || !data?.url) {
          throw new Error(data?.error || 'Upload Supabase Storage thất bại');
        }
        uploadedUrls.push(data.url);
      }

      const uniqueNew = uploadedUrls.filter((img) => !images.includes(img));
      if (uniqueNew.length > 0) {
        setImages((prev) => [...prev, ...uniqueNew]);
        setStatusMsg(`✅ Đã tải ${uniqueNew.length} ảnh lên Supabase Storage! Nhấn "Lưu Thay Đổi Thư Viện Ảnh" để lưu vào cơ sở dữ liệu.`);
      } else {
        setStatusMsg('⚠️ Các ảnh được chọn đã có trong danh sách.');
      }
    } catch (err) {
      console.error('Lỗi tải ảnh lên Supabase Storage:', err);
      alert(err.message || 'Không thể tải ảnh lên Supabase Storage. Vui lòng thử lại.');
    } finally {
      setUploadingLocal(false);
    }
  };

  const handleAddImage = async (e) => {
    e.preventDefault();
    if (!newUrl.trim()) return;

    setLoadingDrive(true);
    setStatusMsg('');

    try {
      const res = await fetch('/api/admin/drive-folder', {
        method: 'POST',
        headers: { 'Content-[#Type]': 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: newUrl.trim() })
      });

      const data = await res.json();

      if (data.success && data.images && data.images.length > 0) {
        // Filter out duplicate images
        const newImages = data.images.filter(img => !images.includes(img));
        setImages(prev => [...prev, ...newImages]);
        setNewUrl('');
        setStatusMsg(`✅ Đã thêm ${newImages.length} ảnh từ Google Drive thành công!`);
      } else {
        alert(data.error || 'Không tìm thấy ảnh trong liên kết Google Drive này');
      }
    } catch (err) {
      console.error(err);
      alert('Lỗi xử lý đường dẫn Google Drive');
    } finally {
      setLoadingDrive(false);
    }
  };

  const handleDeleteImage = (index) => {
    const confirmed = window.confirm(
      `Bạn có chắc muốn gỡ ảnh #${index + 1} khỏi thư viện hiển thị của ${venue.name}? (Ảnh gốc vẫn được bảo toàn trên Supabase Storage)`
    );
    if (!confirmed) return;
    setImages(images.filter((_, idx) => idx !== index));
  };

  // Drag and Drop handlers for reordering images
  const handleDragStart = (idx) => {
    setDraggedIdx(idx);
  };

  const handleDragOver = (e, targetIdx) => {
    e.preventDefault();
    if (draggedIdx === null || draggedIdx === targetIdx) return;
    
    // Swap items
    const updated = [...images];
    const draggedItem = updated[draggedIdx];
    updated.splice(draggedIdx, 1);
    updated.splice(targetIdx, 0, draggedItem);
    
    setDraggedIdx(targetIdx);
    setImages(updated);
  };

  const handleDragEnd = () => {
    setDraggedIdx(null);
  };

  const handleSave = async () => {
    const initialCount = initialCountRef.current;
    let confirmDeleteAll = false;
    let confirmBulkDelete = false;

    if (initialCount > 0 && images.length === 0) {
      const ok = window.confirm(
        `CẢNH BÁO: Bạn đang chuẩn bị xóa SẠCH toàn bộ ${initialCount} ảnh của ${venue.name}. Bạn có chắc chắn muốn tiếp tục?`
      );
      if (!ok) return;
      confirmDeleteAll = true;
    } else if (
      initialCount >= 4 &&
      initialCount - images.length >= 3 &&
      images.length < Math.ceil(initialCount / 2)
    ) {
      const ok = window.confirm(
        `CẢNH BÁO: Thư viện ảnh sẽ giảm mạnh từ ${initialCount} ảnh xuống còn ${images.length} ảnh. Bạn có chắc muốn lưu thay đổi này?`
      );
      if (!ok) return;
      confirmBulkDelete = true;
    }

    setSaving(true);
    setSavingText('Đang lưu...');
    try {
      // Split images into chunks <= 2MB each to stay safely under Vercel's 4.5MB payload limit
      const MAX_CHUNK_BYTES = 2 * 1024 * 1024;
      const batches = [];
      let currentBatch = [];
      let currentBytes = 0;

      for (const img of images) {
        const imgBytes = img.length + 10;
        if (currentBatch.length > 0 && currentBytes + imgBytes > MAX_CHUNK_BYTES) {
          batches.push(currentBatch);
          currentBatch = [img];
          currentBytes = imgBytes;
        } else {
          currentBatch.push(img);
          currentBytes += imgBytes;
        }
      }
      if (currentBatch.length > 0 || batches.length === 0) {
        batches.push(currentBatch);
      }

      for (let i = 0; i < batches.length; i++) {
        if (batches.length > 1) {
          setSavingText(`Đang lưu (${i + 1}/${batches.length})...`);
        }
        const isFirst = i === 0;
        const res = await fetch(`/api/admin/venues/${venue.id}`, {
          method: isFirst ? 'PUT' : 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(
            isFirst
              ? { images: JSON.stringify(batches[i]), confirmDeleteAll, confirmBulkDelete }
              : { appendImages: batches[i] }
          )
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          if (res.status === 413) {
            alert('Một ảnh có dung lượng quá lớn (vượt giới hạn 4.5MB). Vui lòng giảm kích thước ảnh trước khi tải lên.');
          } else {
            alert(errData.error || 'Cập nhật bộ ảnh thất bại');
          }
          return;
        }
      }

      onSave(images);
      onClose();
    } catch (err) {
      console.error(err);
      alert('Không thể kết nối đến máy chủ');
    } finally {
      setSaving(false);
      setSavingText('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in font-montserrat">
      <div className="bg-white border border-gray-200 w-full max-w-5xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Modal Header */}
        <div className="bg-gray-900 text-white p-6 flex justify-between items-center border-b border-gray-800">
          <div>
            <span className="text-xs uppercase tracking-widest text-[#e3a638] font-bold">Quản lý thư viện ảnh Admin</span>
            <h3 className="text-2xl font-playfair font-bold text-white mt-1">{venue.name}</h3>
            <span className="inline-flex items-center gap-1 mt-1.5 px-2.5 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 text-[11px] font-medium">
              🔒 Ảnh lưu vĩnh viễn trên Supabase Storage &amp; tự động sao lưu lịch sử DB
            </span>
          </div>
          <button 
            onClick={onClose}
            className="text-gray-400 hover:text-white w-8 h-8 rounded-full bg-white/10 flex items-center justify-center cursor-pointer"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-grow space-y-6">
          
          {/* Add Image Form & Local Upload */}
          <form onSubmit={handleAddImage} className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-3">
              <input 
                type="text" 
                value={newUrl}
                onChange={e => setNewUrl(e.target.value)}
                placeholder="Dán Link Thư Mục Google Drive (ví dụ: https://drive.google.com/drive/u/2/folders/1qIsFhCojImpIQ4RUYlL1wglvPLawMMiC)..." 
                className="flex-grow border border-gray-300 rounded-xl p-3 text-xs font-medium focus:border-[#e3a638] focus:outline-none shadow-inner"
              />
              <div className="flex gap-2 shrink-0">
                <button 
                  type="submit"
                  disabled={loadingDrive}
                  className="bg-gradient-to-r from-[#e3a638] to-[#a66a3a] text-white px-5 py-3 rounded-xl text-xs font-bold uppercase tracking-wider hover:opacity-90 transition-opacity cursor-pointer flex items-center gap-1.5 whitespace-nowrap shadow-md disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-base">add_photo_alternate</span>
                  {loadingDrive ? 'Đang Quét...' : 'Thêm Ảnh Drive'}
                </button>

                <label
                  htmlFor={uploadInputId}
                  className={`bg-gray-900 text-amber-300 hover:bg-black px-5 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shadow-md select-none ${
                    uploadingLocal ? 'opacity-50 pointer-events-none' : ''
                  }`}
                >
                  <span className="material-symbols-outlined text-base">
                    {uploadingLocal ? 'progress_activity' : 'upload_file'}
                  </span>
                  {uploadingLocal ? 'Đang Tải Lên Storage...' : 'Tải Ảnh Lên Supabase'}
                </label>
                <input
                  id={uploadInputId}
                  type="file"
                  multiple
                  accept="image/*,image/heic,image/heif,.heic,.heif"
                  onChange={handleLocalUpload}
                  className="hidden"
                />
              </div>
            </div>
            
            {statusMsg && (
              <p className="text-xs font-bold text-emerald-600 bg-emerald-50 p-2 rounded-lg border border-emerald-200">
                {statusMsg}
              </p>
            )}

            <p className="text-[11px] text-amber-800/80 font-light flex items-center gap-1">
              <span className="material-symbols-outlined text-sm text-[#e3a638]">info</span>
              Hỗ trợ dán <strong>Link Thư Mục Google Drive</strong>, link lẻ 1 ảnh, hoặc nhấn <strong>Tải Ảnh Từ Máy Tính</strong> (tự động nén &amp; chuyển chuẩn JPEG tương thích mọi thiết bị).
            </p>
          </form>

          {/* Photo Grid with Drag and Drop Reordering */}
          <div>
            <div className="flex justify-between items-center mb-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-gray-800 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-base text-[#e3a638]">drag_indicator</span>
                Danh sách ảnh hiện tại ({images.length} ảnh) - Kéo thả để đổi thứ tự
              </h4>
              <span className="text-[11px] text-gray-500 font-light">Giữ chuột và kéo vị trí ảnh để sắp xếp thứ tự hiển thị</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {images.map((imgUrl, idx) => (
                <div 
                  key={idx}
                  draggable
                  onDragStart={() => handleDragStart(idx)}
                  onDragOver={(e) => handleDragOver(e, idx)}
                  onDragEnd={handleDragEnd}
                  className={`group relative h-36 rounded-xl overflow-hidden border transition-all duration-200 cursor-grab active:cursor-grabbing ${
                    draggedIdx === idx 
                      ? 'ring-4 ring-[#e3a638] scale-105 z-10 opacity-75 shadow-2xl' 
                      : 'border-gray-200 shadow-md bg-gray-100 hover:border-[#e3a638]'
                  }`}
                >
                  <img 
                    src={imgUrl} 
                    alt={`Photo ${idx + 1}`} 
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 pointer-events-none" 
                    onError={(e) => {
                      e.target.src = '/images/hd-venues/tang-2-hd-1.jpg';
                    }}
                  />
                  
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col items-center justify-between p-2.5">
                    <span className="text-[9px] text-amber-300 font-bold bg-black/70 px-2 py-0.5 rounded-full flex items-center gap-1">
                      <span className="material-symbols-outlined text-[10px]">drag_pan</span> Kéo vị trí
                    </span>
                    <button
                      onClick={() => handleDeleteImage(idx)}
                      className="bg-red-600 text-white p-1.5 rounded-full hover:bg-red-700 transition-colors shadow-lg cursor-pointer"
                      title="Xóa ảnh này"
                    >
                      <span className="material-symbols-outlined text-sm">delete</span>
                    </button>
                  </div>

                  <span className="absolute bottom-2 left-2 bg-gray-900/90 text-amber-300 font-mono text-[10px] font-bold px-2 py-0.5 rounded-md border border-amber-400/30">
                    #{idx + 1}
                  </span>
                </div>
              ))}

              {images.length === 0 && (
                <div className="col-span-full py-12 text-center text-gray-500 text-xs font-light bg-gray-50 rounded-2xl border border-dashed border-gray-300">
                  Chưa có ảnh nào cho hội trường này. Hãy dán link thư mục Google Drive bên trên để tự động thêm toàn bộ ảnh.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="bg-gray-50 p-4 border-t border-gray-200 flex justify-between items-center">
          <span className="text-xs text-gray-500 font-light">
            Nhấn "Lưu Thay Đổi" để cập nhật ngay bộ ảnh đã sắp xếp lên website công khai
          </span>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl border border-gray-300 text-gray-700 text-xs font-semibold uppercase tracking-wider hover:bg-gray-100 transition-colors cursor-pointer"
            >
              Hủy
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#e3a638] to-[#a66a3a] text-white text-xs font-bold uppercase tracking-wider shadow-md hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
            >
              {saving ? (savingText || 'Đang lưu...') : 'Lưu Thay Đổi Thư Viện Ảnh'}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
