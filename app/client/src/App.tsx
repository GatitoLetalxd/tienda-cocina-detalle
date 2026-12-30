import { Suspense, lazy, useEffect, useState } from 'react';
import StorefrontPage from './pages/StorefrontPage';

const AdminApp = lazy(() => import('./admin/AdminApp'));

export default function App() {
  const [pathname, setPathname] = useState<string>(() => window.location.pathname);

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = (to: string) => {
    if (window.location.pathname === to) return;
    window.history.pushState({}, '', to);
    setPathname(to);
    window.scrollTo({ top: 0 });
  };

  const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/');

  if (isAdminRoute) {
    return (
      <Suspense
        fallback={
          <div className="min-h-dvh flex items-center justify-center bg-[var(--bg-cream)] text-[var(--cocoa)]">
            Cargando panel de administración...
          </div>
        }
      >
        <AdminApp onGoToStore={() => navigate('/')} />
      </Suspense>
    );
  }

  return <StorefrontPage />;
}
