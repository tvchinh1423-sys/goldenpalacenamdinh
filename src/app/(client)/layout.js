'use client';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import FloatingCTA from '@/components/layout/FloatingCTA';
import FeedbackWidget from '@/components/layout/FeedbackWidget';
import { EstimateProvider } from '@/components/guest/EstimateContext';
import { SiteConfigProvider } from '@/components/guest/SiteConfigContext';
import { usePathname } from 'next/navigation';

export default function ClientLayout({ children }) {
  const pathname = usePathname();

  // Hide site-wide Header, Footer, CTA & Feedback widget for standalone shared card links
  const isStandaloneCard = pathname?.startsWith('/thiep/') || pathname?.startsWith('/du-toan-chi-phi/link/');
  const isWeddingCatalogue = pathname === '/catalogue-tiec-cuoi' || pathname?.startsWith('/catalogue-tiec-cuoi/');

  if (isWeddingCatalogue) {
    return (
      <SiteConfigProvider>
        <div className="h-[100dvh] w-screen overflow-hidden bg-[#FAF7F0]">
          <EstimateProvider>
            {children}
          </EstimateProvider>
        </div>
      </SiteConfigProvider>
    );
  }

  if (isStandaloneCard) {
    return (
      <SiteConfigProvider>
        <div className="min-h-screen bg-[#faf6f0]">
          <EstimateProvider>
            {children}
          </EstimateProvider>
        </div>
      </SiteConfigProvider>
    );
  }

  return (
    <SiteConfigProvider>
      <div className="min-h-dvh bg-[#0a0a0a] flex flex-col overflow-x-clip">
        <Navbar />
        <main className="flex-grow pt-20">
          <EstimateProvider>
            {children}
          </EstimateProvider>
        </main>
        <Footer />
        <FloatingCTA />
        <FeedbackWidget />
      </div>
    </SiteConfigProvider>
  );
}
