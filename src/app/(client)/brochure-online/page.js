import { getBrochureLiveData } from '@/lib/brochure-data';
import BrochureOnlineClient from './BrochureOnlineClient';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const metadata = {
  title: 'E-Brochure Tiệc Cưới & Hội Nghị 2026 | Golden Palace Nam Định',
  description:
    'Ấn phẩm E-Brochure số tương tác dành cho cô dâu chú rể: khám phá 5 không gian sảnh tiệc, gói trang trí cố định, bộ 18 Set Menu tiệc cưới, bảng giá đồ uống và dịch vụ nâng cao cập nhật trực tiếp từ Golden Palace Nam Định.',
  openGraph: {
    title: 'E-Brochure Tiệc Cưới Golden Palace Nam Định 2026',
    description:
      'Xem trọn bộ sảnh tiệc, thực đơn 18 Set Menu và gói ưu đãi 2026 trực tuyến mọi lúc trên điện thoại và máy tính.',
    images: ['/images/hd-venues/tang-2-hd-15.jpg'],
  },
};

export default async function BrochureOnlinePage() {
  const data = await getBrochureLiveData();
  return <BrochureOnlineClient {...data} />;
}
