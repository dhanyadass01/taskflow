import React from 'react';
import { Auth } from './components/Auth';
import { Dashboard } from './components/Dashboard';
import { Navbar } from './components/Navbar';
import { Toaster } from './components/ui/sonner';
import { ThemeProvider as NextThemesProvider } from 'next-themes';
import { Loader2 } from 'lucide-react';
import { LocalAppProvider, useLocalApp } from '@/lib/localApp';

function AppContent() {
  const { user, loading } = useLocalApp();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
          <p className="text-muted-foreground font-medium animate-pulse">Loading TaskFlow...</p>
        </div>
      </div>
    );
  }

  return (
    <NextThemesProvider {...({ attribute: "class", defaultTheme: "system", enableSystem: true, disableTransitionOnChange: true } as any)}>
        <div className="min-h-screen bg-background font-sans antialiased selection:bg-primary/20">
          {user ? (
            <>
              <Navbar />
              <main className="pb-20">
                <Dashboard />
              </main>
            </>
          ) : (
            <Auth />
          )}
          <Toaster position="top-center" richColors />
        </div>
    </NextThemesProvider>
  );
}

export default function App() {
  return (
    <LocalAppProvider>
      <AppContent />
    </LocalAppProvider>
  );
}
