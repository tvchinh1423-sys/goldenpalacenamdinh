'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { SessionProvider, signOut, useSession } from 'next-auth/react';
import { useEffect, useState } from 'react';

function AdminLayoutContent({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, status } = useSession();
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const isMember = session?.user?.role === 'MEMBER';
  const isStaff = session?.user?.role === 'STAFF';
  const isPrintStudio = pathname?.startsWith('/admin/print-brochure');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(Boolean(isPrintStudio));

  useEffect(() => {
    setIsSidebarCollapsed(Boolean(isPrintStudio));
  }, [isPrintStudio]);

  // Route protection for MEMBER role
  useEffect(() => {
    if (status === 'authenticated') {
      if (isMember && pathname !== '/admin/personalize' && !pathname.startsWith('/admin/menus/table-designer')) {
        router.replace('/admin/personalize');
      } else if (isStaff && !pathname.startsWith('/admin/leads') && !pathname.startsWith('/admin/personalize') && !pathname.startsWith('/admin/menus/table-designer') && !pathname.startsWith('/admin/print-brochure')) {
        router.replace('/admin/leads');
      }
    }
  }, [status, isMember, isStaff, pathname, router]);

  // Close mobile sidebar whenever pathname changes
  useEffect(() => {
    setIsMobileOpen(false);
  }, [pathname]);

  const allNavItems = [
    { name: 'Bảng điều khiển', href: '/admin', icon: 'dashboard' },
    { name: 'Ấn phẩm', href: '/admin/print-brochure', icon: 'design_services', featured: true },
    { name: 'Quản lý Khách hàng', href: '/admin/leads', icon: 'group' },
    { name: 'Huấn Luyện AI Chat', href: '/admin/ai-training', icon: 'psychology' },
    { name: 'Hội trường & Gói cố định', href: '/admin/venues', icon: 'apartment' },
    { name: 'Dịch vụ Bổ sung', href: '/admin/addons', icon: 'extension' },
    { name: 'Thực đơn & Đồ uống', href: '/admin/menus', icon: 'menu_book' },
    { name: 'Bài viết & Ưu đãi', href: '/admin/posts', icon: 'article' },
    { name: 'Kỹ Thuật & Cá Nhân Hóa', href: '/admin/personalize', icon: 'auto_awesome' },
    { name: 'Quản Lý Tài Khoản', href: '/admin/users', icon: 'manage_accounts' },
  ];

  // Role-based sidebar menu items
  let navItems = allNavItems;
  if (isMember) {
    navItems = [
      { name: 'Kỹ Thuật & Cá Nhân Hóa', href: '/admin/personalize', icon: 'auto_awesome' }
    ];
  } else if (isStaff) {
    navItems = [
      { name: 'Ấn phẩm', href: '/admin/print-brochure', icon: 'design_services', featured: true },
      { name: 'Quản lý Khách hàng', href: '/admin/leads', icon: 'group' },
      { name: 'Kỹ Thuật & Cá Nhân Hóa', href: '/admin/personalize', icon: 'auto_awesome' }
    ];
  }

  // Header Title & Badge
  let brandTitle = 'GP ADMIN';
  let roleLabel = session?.user?.email || 'admin@goldenpalacenamdinh.com';
  let avatarInitial = 'A';

  if (isMember) {
    brandTitle = 'GP KĨ THUẬT';
    roleLabel = 'Tài khoản Kỹ Thuật';
    avatarInitial = 'KT';
  } else if (isStaff) {
    brandTitle = 'GP LỄ TÂN / SALE';
    roleLabel = 'Tài khoản Lễ Tân / Sale';
    avatarInitial = 'LT';
  }

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 flex flex-col lg:flex-row font-inter print:block print:min-h-0 print:h-auto print:m-0 print:p-0 print:bg-white print:text-black">
      
      {/* Mobile Drawer Overlay Backdrop */}
      {isMobileOpen && (
        <div 
          onClick={() => setIsMobileOpen(false)} 
          className="fixed inset-0 z-40 bg-black/80 backdrop-blur-xs lg:hidden transition-opacity print:hidden"
        />
      )}

      {/* Sidebar (Responsive Overlay Drawer on Mobile, Fixed/Collapsible Sidebar on Desktop) */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-72 bg-stone-900 border-r border-stone-800 flex flex-col transition-all duration-200 transform shadow-2xl
        lg:static lg:translate-x-0 shrink-0 print:hidden
        ${isSidebarCollapsed ? 'lg:w-16' : 'lg:w-64'}
        ${isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        <div className={`${isPrintStudio ? 'h-12' : 'h-16'} flex items-center ${isSidebarCollapsed ? 'lg:justify-center lg:px-2' : 'justify-between px-6'} border-b border-stone-800 bg-stone-950 transition-all`}>
          <span className="font-bold text-lg text-amber-400 font-playfair tracking-wider whitespace-nowrap">
            {isSidebarCollapsed ? (
              <>
                <span className="lg:hidden">{brandTitle}</span>
                <span className="hidden lg:inline">GP</span>
              </>
            ) : brandTitle}
          </span>
          <button 
            onClick={() => setIsMobileOpen(false)}
            className="lg:hidden text-stone-400 hover:text-white p-1"
          >
            <span className="material-symbols-outlined text-xl">close</span>
          </button>
        </div>

        <nav className={`flex-1 ${isSidebarCollapsed ? 'lg:p-2' : 'p-3'} p-3 space-y-1.5 overflow-y-auto`}>
          {navItems.map(item => {
            const isActive = pathname === item.href || (item.href !== '/admin' && pathname.startsWith(item.href));
            return (
              <Link 
                key={item.name}
                href={item.href}
                title={item.name}
                className={`flex items-center gap-3 ${isSidebarCollapsed ? 'lg:justify-center lg:px-0 lg:py-2.5' : ''} px-3.5 py-3 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                  isActive 
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30 shadow-md font-bold' 
                    : item.featured
                    ? 'bg-gradient-to-r from-amber-500/15 to-amber-600/5 text-amber-200 border border-amber-500/25 hover:bg-amber-500/25 font-bold'
                    : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                }`}
              >
                <span className="material-symbols-outlined text-lg shrink-0">{item.icon}</span>
                <span className={isSidebarCollapsed ? 'lg:hidden' : 'truncate'}>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        <div className={`${isSidebarCollapsed ? 'lg:p-2' : 'p-4'} p-4 border-t border-stone-800 bg-stone-950`}>
          <button 
            onClick={() => signOut({ callbackUrl: '/admin/login' })}
            title="Đăng xuất"
            className={`w-full flex items-center gap-2.5 ${isSidebarCollapsed ? 'lg:justify-center lg:px-0' : 'px-3.5'} py-2.5 rounded-xl text-xs font-bold text-rose-400 hover:bg-rose-500/10 border border-rose-500/20 transition-colors cursor-pointer whitespace-nowrap`}
          >
            <span className="material-symbols-outlined text-lg shrink-0">logout</span>
            <span className={isSidebarCollapsed ? 'lg:hidden' : ''}>Đăng xuất</span>
          </button>
        </div>
      </aside>

      {/* Main Content Viewport */}
      <main className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden bg-stone-950 print:min-h-0 print:h-auto print:m-0 print:p-0 print:overflow-visible print:bg-white print:block">
        
        {/* Topbar */}
        <header className={`${isPrintStudio ? 'h-12' : 'h-16'} bg-stone-900 border-b border-stone-800 flex items-center justify-between px-4 sm:px-6 shrink-0 shadow-sm print:hidden`}>
          <div className="flex items-center gap-2.5">
            {/* Hamburger Button for Mobile */}
            <button 
              onClick={() => setIsMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-stone-800 text-amber-400 hover:bg-stone-700 transition-colors cursor-pointer"
              title="Mở menu quản trị"
            >
              <span className="material-symbols-outlined text-xl">menu</span>
            </button>
            {/* Desktop Sidebar Collapse Toggle */}
            <button
              type="button"
              onClick={() => setIsSidebarCollapsed(prev => !prev)}
              className="hidden lg:inline-flex p-1.5 rounded-lg bg-stone-800 text-amber-400 hover:bg-stone-700 transition-colors cursor-pointer"
              title={isSidebarCollapsed ? 'Mở rộng menu trái' : 'Thu gọn menu trái'}
            >
              <span className="material-symbols-outlined text-lg">
                {isSidebarCollapsed ? 'chevron_right' : 'chevron_left'}
              </span>
            </button>
            <h1 className="text-sm sm:text-base font-bold font-playfair text-stone-100 truncate whitespace-nowrap">
              {navItems.find(item => pathname === item.href || (item.href !== '/admin' && pathname.startsWith(item.href)))?.name || 'Golden Palace Admin'}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex flex-col text-right">
              <span className="text-xs font-bold text-stone-200 truncate max-w-[140px]">
                {session?.user?.name || 'User'}
              </span>
              <span className="text-[10px] text-amber-400/90 font-mono truncate max-w-[140px]">
                {roleLabel}
              </span>
            </div>
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center text-stone-950 font-bold text-xs shadow-md border border-amber-400/30">
              {avatarInitial}
            </div>
          </div>
        </header>

        {/* Responsive Content Container */}
        <div className={
          isPrintStudio
            ? 'flex-1 min-h-0 overflow-hidden p-0 space-y-0 print:overflow-visible print:m-0 print:p-0 print:space-y-0'
            : 'flex-1 overflow-y-auto p-3 sm:p-6 lg:p-8 space-y-6 print:overflow-visible print:m-0 print:p-0 print:space-y-0'
        }>
          {children}
        </div>
      </main>

    </div>
  );
}

export default function AdminLayout({ children }) {
  const pathname = usePathname();

  if (pathname === '/admin/login') {
    return <SessionProvider>{children}</SessionProvider>;
  }

  return (
    <SessionProvider>
      <AdminLayoutContent>{children}</AdminLayoutContent>
    </SessionProvider>
  );
}
