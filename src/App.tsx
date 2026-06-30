import { ThemeProvider } from './lib/theme';
import { AuthProvider, useAuth } from './lib/auth';
import { ToastProvider } from './components/Toast';
import AuthPage from './pages/AuthPage';
import { lazy, Suspense } from 'react';
import { Loader2 } from 'lucide-react';

const AppShell = lazy(() => import('./components/AppShell'));

function AppContent() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-ink-50 dark:bg-ink-950">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-10 h-10 animate-spin text-brand-500" />
          <p className="text-sm text-ink-500 dark:text-ink-400">Loading Community Hero...</p>
        </div>
      </div>
    );
  }

  if (!user) return <AuthPage />;

  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-ink-50 dark:bg-ink-950">
          <Loader2 className="w-10 h-10 animate-spin text-brand-500" />
        </div>
      }
    >
      <AppShell />
    </Suspense>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <AppContent />
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
