import Header from './Header';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  LayoutDashboard, Calculator, Package, ShoppingCart, 
  Wallet, BarChart3, Settings, ChevronDown, ChevronUp 
} from 'lucide-react';

const menuItems = [
  { title: 'داشبورد', icon: LayoutDashboard, path: '/' },
  { 
    title: 'حسابداری', 
    icon: Calculator, 
    subItems: [{ title: 'دفتر کل', path: '/accounting/ledger' }, { title: 'صدور سند', path: '/accounting/journal' }] 
  },
  { 
    title: 'انبار', 
    icon: Package, 
    subItems: [{ title: 'کالاها', path: '/inventory/items' }, { title: 'موجودی', path: '/inventory/stock' }] 
  },
  { title: 'فروش', icon: ShoppingCart, path: '/sales' },
  { title: 'خزانه‌داری', icon: Wallet, path: '/treasury' },
  { title: 'گزارشات', icon: BarChart3, path: '/reports' },
  { title: 'تنظیمات', icon: Settings, path: '/settings' },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  const toggleMenu = (title: string) => {
    setOpenMenu(openMenu === title ? null : title);
  };

  return (
    <div className="flex h-screen bg-gray-50" dir="rtl">
      {/* منوی سمت راست */}
      <aside className="w-64 bg-slate-900 text-white flex flex-col shadow-xl">
        <div className="p-6 text-2xl font-bold text-center border-b border-slate-700">
          ERP جامع
        </div>
        
        <nav className="flex-1 overflow-y-auto p-4 space-y-2">
          {menuItems.map((item) => (
            <div key={item.title}>
              {item.subItems ? (
                // آیتم‌های دارای زیرمنو
                <>
                  <button
                    onClick={() => toggleMenu(item.title)}
                    className="w-full flex items-center justify-between p-3 rounded-lg transition-colors hover:bg-slate-800"
                  >
                    <div className="flex items-center gap-3">
                      <item.icon size={20} />
                      <span>{item.title}</span>
                    </div>
                    {openMenu === item.title ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </button>

                  {openMenu === item.title && (
                    <div className="mr-8 mt-1 space-y-1 border-r-2 border-slate-700 pr-2">
                      {item.subItems.map((sub) => (
                        <Link
                          key={sub.title}
                          to={sub.path}
                          className="block p-2 text-sm text-slate-300 hover:text-white hover:bg-slate-800 rounded transition-colors"
                        >
                          {sub.title}
                        </Link>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                // آیتم‌های بدون زیرمنو (لینک مستقیم)
                <Link
                  to={item.path}
                  className="w-full flex items-center gap-3 p-3 rounded-lg transition-colors hover:bg-blue-600"
                >
                  <item.icon size={20} />
                  <span>{item.title}</span>
                </Link>
              )}
            </div>
          ))}
        </nav>
      </aside>
            {/* بخش سمت چپ (هدر + محتوا) */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* هدر بالا */}
        <Header />

        {/* محتوای اصلی */}
        <main className="flex-1 overflow-y-auto p-8">
          {children}
        </main>
      </div>
    </div>
  );
}