import prisma from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';

export default async function AddOnsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect('/admin/login');

  const addons = await prisma.addOnService.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      pricings: true
    }
  });

  async function toggleStatus(formData) {
    'use server';
    const id = formData.get('id');
    const currentStatus = formData.get('status');
    await prisma.addOnService.update({
      where: { id },
      data: { status: currentStatus === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED' }
    });
    revalidatePath('/admin/addons');
  }

  const formatCurrency = (val) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(val));

  return (
    <div className="space-y-6 text-gray-900">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 bg-stone-900 p-6 rounded-2xl border border-amber-500/30 shadow-xl text-white">
        <div>
          <span className="text-[10px] uppercase tracking-widest text-amber-400 font-bold block mb-1">
            Giải trí & Phụ kiện nâng cao
          </span>
          <h2 className="text-xl sm:text-2xl font-playfair font-bold text-amber-300">
            Quản lý Dịch vụ bổ sung
          </h2>
        </div>
        <button className="bg-amber-500 text-stone-950 px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 hover:bg-amber-400 transition-colors shadow-sm">
          <span className="material-symbols-outlined text-[18px]">add</span>
          Thêm Dịch vụ
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-md overflow-hidden">
        <table className="w-full text-left text-sm text-gray-900">
          <thead className="bg-gray-900 text-amber-200 border-b border-gray-800 text-xs uppercase tracking-wider">
            <tr>
              <th className="px-6 py-4 font-label-md font-semibold w-16">Ảnh</th>
              <th className="px-6 py-4 font-label-md font-semibold">Tên dịch vụ</th>
              <th className="px-6 py-4 font-label-md font-semibold">Mức giá</th>
              <th className="px-6 py-4 font-label-md font-semibold">Trạng thái</th>
              <th className="px-6 py-4 font-label-md font-semibold text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/20">
            {addons.map(a => {
              const images = JSON.parse(a.images || '[]');
              const thumbnail = images[0] || 'https://via.placeholder.com/150';
              return (
                <tr key={a.id} className="hover:bg-surface-variant/30 transition-colors">
                  <td className="px-6 py-4">
                    <img src={thumbnail} alt={a.name} className="w-12 h-12 rounded object-cover border border-outline-variant/30" />
                  </td>
                  <td className="px-6 py-4 font-bold text-on-surface">{a.name}</td>
                  <td className="px-6 py-4 text-on-surface-variant">
                    {a.pricings.length > 0 
                      ? `${a.pricings.length} mức giá (Từ ${formatCurrency(a.pricings[0].price)})` 
                      : 'Chưa cài đặt giá'}
                  </td>
                  <td className="px-6 py-4">
                    <form action={toggleStatus}>
                      <input type="hidden" name="id" value={a.id} />
                      <input type="hidden" name="status" value={a.status} />
                      <button type="submit" className={`px-3 py-1 text-xs rounded-full font-label-md flex items-center gap-1 border ${
                        a.status === 'PUBLISHED' 
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100' 
                          : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'
                      }`}>
                        <span className="material-symbols-outlined text-[14px]">
                          {a.status === 'PUBLISHED' ? 'public' : 'visibility_off'}
                        </span>
                        {a.status === 'PUBLISHED' ? 'Đã xuất bản' : 'Bản nháp'}
                      </button>
                    </form>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button className="text-primary hover:text-primary-container p-2 rounded-full hover:bg-primary/10 transition-colors tooltip" title="Chỉnh sửa">
                      <span className="material-symbols-outlined">edit</span>
                    </button>
                  </td>
                </tr>
              );
            })}
            {addons.length === 0 && (
              <tr>
                <td colSpan="5" className="px-6 py-10 text-center text-on-surface-variant">Không có dữ liệu</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
