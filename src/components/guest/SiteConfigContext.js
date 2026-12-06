'use client';

import { createContext, useContext, useState, useEffect } from 'react';
import { DEFAULT_SITE_CONFIG } from '@/lib/site-config-defaults';

const SiteConfigContext = createContext(DEFAULT_SITE_CONFIG);

export function SiteConfigProvider({ children }) {
  const [siteConfig, setSiteConfig] = useState(DEFAULT_SITE_CONFIG);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch('/api/guest/site-config', { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && data && data.address) {
          setSiteConfig({ ...DEFAULT_SITE_CONFIG, ...data });
        }
      } catch (err) {
        console.error('Failed to fetch site config:', err);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <SiteConfigContext.Provider value={siteConfig}>
      {children}
    </SiteConfigContext.Provider>
  );
}

export function useSiteConfig() {
  return useContext(SiteConfigContext);
}
