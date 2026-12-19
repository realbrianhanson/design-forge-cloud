import { ReactNode, useState } from 'react';
import { Header } from './Header';
import { Footer } from './Footer';
import { BottomTabBar } from './BottomTabBar';
import { MobileDrawer } from './MobileDrawer';
import { WeatherAlertBanner } from '@/components/weather/WeatherAlertBanner';

interface LayoutProps {
  children: ReactNode;
  hideBottomNav?: boolean;
  hideFooter?: boolean;
}

export function Layout({ children, hideBottomNav = false, hideFooter = false }: LayoutProps) {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col">
      <WeatherAlertBanner />
      <Header onMenuClick={() => setIsDrawerOpen(true)} />
      <main id="main-content" tabIndex={-1} className="flex-1 outline-none focus-visible:outline-none md:pb-0">
        {children}
      </main>
      {!hideFooter && <Footer />}
      {!hideBottomNav && (
        <BottomTabBar onMenuClick={() => setIsDrawerOpen(true)} />
      )}
      <MobileDrawer isOpen={isDrawerOpen} onClose={() => setIsDrawerOpen(false)} />
    </div>
  );
}
