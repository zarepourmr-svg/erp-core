import { Toaster } from 'react-hot-toast';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import StockMoveForm from './components/forms/StockMoveForm';
import { JournalEntryForm } from './components/JournalEntryForm';

// --- صفحات نمونه برای تست روتینگ ---
const Dashboard = () => (
  <div className="bg-white rounded-lg shadow p-6">
    <h1 className="text-2xl font-bold text-gray-800">📊 داشبورد مدیریت</h1>
    <p className="mt-4 text-gray-600">به سیستم ERP خوش آمدید. از منوی سمت راست استفاده کنید.</p>
  </div>
);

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
          <Route path="/inventory/stock-move" element={<StockMoveForm />} />
          <Route path="/accounting/ledger" element={<AccountingLedger />} />
          <Route path="/accounting/journal-entry" element={<JournalEntryForm />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;