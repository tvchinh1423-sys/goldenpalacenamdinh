import { getBrochureLiveData } from '@/lib/brochure-data';
import { getSiteConfig } from '@/lib/site-config';
import WeddingCatalogueClient from './WeddingCatalogueClient';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function generateMetadata() {
  const cfg = await getSiteConfig();
  const catalogueTitle = cfg?.catalogueTitle || 'Catalogue Tiệc Cưới 2027';
  const brandName = cfg?.brandName || 'Golden Palace Nam Định';
  return {
    title: catalogueTitle,
    description: `${catalogueTitle} trực tuyến dành riêng cho dâu rể tại ${brandName} — Không gian sảnh tiệc hoàng gia, thực đơn tiệc cưới, đặc quyền cá nhân hóa LED & âm nhạc.`,
    openGraph: {
      title: `${catalogueTitle} — ${brandName}`,
      description: `Không gian & Dịch vụ trọn vẹn cho Ngày Chung Đôi tại ${brandName}.`,
      images: ['/images/hd-venues/tang-2-hd-15.jpg'],
    },
  };
}

export default async function CatalogueTiecCuoiPage() {
  const data = await getBrochureLiveData();
  return <WeddingCatalogueClient {...data} />;
}
