import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const AdminApp = lazy(() => import('./admin/AdminApp.tsx'));

const pathname = typeof window !== 'undefined' ? window.location.pathname : '/';
const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/');

createRoot(document.getElementById('root')!).render(
  isAdminRoute ? (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] text-[#073D49] text-sm font-semibold">
          Loading HappiMe Command Centre…
        </div>
      }
    >
      <AdminApp />
    </Suspense>
  ) : (
    <App />
  ),
);
