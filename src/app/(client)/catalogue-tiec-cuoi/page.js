import { getBrochureLiveData } from '@/lib/brochure-data';
import WeddingCatalogueClient from './WeddingCatalogueClient';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const metadata = {
  title: 'Catalogue Tiệc Cưới 2026 | Golden Palace Nam Định',
  description:
    'Catalogue Tiệc Cưới trực tuyến dành riêng cho dâu rể tại Golden Palace Nam Định — Không gian sảnh tiệc hoàng gia, thực đơn tiệc cưới, đặc quyền cá nhân hóa LED & âm nhạc.',
  openGraph: {
    title: 'Catalogue Tiệc Cưới Golden Palace Nam Định 2026',
    description:
      'Không gian & Dịch vụ trọn vẹn cho Ngày Chung Đôi tại Golden Palace Nam Định.',
    images: ['/images/hd-venues/tang-2-hd-15.jpg'],
  },
};

export default async function CatalogueTiecCuoiPage() {
  const data = await getBrochureLiveData();
  return <WeddingCatalogueClient {...data} />;
}
