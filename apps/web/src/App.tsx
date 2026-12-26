import { Toaster } from 'react-hot-toast';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';

// --- صفحات نمونه برای تست روتینگ ---
const Dashboard = () => {
  const stats = [
    { title: 'کل فروش ماه', value: '۱۲۵,۰۰۰,۰۰۰', unit: 'تومان', icon: '💰', color: 'bg-emerald-500' },
    { title: 'تعداد فاکتورها', value: '۳۴۲', unit: 'فاکتور', icon: '🧾', color: 'bg-blue-500' },
    { title: 'کالاهای موجود', value: '۱,۲۸۴', unit: 'قلم', icon: '📦', color: 'bg-purple-500' },
    { title: 'مشتریان فعال', value: '۸۹', unit: 'نفر', icon: '👥', color: 'bg-orange-500' },
  ];

  return (
    <div className="space-y-6">
      {/* کارت‌های آماری */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => (
          <div
            key={stat.title}
            className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">{stat.title}</p>
                <p className="text-2xl font-bold text-gray-800 mt-1">
                  {stat.value}
                  <span className="text-xs text-gray-400 mr-1">{stat.unit}</span>
                </p>
              </div>
              <div className={`${stat.color} w-12 h-12 rounded-lg flex items-center justify-center text-2xl`}>
                {stat.icon}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* بخش‌های دیگر */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* آخرین فاکتورها */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-bold text-gray-800 mb-4">آخرین فاکتورها</h3>
          <div className="space-y-3">
            {[
              { id: 'INV-1042', customer: 'شرکت آلفا', amount: '۱۲,۵۰۰,۰۰۰', status: 'پرداخت شده' },
              { id: 'INV-1041', customer: 'فروشگاه بتا', amount: '۸,۳۰۰,۰۰۰', status: 'در انتظار' },
              { id: 'INV-1040', customer: 'شرکت گاما', amount: '۲۵,۰۰۰,۰۰۰', status: 'پرداخت شده' },
            ].map((inv) => (
              <div key={inv.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium text-gray-800">{inv.id}</p>
                  <p className="text-sm text-gray-500">{inv.customer}</p>
                </div>
                <div className="text-left">
                  <p className="font-bold text-gray-800">{inv.amount} ﷼</p>
                  <p className={`text-xs ${inv.status === 'پرداخت شده' ? 'text-emerald-600' : 'text-orange-600'}`}>
                    {inv.status}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* کالاهای پرفروش */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-bold text-gray-800 mb-4">کالاهای پرفروش</h3>
          <div className="space-y-3">
            {[
              { name: 'لپ‌تاپ ایسوس', sold: 45, percent: 85 },
              { name: 'ماوس بی‌سیم', sold: 128, percent: 65 },
              { name: 'کیبورد مکانیکی', sold: 76, percent: 45 },
            ].map((item) => (
              <div key={item.name} className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-700">{item.name}</span>
                  <span className="text-gray-500">{item.sold} فروش</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-blue-500 h-2 rounded-full"
                    style={{ width: `${item.percent}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

const InventoryItems = () => (
  <div className="bg-white rounded-lg shadow p-6">
    <h1 className="text-2xl font-bold text-gray-800">📦 مدیریت کالاها</h1>
    <p className="mt-4 text-gray-600">لیست کالاها و تعریف کالای جدید در این بخش قرار می‌گیرد.</p>
  </div>
);

const AccountingLedger = () => (
  <div className="bg-white rounded-lg shadow p-6">
    <h1 className="text-2xl font-bold text-gray-800">📒 دفتر کل حسابداری</h1>
    <p className="mt-4 text-gray-600">نمایش تراکنش‌ها و اسناد حسابداری در این بخش قرار می‌گیرد.</p>
  </div>
);

const NotFound = () => (
  <div className="bg-white rounded-lg shadow p-6 text-center">
    <h1 className="text-4xl font-bold text-red-500">404</h1>
    <p className="mt-4 text-gray-600">صفحه‌ی مورد نظر یافت نشد.</p>
  </div>
);
// ------------------------------------

function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-left"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#fff',
            color: '#333',
            border: '1px solid #e5e7eb',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
          },
          success: { iconTheme: { primary: '#10b981', secondary: '#fff' } },
          error: { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
        }}
      />
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/inventory/items" element={<InventoryItems />} />
          <Route path="/accounting/ledger" element={<AccountingLedger />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;