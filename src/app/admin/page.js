import prisma from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { redirect } from 'next/navigation';
import Link from 'next/link';

export default async function AdminDashboard() {
  const session = await getServerSession(authOptions);
  
  if (!session) {
    redirect('/admin/login');
  }

  // Fetch real stats
  const totalLeads = await prisma.lead.count();
  const newLeads = await prisma.lead.count({
    where: { leadStatus: 'NEW' }
  });
  const totalVenues = await prisma.venue.count();
  const totalPackages = await prisma.servicePackage.count();

  const recentLeads = await prisma.lead.findMany({
    take: 5,
    orderBy: { createdAt: 'desc' }
  });

  return (
    <div className="space-y-8 text-gray-900">
      <div className="bg-stone-900 border border-amber-500/30 p-6 rounded-2xl shadow-xl text-white flex items-center justify-between">
        <div>
          <span className="text-[10px] uppercase tracking-widest text-amber-400 font-bold block mb-1">
            Golden Palace Management
          </span>
          <h2 className="text-xl sm:text-2xl font-playfair font-bold text-amber-300">
            Bảng Điều Khiển Tổng Quan
          </h2>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-xl border border-gray-200 flex flex-col shadow-sm">
          <div className="flex justify-between items-start mb-4">
            <div className="w-12 h-12 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600">
              <span className="material-symbols-outlined">group</span>
            </div>
            <span className="text-sm font-semibold text-gray-500">Tổng Leads</span>
          </div>
          <p className="text-3xl font-bold text-gray-900">{totalLeads}</p>
        </div>
        
        <div className="bg-white p-6 rounded-xl border border-amber-400 flex flex-col relative overflow-hidden shadow-sm">
          <div className="absolute top-0 right-0 w-24 h-24 bg-amber-400/10 rounded-full -mr-8 -mt-8"></div>
          <div className="flex justify-between items-start mb-4 relative z-10">
            <div className="w-12 h-12 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
              <span className="material-symbols-outlined">fiber_new</span>
            </div>
            <span className="text-sm font-semibold text-amber-700">Leads Mới</span>
          </div>
          <p className="text-3xl font-bold text-[#a66a3a] relative z-10">{newLeads}</p>
        </div>
        
        <div className="bg-white p-6 rounded-xl border border-gray-200 flex flex-col shadow-sm">
          <div className="flex justify-between items-start mb-4">
            <div className="w-12 h-12 rounded-lg bg-purple-50 flex items-center justify-center text-purple-600">
              <span className="material-symbols-outlined">apartment</span>
            </div>
            <span className="text-sm font-semibold text-gray-500">Hội trường</span>
          </div>
          <p className="text-3xl font-bold text-gray-900">{totalVenues}</p>
        </div>

        <div className="bg-white p-6 rounded-xl border border-gray-200 flex flex-col shadow-sm">
          <div className="flex justify-between items-start mb-4">
            <div className="w-12 h-12 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600">
              <span className="material-symbols-outlined">card_giftcard</span>
            </div>
            <span className="text-sm font-semibold text-gray-500">Gói dịch vụ</span>
          </div>
          <p className="text-3xl font-bold text-gray-900">{totalPackages}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
        <div className="p-6 border-b border-gray-200 flex justify-between items-center bg-gray-50">
          <h2 className="font-bold text-gray-900 text-base">Khách hàng mới nhất</h2>
          <Link href="/admin/leads">
            <button className="text-[#a66a3a] font-bold text-xs hover:underline flex items-center gap-1 cursor-pointer">
              Xem tất cả <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
            </button>
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-900 text-amber-200 text-xs uppercase tracking-wider">
              <tr>
                <th className="px-6 py-4 font-semibold">Mã KH</th>
                <th className="px-6 py-4 font-semibold">Khách hàng</th>
                <th className="px-6 py-4 font-semibold">Số điện thoại</th>
                <th className="px-6 py-4 font-semibold">Trạng thái</th>
                <th className="px-6 py-4 font-semibold">Ngày tạo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {recentLeads.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-6 py-8 text-center text-gray-500">
                    Chưa có khách hàng nào.
                  </td>
                </tr>
              ) : (
                recentLeads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-amber-50/40 transition-colors">
                    <td className="px-6 py-4 font-bold text-[#a66a3a]">{lead.code}</td>
                    <td className="px-6 py-4 text-gray-900 font-medium">{lead.name}</td>
                    <td className="px-6 py-4 text-gray-600">{lead.phone}</td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 text-xs rounded-full font-semibold ${
                        lead.leadStatus === 'NEW' ? 'bg-blue-100 text-blue-700' :
                        lead.leadStatus === 'CONTACTED' ? 'bg-amber-100 text-amber-700' :
                        'bg-gray-100 text-gray-700'
                      }`}>
                        {lead.leadStatus}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-gray-600">
                      {new Date(lead.createdAt).toLocaleDateString('vi-VN')}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
