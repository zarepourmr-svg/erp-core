import { Toaster } from 'react-hot-toast';
import Layout from './components/Layout';

function App() {
  return (
    <>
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
          success: {
            iconTheme: {
              primary: '#10b981',
              secondary: '#fff',
            },
          },
          error: {
            iconTheme: {
              primary: '#ef4444',
              secondary: '#fff',
            },
          },
        }}
      />
      <Layout>
        <div className="bg-white rounded-lg shadow p-6">
          <h1 className="text-2xl font-bold text-gray-800">خوش آمدید به ERP جامع</h1>
          <p className="mt-4 text-gray-600">از منوی سمت راست، بخش مورد نظر خود را انتخاب کنید.</p>
        </div>
      </Layout>
    </>
  );
}

export default App;