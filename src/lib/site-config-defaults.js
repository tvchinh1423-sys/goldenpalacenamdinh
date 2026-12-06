export const DEFAULT_COVER_NOTES = [
  'Địa chỉ: 98 Đường Đông A, Phường Nam Định, Tỉnh Ninh Bình.',
  'Quà tặng ưu đãi áp dụng theo từng hội trường cưới và số lượng khách thực tế. Các ưu đãi không có giá trị quy đổi thành tiền mặt.',
  'Toàn bộ báo giá thực đơn, sảnh tiệc và dịch vụ trong tài liệu chưa bao gồm thuế VAT (8% đối với Đồ ăn & Phí hội trường; 10% đối với Đồ uống).',
  'Thực đơn tính chuẩn theo mâm 10 khách, thực phẩm có thể điều chỉnh linh hoạt theo thời giá.',
];

export const DEFAULT_MENU_STANDARD_NOTES = [
  'Quy chuẩn mâm cỗ: Mâm tiêu chuẩn phục vụ 10 khách ngồi tròn đầy, trang trọng.',
  'Thời giá & Mùa vụ: Thực phẩm tươi sống được nhập mới trong ngày, đơn giá có thể điều chỉnh linh hoạt theo thời giá thị trường.',
  'Thuế giá trị gia tăng (VAT): Báo giá thực đơn chưa bao gồm 8% VAT đối với đồ ăn & nước lọc.',
  'Tùy chỉnh thực đơn: Gia đình có thể trao đổi thay đổi món ăn đồng giá theo khẩu vị hai họ hoặc bổ sung Menu Chuyên món / Combo Trẻ em riêng.',
  'Mâm dự phòng & Chốt số lượng: Chốt số lượng mâm chính thức trước ngày cưới 07 ngày; nhà hàng hỗ trợ chuẩn bị mâm dự phòng chu đáo.',
];

export function extractHotlineDigits(val = '') {
  return String(val || '02286595959').replace(/\D/g, '') || '02286595959';
}

export const DEFAULT_SITE_CONFIG = {
  id: 'default',
  brandName: 'GOLDEN PALACE NAM ĐỊNH',
  brandSubtitle: 'Trung tâm hội nghị, tiệc cưới & nhà hàng',
  promoPeriod: '01/09/2026 - 31/12/2026',
  address: '98 Đường Đông A, Phường Nam Định, Tỉnh Ninh Bình',
  hotline: '02286 595959',
  hotlineDisplay: '0228 659 5959',
  hotlineDigits: '02286595959',
  websiteUrl: 'goldenpalacenamdinh.com',
  openHours: '8h00 – 21h00',
  vatNote:
    'Báo giá chưa bao gồm thuế VAT (8% đối với Đồ ăn, Phí hội trường, Nước lọc; 10% đối với Đồ uống: Bia, Nước ngọt, Rượu).',
  coverImageUrl: '/images/hd-venues/tang-2-hd-15.jpg',
  coverNotes: DEFAULT_COVER_NOTES,
  menuStandardNotes: DEFAULT_MENU_STANDARD_NOTES,
};
