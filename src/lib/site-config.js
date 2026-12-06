import prisma from '@/lib/prisma';
import {
  DEFAULT_COVER_NOTES,
  DEFAULT_MENU_STANDARD_NOTES,
  DEFAULT_SITE_CONFIG,
  extractHotlineDigits,
} from '@/lib/site-config-defaults';

function safeParseNotes(str, fallback) {
  try {
    const parsed = typeof str === 'string' ? JSON.parse(str) : str;
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
    return fallback;
  } catch {
    return fallback;
  }
}

export { DEFAULT_SITE_CONFIG, DEFAULT_COVER_NOTES, DEFAULT_MENU_STANDARD_NOTES };

export async function getSiteConfig() {
  try {
    const row = await prisma.siteConfig.findUnique({
      where: { id: 'default' },
    });

    if (!row) {
      return { ...DEFAULT_SITE_CONFIG };
    }

    const hotlineDisplay = row.hotlineDisplay || row.hotline || DEFAULT_SITE_CONFIG.hotlineDisplay;
    const hotline = row.hotline || DEFAULT_SITE_CONFIG.hotline;

    return {
      id: row.id || 'default',
      brandName: row.brandName || DEFAULT_SITE_CONFIG.brandName,
      brandSubtitle: row.brandSubtitle || DEFAULT_SITE_CONFIG.brandSubtitle,
      promoPeriod: row.promoPeriod || DEFAULT_SITE_CONFIG.promoPeriod,
      address: row.address || DEFAULT_SITE_CONFIG.address,
      hotline,
      hotlineDisplay,
      hotlineDigits: extractHotlineDigits(hotline || hotlineDisplay),
      websiteUrl: row.websiteUrl || DEFAULT_SITE_CONFIG.websiteUrl,
      openHours: row.openHours || DEFAULT_SITE_CONFIG.openHours,
      vatNote: row.vatNote || DEFAULT_SITE_CONFIG.vatNote,
      coverImageUrl: row.coverImageUrl || DEFAULT_SITE_CONFIG.coverImageUrl,
      coverNotes: safeParseNotes(row.coverNotes, DEFAULT_COVER_NOTES),
      menuStandardNotes: safeParseNotes(row.menuStandardNotes, DEFAULT_MENU_STANDARD_NOTES),
      updatedAt: row.updatedAt ? row.updatedAt.toISOString() : null,
    };
  } catch (err) {
    console.error('Error loading SiteConfig:', err);
    return { ...DEFAULT_SITE_CONFIG };
  }
}
