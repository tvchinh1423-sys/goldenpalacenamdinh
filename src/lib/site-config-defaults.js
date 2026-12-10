export const DEFAULT_COVER_NOTES = [
  'Địa chỉ: 98 Đường Đông A, Phường Nam Định, Tỉnh Ninh Bình.',
  'Quà tặng ưu đãi áp dụng theo từng hội trường cưới và số lượng khách thực tế. Các ưu đãi không có giá trị quy đổi thành tiền mặt.',
  'Báo giá chưa bao gồm thuế GTGT (VAT). Thuế suất VAT được áp dụng theo quy định hiện hành của Nhà nước tại thời điểm xuất hóa đơn.',
  'Thực đơn tính chuẩn theo mâm 10 khách, thực phẩm có thể điều chỉnh linh hoạt theo thời giá.',
];

export const DEFAULT_MENU_STANDARD_NOTES = [
  'Quy chuẩn mâm cỗ: Mâm tiêu chuẩn phục vụ 10 khách ngồi tròn đầy, trang trọng.',
  'Thời giá & Mùa vụ: Thực phẩm tươi sống được nhập mới trong ngày, đơn giá có thể điều chỉnh linh hoạt theo thời giá thị trường.',
  'Thuế giá trị gia tăng (VAT): Báo giá chưa bao gồm thuế GTGT (VAT). Thuế suất VAT được áp dụng theo quy định hiện hành của Nhà nước tại thời điểm xuất hóa đơn.',
  'Tùy chỉnh thực đơn: Gia đình có thể trao đổi thay đổi món ăn đồng giá theo khẩu vị hai họ hoặc bổ sung Menu Chuyên món / Combo Trẻ em riêng.',
  'Mâm dự phòng & Chốt số lượng: Chốt số lượng mâm chính thức trước ngày cưới 07 ngày; nhà hàng hỗ trợ chuẩn bị mâm dự phòng chu đáo.',
];

export function extractHotlineDigits(val = '') {
  return String(val || '02286595959').replace(/\D/g, '') || '02286595959';
}

export const DEFAULT_ADDONS_NOTES = [
  'Vòng ánh sáng laser trao nhẫn: TẶNG MIỄN PHÍ cho tiệc cưới chốt từ 400 khách trở lên.',
  'Toàn bộ dịch vụ Photobooth đã bao gồm 01 kỹ thuật viên túc trực, file mềm ảnh gốc, phụ kiện check-in & sổ lưu giữ kỷ niệm.',
];

export const DEFAULT_BOOKING_STEPS = [
  {
    step: '01',
    timing: 'Trước 03 Tháng',
    title: 'Giữ Lịch Ngày Đẹp & Khảo Sát Sảnh Cưới',
    items: [
      'Tham quan trực tiếp các sảnh tiệc cưới phù hợp quy mô khách mời từ 8h00 – 21h00 hàng ngày.',
      'Chốt ngày đẹp, khung giờ lễ cưới (Trưa / Tối) và đặt cọc giữ sảnh 5.000.000 VNĐ.',
    ],
  },
  {
    step: '02',
    timing: 'Trước 01 Tuần',
    title: 'Chọn Thực Đơn Cưới & Ký Hợp Đồng',
    items: [
      'Lựa chọn bộ thực đơn tiệc cưới từ 18 Set chính thức, chốt số lượng mâm chính thức + dự phòng.',
      'Chọn dịch vụ bổ sung (Photobooth, MC lễ cưới, Ban nhạc, Nghi thức sân khấu) và đặt cọc 50%.',
    ],
  },
  {
    step: '03',
    timing: 'Trước 01 Ngày',
    title: 'Cá Nhân Hóa Lễ Cưới & Bàn Giao Hậu Cần',
    items: [
      'Gửi tên dâu rể, ảnh cưới, kịch bản âm nhạc 4 giai đoạn và thiết kế phông LED qua trang Cá Nhân Hóa.',
      'Bàn giao thông tin thiệp cưới hai họ và đồ uống gia đình mang vào (nếu có).',
    ],
  },
];

export const DEFAULT_SITE_CONFIG = {
  id: 'default',
  brandName: 'GOLDEN PALACE NAM ĐỊNH',
  brandSubtitle: 'Trung tâm hội nghị, tiệc cưới & nhà hàng',
  programTitle: 'CHƯƠNG TRÌNH QUÀ TẶNG TIỆC CƯỚI 2027',
  catalogueTitle: 'Catalogue Tiệc Cưới 2027',
  promoPeriod: '01/01/2027 - 31/12/2027',
  address: '98 Đường Đông A, Phường Nam Định, Tỉnh Ninh Bình',
  hotline: '02286 595959',
  hotlineDisplay: '02286 595959',
  hotlineDigits: '02286595959',
  websiteUrl: 'goldenpalacenamdinh.com',
  openHours: '8h00 – 21h00',
  vatNote:
    'Báo giá chưa bao gồm thuế GTGT (VAT). Thuế suất VAT được áp dụng theo quy định hiện hành của Nhà nước tại thời điểm xuất hóa đơn.',
  coverImageUrl: '/images/hd-venues/tang-2-hd-15.jpg',
  coverNotes: DEFAULT_COVER_NOTES,
  bookingSteps: DEFAULT_BOOKING_STEPS,
  addonsNotes: DEFAULT_ADDONS_NOTES,
  menuSubNote: 'Thực phẩm có thể điều chỉnh theo thời giá • Báo giá chưa bao gồm thuế GTGT (VAT)',
  menuStandardNotes: DEFAULT_MENU_STANDARD_NOTES,
  drinksSubNote: 'Chốt theo số lượng thực tế sử dụng sau tiệc',
  drinksNote:
    'Nhà hàng không bán đồ uống theo thùng cố định — tiền đồ uống tính theo số lượng thực tế sử dụng sau tiệc. Phí mang vào đã bao gồm đá lạnh, ly cốc, nậm sứ đựng rượu mạnh và nhân viên phục vụ tận bàn. Báo giá chưa bao gồm thuế GTGT (VAT). Thuế suất VAT được áp dụng theo quy định hiện hành của Nhà nước tại thời điểm xuất hóa đơn.',
};
