const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const VENUES_DATA = [
  {
    matchKey: 'Tầng 2',
    slug: 'tang-2',
    name: 'Hội trường Tầng 2',
    subTitle: 'Đại Cung Điện Hoàng Gia Sang Trọng',
    floorTag: 'Tầng 2',
    badgeTag: 'Đại Tiệc Hoàng Gia',
    category: 'LARGE',
    minGuests: 350,
    maxGuests: 750,
    displayOrder: 1,
    purpose: 'Tiệc',
    ledHighlight: 'LED P2.5 30m² + Đèn Pha Lê',
    servicesSummary: 'Màn hình LED 30m² P2.5 + Giàn đèn bướm/pha lê biểu diễn',
    decorPolicy: 'Sử dụng gói cố định, Phát sinh ngoài có phụ phí tuỳ mức độ',
    bestFor: 'Tiệc cưới đại quy mô, Đại hội nghị khách hàng, Gala Dinner doanh nghiệp lớn',
    description:
      'Sảnh tiệc đại tràng sang trọng bậc nhất Nam Định với kiến trúc trần cao 7m hoàn toàn không có cột chắn tầm nhìn. Được trang bị màn hình LED P2.5 30m² sắc nét cùng giàn đèn bướm nghệ thuật rực rỡ, Tầng 2 là sự lựa chọn số 1 cho những đám cưới hoàng gia và đại hội nghị doanh nghiệp quy mô lớn.',
    features: [
      'Trần cao 7m, thiết kế hoàn toàn không cột chắn tầm nhìn',
      'Màn hình LED P2.5 siêu nét tiêu chuẩn 30m² trình chiếu 4K',
      'Hệ thống giàn đèn bướm & đèn chùm pha lê cao cấp',
      'Sân khấu đa tầng & đường dẫn hoa lụa lãng mạn',
      'Phông chụp ảnh lưu niệm & Cổng hoa chào đón độc quyền'
    ],
    fixedPackageName: 'Gói Dịch vụ Cố định Tầng 2 (Chương trình Quà tặng 2026)',
    fixedPackageDesc: 'Bao gồm 13 hạng mục trang trí, sân khấu, LED 30m² và âm thanh ánh sáng tại Đại Cung Điện Tầng 2 (350 - 750 khách).',
    fixedPackageListedTotal: 35500000,
    fixedPackagePromoPrice: 12000000,
    fixedPackageDiscountNote: 'Ưu đãi áp dụng (giảm 65%)',
    fixedPackageItems: [
      { name: 'Cổng hoa chào đón', unit: 'Bộ', qty: 1, unitPrice: 3000000, totalPrice: 3000000 },
      { name: 'Bàn trang trí, hộp tiền mừng', unit: 'Bộ', qty: 1, unitPrice: 3000000, totalPrice: 3000000 },
      { name: 'Bàn hoa cắt bánh cưới', unit: 'Bộ', qty: 1, unitPrice: 1000000, totalPrice: 1000000 },
      { name: 'Bàn hoa Tháp ly', unit: 'Bộ', qty: 1, unitPrice: 1000000, totalPrice: 1000000 },
      { name: 'Hoa lụa 2 bên đường dẫn', unit: 'Bộ', qty: 2, unitPrice: 5000000, totalPrice: 10000000 },
      { name: 'Đèn 2 bên đường dẫn', unit: 'Cột', qty: 10, unitPrice: 200000, totalPrice: 2000000 },
      { name: 'Phông 2 bên sân khấu', unit: 'Bộ', qty: 2, unitPrice: 3000000, totalPrice: 6000000 },
      { name: 'Giàn đèn bướm', unit: 'Bộ', qty: 10, unitPrice: 500000, totalPrice: 5000000 },
      { name: 'Phông chụp ảnh lưu niệm', unit: 'Bộ', qty: 1, unitPrice: 1000000, totalPrice: 1000000 },
      { name: 'Giá để ảnh cưới cỡ lớn', unit: 'Cái', qty: 1, unitPrice: 500000, totalPrice: 500000 },
      { name: 'Màn hình LED 30 m²', unit: 'Bộ', qty: 1, unitPrice: 1000000, totalPrice: 1000000 },
      { name: 'Âm thanh, ánh sáng', unit: 'Bộ', qty: 1, unitPrice: 1000000, totalPrice: 1000000 },
      { name: 'Bánh cưới, rượu champagne, đá khói, pháo điện, bộ chữ lồng tên', unit: 'Bộ', qty: 1, unitPrice: 2000000, totalPrice: 2000000 }
    ]
  },
  {
    matchKey: 'Tầng 3',
    slug: 'tang-3',
    name: 'Hội trường Tầng 3',
    subTitle: 'Không Gian Tiệc Cưới Hoàng Gia Ấm Cúng',
    floorTag: 'Tầng 3',
    badgeTag: 'Phong Cách Tân Cổ Điển',
    category: 'LARGE',
    minGuests: 300,
    maxGuests: 650,
    displayOrder: 2,
    purpose: 'Tiệc',
    ledHighlight: 'LED 30m² + Giàn Đèn Chùm',
    servicesSummary: 'Màn hình LED 30m² + Giàn đèn chùm & âm thanh ánh sáng biểu diễn',
    decorPolicy: 'Sử dụng gói cố định, Phát sinh ngoài có phụ phí tuỳ mức độ',
    bestFor: 'Tiệc cưới sang trọng, Lễ thành hôn ấm cúng, Hội thảo & Hội nghị quy mô lớn',
    description:
      'Sở hữu lối thiết kế tân cổ điển tinh tế với tông màu Rose Gold & Champagne ấm áp. Hội trường Tầng 3 trang bị màn hình LED 30m², hệ thống âm thanh ánh sáng biểu diễn chuyên nghiệp và đường dẫn hoa lụa thanh lịch, mang lại không khí thiêng liêng tuyệt hảo cho ngày hạnh phúc.',
    features: [
      'Thiết kế tân cổ điển không cột chắn, thông thoáng sang trọng',
      'Màn hình LED 30m² hiển thị sắc nét tiêu chuẩn biểu diễn',
      'Giàn đèn chùm & đèn đường dẫn tự động lộng lẫy',
      'Phông 2 bên sân khấu & Phông chụp ảnh lưu niệm cao cấp',
      'Khu vực đón khách & Bàn gallery trang trí chỉn chu'
    ],
    fixedPackageName: 'Gói Dịch vụ Cố định Tầng 3 (Chương trình Quà tặng 2026)',
    fixedPackageDesc: 'Bao gồm 13 hạng mục trang trí, giàn đèn chùm, LED 30m² và âm thanh ánh sáng tại Hội trường Tầng 3 (300 - 650 khách).',
    fixedPackageListedTotal: 31100000,
    fixedPackagePromoPrice: 12000000,
    fixedPackageDiscountNote: 'Ưu đãi áp dụng (giảm 60%)',
    fixedPackageItems: [
      { name: 'Cổng hoa chào đón', unit: 'Bộ', qty: 1, unitPrice: 2000000, totalPrice: 2000000 },
      { name: 'Bàn trang trí, hộp tiền mừng', unit: 'Bộ', qty: 1, unitPrice: 2000000, totalPrice: 2000000 },
      { name: 'Bàn hoa cắt bánh cưới', unit: 'Bộ', qty: 1, unitPrice: 500000, totalPrice: 500000 },
      { name: 'Bàn hoa Tháp ly', unit: 'Bộ', qty: 1, unitPrice: 500000, totalPrice: 500000 },
      { name: 'Hoa lụa 2 bên đường dẫn', unit: 'Bộ', qty: 2, unitPrice: 2000000, totalPrice: 4000000 },
      { name: 'Đèn 2 bên đường dẫn', unit: 'Cột', qty: 10, unitPrice: 100000, totalPrice: 1000000 },
      { name: 'Phông 2 bên sân khấu', unit: 'Bộ', qty: 2, unitPrice: 1000000, totalPrice: 2000000 },
      { name: 'Giàn đèn chùm', unit: 'Bộ', qty: 6, unitPrice: 1000000, totalPrice: 6000000 },
      { name: 'Phông chụp ảnh lưu niệm', unit: 'Bộ', qty: 1, unitPrice: 1000000, totalPrice: 1000000 },
      { name: 'Giá để ảnh cưới cỡ lớn', unit: 'Cái', qty: 1, unitPrice: 100000, totalPrice: 100000 },
      { name: 'Màn hình LED 30 m²', unit: 'Bộ', qty: 1, unitPrice: 8000000, totalPrice: 8000000 },
      { name: 'Âm thanh, ánh sáng', unit: 'Bộ', qty: 1, unitPrice: 4000000, totalPrice: 4000000 },
      { name: 'Bánh cưới, rượu champagne, đá khói, pháo điện, bộ chữ lồng tên', unit: 'Bộ', qty: 1, unitPrice: 2000000, totalPrice: 2000000 }
    ]
  },
  {
    matchKey: 'Tầng 4',
    slug: 'tang-4',
    name: 'Hội trường Tầng 4',
    subTitle: 'Không Gian Tiệc Ấm Cúng & Tinh Tế',
    floorTag: 'Tầng 4',
    badgeTag: 'Ấm Cúng & Tối Ưu',
    category: 'MEDIUM',
    minGuests: 100,
    maxGuests: 300,
    displayOrder: 3,
    purpose: 'Tiệc',
    ledHighlight: 'Màn Hình LED 10m²',
    servicesSummary: 'Màn hình LED 10m² + Đèn LED tiệc cưới & âm thanh hiện đại',
    decorPolicy: 'Sử dụng gói cố định, Phát sinh ngoài có phụ phí tuỳ mức độ',
    bestFor: 'Tiệc cưới thân mật, Tiệc báo hỷ, Hội nghị vừa & nhỏ, Tiệc liên hoan công ty',
    description:
      'Lựa chọn lý tưởng cho các buổi tiệc cưới ấm cúng, tiệc báo hỷ thân mật hoặc hội nghị doanh nghiệp vừa và nhỏ. Không gian được trang bị màn hình LED 10m², hệ thống âm thanh ánh sáng chuẩn cùng hoa lụa trang trí sân khấu vô cùng trang nhã và tiết kiệm chi phí tối ưu.',
    features: [
      'Không gian ấm cúng, riêng tư cho tiệc quy mô vừa và nhỏ',
      'Màn hình LED 10m² hiện đại cùng âm thanh biểu diễn',
      'Cổng chào đón & Bàn trang trí tiền mừng chỉn chu',
      'Hoa lụa 2 bên sân khấu & Phông lưu niệm trang nhã'
    ],
    fixedPackageName: 'Gói Dịch vụ Cố định Tầng 4 (Chương trình Quà tặng 2026)',
    fixedPackageDesc: 'Bao gồm 11 hạng mục trang trí trọn gói, màn hình LED 10m² và âm thanh ánh sáng tại Hội trường Tầng 4 (100 - 300 khách).',
    fixedPackageListedTotal: 14700000,
    fixedPackagePromoPrice: 2000000,
    fixedPackageDiscountNote: 'Ưu đãi áp dụng (giảm 85%)',
    fixedPackageItems: [
      { name: 'Cổng chào đón', unit: 'Bộ', qty: 1, unitPrice: 2000000, totalPrice: 2000000 },
      { name: 'Bàn, trang trí, hộp tiền mừng', unit: 'Bộ', qty: 1, unitPrice: 2000000, totalPrice: 2000000 },
      { name: 'Bàn hoa đặt bánh cưới', unit: 'Bộ', qty: 1, unitPrice: 500000, totalPrice: 500000 },
      { name: 'Bàn hoa Tháp ly', unit: 'Bộ', qty: 1, unitPrice: 500000, totalPrice: 500000 },
      { name: 'Cột hoa 2 bên thảm đỏ', unit: 'Cột', qty: 6, unitPrice: 100000, totalPrice: 600000 },
      { name: 'Phông chụp ảnh lưu niệm', unit: 'Bộ', qty: 1, unitPrice: 1000000, totalPrice: 1000000 },
      { name: 'Hoa lụa 2 bên sân khấu', unit: 'Bộ', qty: 2, unitPrice: 1000000, totalPrice: 2000000 },
      { name: 'Giá để ảnh cưới cỡ lớn', unit: 'Cái', qty: 1, unitPrice: 100000, totalPrice: 100000 },
      { name: 'Màn hình LED 10m²', unit: 'Màn', qty: 1, unitPrice: 4000000, totalPrice: 4000000 },
      { name: 'Âm thanh, ánh sáng', unit: 'Bộ', qty: 1, unitPrice: 4000000, totalPrice: 4000000 },
      { name: 'Bánh cưới, rượu champagne, đá khói, pháo điện, bộ chữ lồng tên', unit: 'Bộ', qty: 1, unitPrice: 2000000, totalPrice: 2000000 }
    ]
  },
  {
    matchKey: 'Bar',
    slug: 'quay-bar',
    name: 'Quầy Bar Tầng 1',
    subTitle: 'Không Gian Sành Điệu & Hiện Đại',
    floorTag: 'Tầng 1',
    badgeTag: 'Lounge Sành Điệu',
    category: 'INTIMATE',
    minGuests: 40,
    maxGuests: 100,
    displayOrder: 4,
    purpose: 'Tiệc, Khách lẻ',
    ledHighlight: 'Quầy Pha Chế + Sound Lounge',
    servicesSummary: 'Âm thanh, ánh sáng Lounge, màn LED / Máy chiếu hiện đại',
    decorPolicy: 'Phát sinh ngoài không phụ phí',
    bestFor: 'Tiệc sinh nhật, Kỷ niệm ngày cưới, Tiệc cocktail, Gặp gỡ bạn bè & đối tác',
    description:
      'Mang phong cách kiến trúc Lounge hiện đại, trẻ trung với hệ thống đèn trang trí và quầy pha chế sang trọng. Đây là địa điểm lý tưởng cho các buổi tiệc sinh nhật, tiệc kỷ niệm, tiệc cocktail hoặc các buổi gặp mặt giao lưu thân mật tràn ngập cảm xúc.',
    features: [
      'Phong cách kiến trúc hiện đại, quầy pha chế sang trọng',
      'Không gian kết nối mở thoáng đãng, view đường phố',
      'Hệ thống âm thanh Lounge & ánh sáng ấm áp, thư thái',
      'Setup linh hoạt theo chủ đề sinh nhật & tiệc kỷ niệm'
    ],
    fixedPackageName: 'Gói Dịch vụ Tiêu chuẩn Quầy Bar Tầng 1',
    fixedPackageDesc: 'Bao gồm 10 hạng mục setup không gian và âm thanh ánh sáng Lounge tại Quầy Bar Tầng 1 (40 - 100 khách).',
    fixedPackageListedTotal: 5000000,
    fixedPackagePromoPrice: 2000000,
    fixedPackageDiscountNote: 'Phí dịch vụ tiêu chuẩn',
    fixedPackageItems: [
      { name: 'Cổng chào đón hiện đại', unit: 'Bộ', qty: 1, unitPrice: 500000, totalPrice: 500000 },
      { name: 'Bàn trang trí đón khách & hộp tiền mừng', unit: 'Bộ', qty: 1, unitPrice: 500000, totalPrice: 500000 },
      { name: 'Bàn hoa đặt bánh chúc mừng', unit: 'Bộ', qty: 1, unitPrice: 300000, totalPrice: 300000 },
      { name: 'Bàn hoa Tháp ly / Tháp rượu chúc mừng', unit: 'Bộ', qty: 1, unitPrice: 300000, totalPrice: 300000 },
      { name: 'Cột hoa 2 bên lối đi', unit: 'Cột', qty: 6, unitPrice: 100000, totalPrice: 600000 },
      { name: 'Phông chụp ảnh lưu niệm check-in', unit: 'Bộ', qty: 1, unitPrice: 500000, totalPrice: 500000 },
      { name: 'Hoa lụa trang trí không gian sân khấu', unit: 'Bộ', qty: 2, unitPrice: 300000, totalPrice: 600000 },
      { name: 'Giá để ảnh kỷ niệm / banner sự kiện', unit: 'Cái', qty: 1, unitPrice: 200000, totalPrice: 200000 },
      { name: 'Màn hình LED / Máy chiếu trình chiếu', unit: 'Màn', qty: 1, unitPrice: 750000, totalPrice: 750000 },
      { name: 'Hệ thống Âm thanh, Ánh sáng Lounge hiện đại', unit: 'Bộ', qty: 1, unitPrice: 750000, totalPrice: 750000 }
    ]
  },
  {
    matchKey: 'VIP',
    slug: 'phong-vip',
    name: 'Phòng VIP',
    subTitle: 'Đẳng Cấp & Riêng Tư Tuyệt Đối',
    floorTag: 'Khu VIP (Tầng 1)',
    badgeTag: 'Riêng Tư Thượng Lưu',
    category: 'INTIMATE',
    minGuests: 10,
    maxGuests: 50,
    displayOrder: 5,
    purpose: 'Tiệc, Khách lẻ',
    ledHighlight: 'Nội Thất Gỗ & Phục Vụ 5 Sao',
    servicesSummary: 'Không sử dụng loa đài — hỗ trợ máy chiếu nếu yêu cầu',
    decorPolicy: 'Phát sinh ngoài không phụ phí',
    bestFor: 'Tiệc gia đình cao cấp, Tiếp đón đối tác VIP, Tiệc gặp mặt thông gia, Đính hôn nhỏ',
    description:
      'Được thiết kế độc bản với nội thất gỗ và mạ vàng hoàng gia, mang lại sự riêng tư tối đa và trải nghiệm ẩm thực đỉnh cao cho các buổi tiệc gia đình, tiệc đính hôn nhỏ hoặc tiếp đón đối tác kinh doanh cấp cao.',
    features: [
      'Không gian riêng tư biệt lập hoàn toàn, cách âm yên tĩnh',
      'Nội thất gỗ & chi tiết mạ vàng quý phái, bàn tiệc hoàng gia',
      'Đội ngũ phục vụ riêng chuẩn 5 sao chu đáo, tận tâm',
      'Thực đơn đặc sản tươi sống chế biến theo yêu cầu riêng'
    ],
    fixedPackageName: 'Gói Dịch vụ Riêng tư Phòng VIP',
    fixedPackageDesc: 'Không gian tiệc riêng tư sang trọng cho 10 - 50 khách (Lưu ý: Không sử dụng loa đài).',
    fixedPackageListedTotal: 2000000,
    fixedPackagePromoPrice: 1000000,
    fixedPackageDiscountNote: 'Phí dịch vụ phòng VIP',
    fixedPackageItems: [
      { name: 'Bàn ghế đón tiếp & trang trí tiệc riêng tư sang trọng', unit: 'Phòng', qty: 1, unitPrice: 500000, totalPrice: 500000 },
      { name: 'Hoa lụa trang trí bàn tiệc cao cấp', unit: 'Bộ', qty: 1, unitPrice: 400000, totalPrice: 400000 },
      { name: 'Máy chiếu trình chiếu chất lượng cao (nếu yêu cầu)', unit: 'Bộ', qty: 1, unitPrice: 500000, totalPrice: 500000 },
      { name: 'Không gian máy lạnh 2 chiều riêng tư, đẳng cấp', unit: 'Phòng', qty: 1, unitPrice: 300000, totalPrice: 300000 },
      { name: 'Đội ngũ nhân viên phục vụ tận bàn chu đáo', unit: 'Nhóm', qty: 1, unitPrice: 300000, totalPrice: 300000 }
    ]
  }
];

const SET_MENUS_18 = [
  {
    name: 'SET MENU TIỆC 1',
    price: 320000,
    priceLabel: '320.000 VNĐ / 1 KHÁCH',
    dishes: [
      { type: 'Khai vị', name: 'Súp hải sản rong biển' },
      { type: 'Khai vị', name: 'Salad rau má bắp bò muối' },
      { type: 'Món chính', name: 'Cá quả nướng dân tộc' },
      { type: 'Món chính', name: 'Bò xào lúc lắc hạnh nhân' },
      { type: 'Món chính', name: 'Gà rút xương sốt xì dầu' },
      { type: 'Món chính', name: 'Mực một nắng xào cần Mỹ' },
      { type: 'Món chính', name: 'Chân giò hầm sen nấm' },
      { type: 'Món củ', name: 'Rau củ luộc chấm kho quẹt' },
      { type: 'Canh', name: 'Canh măng mọc' },
      { type: 'Cơm / Xôi', name: 'Cơm tám thơm' },
      { type: 'Cơm / Xôi', name: 'Xôi sen dừa' },
      { type: 'Tráng miệng', name: 'Kem Caramel' }
    ]
  },
  {
    name: 'SET MENU TIỆC 2',
    price: 340000,
    priceLabel: '340.000 VNĐ / 1 KHÁCH',
    dishes: [
      { type: 'Khai vị', name: 'Súp tôm nấm' },
      { type: 'Khai vị', name: 'Salad lườn ngỗng xông khói' },
      { type: 'Món chính', name: 'Cá quả hấp kiểu Thái' },
      { type: 'Món chính', name: 'Bê tái chanh' },
      { type: 'Món chính', name: 'Gà rút xương sốt nấm' },
      { type: 'Món chính', name: 'Tôm thẻ 6 hoa chiên giòn' },
      { type: 'Món chính', name: 'Hải sản xào sốt X.O' },
      { type: 'Món củ', name: 'Rau xào theo mùa' },
      { type: 'Canh', name: 'Canh mọc hải sản' },
      { type: 'Cơm / Xôi', name: 'Cơm tám thơm' },
      { type: 'Cơm / Xôi', name: 'Xôi Hoàng Phố ruốc bông' },
      { type: 'Tráng miệng', name: 'Dưa hấu' }
    ]
  },
  {
    name: 'SET MENU TIỆC 3',
    price: 345000,
    priceLabel: '345.000 VNĐ / 1 KHÁCH',
    dishes: [
      { type: 'Khai vị', name: 'Súp tôm rong biển' },
      { type: 'Khai vị', name: 'Nộm cổ hũ dừa tôm thịt' },
      { type: 'Món chính', name: 'Cá trắm hấp mẻ' },
      { type: 'Món chính', name: 'Dê chiên riềng' },
      { type: 'Món chính', name: 'Gà hấp lá chanh' },
      { type: 'Món chính', name: 'Bò sốt tiêu đen + Bánh bao' },
      { type: 'Món chính', name: 'Hải sản xào sốt X.O' },
      { type: 'Món củ', name: 'Rau xào theo mùa' },
      { type: 'Canh', name: 'Canh mọc hải sản' },
      { type: 'Cơm / Xôi', name: 'Cơm tám thơm' },
      { type: 'Cơm / Xôi', name: 'Xôi cốm vò' },
      { type: 'Tráng miệng', name: 'Nho Mỹ' }
    ]
  },
  {
    name: 'SET MENU TIỆC 4',
    price: 375000,
    priceLabel: '375.000 VNĐ / 1 KHÁCH',
    dishes: [
      { type: 'Khai vị', name: 'Súp hải sản ngó xuân' },
      { type: 'Khai vị', name: 'Nộm rau má bắp bò muối' },
      { type: 'Món chính', name: 'Cá lăng chiên riềng' },
      { type: 'Món chính', name: 'Tôm thẻ 6 hoa chiên hạnh nhân' },
      { type: 'Món chính', name: 'Gà rút xương sốt bát bảo' },
      { type: 'Món chính', name: 'Dê hấp lá tía tô' },
      { type: 'Món chính', name: 'Bắp bò xào cổ hũ dừa' },
      { type: 'Món củ', name: 'Rau xào theo mùa' },
      { type: 'Canh', name: 'Cá lăng om chuối đậu' },
      { type: 'Cơm / Xôi', name: 'Cơm tám thơm' },
      { type: 'Cơm / Xôi', name: 'Xôi sen dừa' },
      { type: 'Tráng miệng', name: 'Nho Mỹ' }
    ]
  },
  {
    name: 'SET MENU TIỆC 5',
    price: 395000,
    priceLabel: '395.000 VNĐ / 1 KHÁCH',
    dishes: [
      { type: 'Khai vị', name: 'Súp bò ngó xuân' },
      { type: 'Khai vị', name: 'Salad cá ngừ' },
      { type: 'Món chính', name: 'Gà rút xương xốt nấm' },
      { type: 'Món chính', name: 'Cá lăng rang muối' },
      { type: 'Món chính', name: 'Tôm phượng hoàng (5 hoa)' },
      { type: 'Món chính', name: 'Bò cuộn măng tây sốt tiêu' },
      { type: 'Món chính', name: 'Hải sản xào ngồng tỏi' },
      { type: 'Món củ', name: 'Rau xào theo mùa' },
      { type: 'Canh', name: 'Cá lăng om chuối đậu' },
      { type: 'Cơm / Xôi', name: 'Cơm tám thơm' },
      { type: 'Cơm / Xôi', name: 'Xôi chả mực' },
      { type: 'Tráng miệng', name: 'Nho Mỹ' }
    ]
  },
  {
    name: 'SET MENU TIỆC 6',
    price: 405000,
    priceLabel: '405.000 VNĐ / 1 KHÁCH',
    dishes: [
      { type: 'Khai vị', name: 'Súp tôm ngó xuân' },
      { type: 'Khai vị', name: 'Salad trứng cá hồi' },
      { type: 'Món chính', name: 'Cá lăng hấp xì dầu' },
      { type: 'Món chính', name: 'Bò hầm rượu vang + Bánh mì' },
      { type: 'Món chính', name: 'Dê hấp lá thơm' },
      { type: 'Món chính', name: 'Hải sâm tôm nõn xào nấm' },
      { type: 'Món chính', name: 'Gà rút xương xốt nấm' },
      { type: 'Món củ', name: 'Rau củ luộc' },
      { type: 'Canh', name: 'Canh mọc bò viên' },
      { type: 'Cơm / Xôi', name: 'Cơm tám thơm' },
      { type: 'Cơm / Xôi', name: 'Xôi chim câu' },
      { type: 'Tráng miệng', name: 'Nho Mỹ' }
    ]
  },
  {
    name: 'SET MENU TIỆC 7',
    price: 415000,
    priceLabel: '415.000 VNĐ / 1 KHÁCH',
    dishes: [
      { type: 'Khai vị', name: 'Súp lươn nấm thả' },
      { type: 'Khai vị', name: 'Salad trứng cá hồi' },
      { type: 'Món chính', name: 'Gà rút xương sốt sâm nấm' },
      { type: 'Món chính', name: 'Ba ba om chuối đậu (1.5kg)' },
      { type: 'Món chính', name: 'Dê hấp lá hương' },
      { type: 'Món chính', name: 'Tôm 5 hoa chiên trứng muối' },
      { type: 'Món chính', name: 'Hải sâm tôm nõn xào xốt X.O' },
      { type: 'Món củ', name: 'Củ quả luộc' },
      { type: 'Món ăn phụ', name: 'Bánh bí chiên' },
      { type: 'Cơm / Xôi', name: 'Cơm tám thơm' },
      { type: 'Cơm / Xôi', name: 'Xôi Hoàng Phố' },
      { type: 'Tráng miệng', name: 'Bưởi da xanh' }
    ]
  },
  {
    name: 'SET MENU TIỆC 8',
    price: 440000,
    priceLabel: '440.000 VNĐ / 1 KHÁCH',
    dishes: [
      { type: 'Khai vị', name: 'Súp gà hải sâm' },
      { type: 'Khai vị', name: 'Salad cá hồi chiên giòn' },
      { type: 'Món chính', name: 'Gà hấp rút xương xốt nấm' },
      { type: 'Món chính', name: 'Cá lăng nướng dân tộc' },
      { type: 'Món chính', name: 'Tôm 7 hoa chiên hạnh nhân' },
      { type: 'Món chính', name: 'Dê chiên riềng' },
      { type: 'Món chính', name: 'Cồi điệp sốt nấm bông cải' },
      { type: 'Món củ', name: 'Rau xào theo mùa' },
      { type: 'Canh', name: 'Canh mọc bò viên' },
      { type: 'Cơm / Xôi', name: 'Cơm tám thơm' },
      { type: 'Cơm / Xôi', name: 'Xôi cốm dẻo' },
      { type: 'Tráng miệng', name: 'Nho Mỹ' }
    ]
  },
  {
    name: 'SET MENU TIỆC 9',
    price: 445000,
    priceLabel: '445.000 VNĐ / 1 KHÁCH',
    dishes: [
      { type: 'Khai vị', name: 'Súp gà hải sâm' },
      { type: 'Khai vị', name: 'Salad rau mầm bắp bò' },
      { type: 'Món chính', name: 'Cá chình rang muối' },
      { type: 'Món chính', name: 'Ba ba om chuối đậu (1.3kg)' },
      { type: 'Món chính', name: 'Gà rút xương sốt sen nấm' },
      { type: 'Món chính', name: 'Cồi điệp xốt nấm đông trùng' },
      { type: 'Món chính', name: 'Dê hấp lá thơm' },
      { type: 'Món củ', name: 'Rau củ luộc' },
      { type: 'Món ăn phụ', name: 'Bánh bí chiên' },
      { type: 'Cơm / Xôi', name: 'Cơm tám' },
      { type: 'Cơm / Xôi', name: 'Xôi Hoàng Phố ruốc bông' },
      { type: 'Tráng miệng', name: 'Bưởi da xanh' }
    ]
  },
  {
    name: 'SET MENU TIỆC 10',
    price: 465000,
    priceLabel: '465.000 VNĐ / 1 KHÁCH',
    dishes: [
      { type: 'Khai vị', name: 'Súp cua gỡ rong biển' },
      { type: 'Khai vị', name: 'Salad rau mầm bò chiên cay' },
      { type: 'Món chính', name: 'Cá chình chiên riềng' },
      { type: 'Món chính', name: 'Gà hấp rút xương xốt nấm' },
      { type: 'Món chính', name: 'Tôm 7 hoa chiên hạnh nhân' },
      { type: 'Món chính', name: 'Dê ủ trấu' },
      { type: 'Món chính', name: 'Hải sản xào cần Mỹ' },
      { type: 'Món củ', name: 'Rau xào theo mùa' },
      { type: 'Canh', name: 'Cá chình om chuối đậu' },
      { type: 'Cơm / Xôi', name: 'Cơm tám thơm' },
      { type: 'Cơm / Xôi', name: 'Xôi cá rô' },
      { type: 'Tráng miệng', name: 'Bưởi da xanh' }
    ]
  },
  {
    name: 'SET MENU TIỆC 11',
    price: 475000,
    priceLabel: '475.000 VNĐ / 1 KHÁCH',
    dishes: [
      { type: 'Khai vị', name: 'Súp cua gỡ rong biển' },
      { type: 'Khai vị', name: 'Salad cá hồi chiên giòn' },
      { type: 'Món chính', name: 'Cá song hấp kiểu Thái' },
      { type: 'Món chính', name: 'Chả cua bọc giấy bạc' },
      { type: 'Món chính', name: 'Gà rút xương xốt nấm' },
      { type: 'Món chính', name: 'Dê ủ trấu' },
      { type: 'Món chính', name: 'Bò Nhật xào hạnh nhân' },
      { type: 'Món củ', name: 'Rau xào theo mùa' },
      { type: 'Canh', name: 'Canh mọc hải sản' },
      { type: 'Cơm / Xôi', name: 'Cơm tám thơm' },
      { type: 'Cơm / Xôi', name: 'Xôi Hoàng Phố ruốc bông' },
      { type: 'Tráng miệng', name: 'Bưởi da xanh' }
    ]
  },
  {
    name: 'SET MENU TIỆC 12',
    price: 510000,
    priceLabel: '510.000 VNĐ / 1 KHÁCH',
    dishes: [
      { type: 'Khai vị', name: 'Súp hải sản bạch ngọc' },
      { type: 'Khai vị', name: 'Salad trứng cá hồi' },
      { type: 'Món chính', name: 'Ba ba om chuối đậu (1.5kg)' },
      { type: 'Món chính', name: 'Gà rút xương xốt nấm' },
      { type: 'Món chính', name: 'Bò Fuji nướng xốt tiêu + Bánh mì' },
      { type: 'Món chính', name: 'Tôm 7 hoa chiên trứng muối' },
      { type: 'Món chính', name: 'Hải sản xào xốt X.O' },
      { type: 'Món củ', name: 'Rau củ luộc chấm kho quẹt' },
      { type: 'Món ăn phụ', name: 'Nem hải sản' },
      { type: 'Cơm / Xôi', name: 'Cơm tám thơm' },
      { type: 'Cơm / Xôi', name: 'Xôi chim câu' },
      { type: 'Tráng miệng', name: 'Nho Mỹ' }
    ]
  },
  {
    name: 'SET MENU TIỆC 13',
    price: 515000,
    priceLabel: '515.000 VNĐ / 1 KHÁCH',
    dishes: [
      { type: 'Khai vị', name: 'Súp lươn nấm thả' },
      { type: 'Khai vị', name: 'Nộm cổ hũ dừa tôm thịt' },
      { type: 'Món chính', name: 'Cá hồi sốt chanh leo' },
      { type: 'Món chính', name: 'Gà rút xương xốt nấm' },
      { type: 'Món chính', name: 'Tôm 7 hoa chiên hạnh nhân' },
      { type: 'Món chính', name: 'Dê hấp lá é' },
      { type: 'Món chính', name: 'Cồi điệp hải sâm sốt nấm đông trùng' },
      { type: 'Món củ', name: 'Củ quả luộc' },
      { type: 'Canh', name: 'Lươn om chuối đậu' },
      { type: 'Cơm / Xôi', name: 'Cơm tám thơm' },
      { type: 'Cơm / Xôi', name: 'Xôi cốm vò' },
      { type: 'Tráng miệng', name: 'Bưởi da xanh' }
    ]
  },
  {
    name: 'SET MENU TIỆC 14',
    price: 540000,
    priceLabel: '540.000 VNĐ / 1 KHÁCH',
    dishes: [
      { type: 'Khai vị', name: 'Súp dê bát bảo' },
      { type: 'Khai vị', name: 'Salad bắp bò muối' },
      { type: 'Món chính', name: 'Cá chình nướng dân tộc' },
      { type: 'Món chính', name: 'Tôm sú 1 lạng bỏ lò phomai' },
      { type: 'Món chính', name: 'Chả ốc hương lá lốt' },
      { type: 'Món chính', name: 'Cồi điệp xốt nấm đông trùng' },
      { type: 'Món chính', name: 'Gà rút xương sốt lá é' },
      { type: 'Món củ', name: 'Rau củ luộc' },
      { type: 'Canh', name: 'Canh lươn hoa chuối' },
      { type: 'Cơm / Xôi', name: 'Cơm tám thơm' },
      { type: 'Cơm / Xôi', name: 'Xôi vò hạt sen' },
      { type: 'Tráng miệng', name: 'Bưởi da xanh' }
    ]
  },
  {
    name: 'SET MENU TIỆC 15',
    price: 540000,
    priceLabel: '540.000 VNĐ / 1 KHÁCH',
    dishes: [
      { type: 'Khai vị', name: 'Súp cua gỡ ngó xuân' },
      { type: 'Khai vị', name: 'Salad trứng cá hồi' },
      { type: 'Món chính', name: 'Cá hồi áp chảo xốt xì dầu' },
      { type: 'Món chính', name: 'Tôm 7 hoa chiên hạnh nhân' },
      { type: 'Món chính', name: 'Gà rút xương sốt sâm nấm' },
      { type: 'Món chính', name: 'Ba ba om chuối đậu (1.3kg)' },
      { type: 'Món chính', name: 'Mực một nắng xào ngồng tỏi' },
      { type: 'Món củ', name: 'Rau củ luộc' },
      { type: 'Món ăn phụ', name: 'Nem hải sản' },
      { type: 'Cơm / Xôi', name: 'Cơm tám thơm' },
      { type: 'Cơm / Xôi', name: 'Xôi Hoàng Phố' },
      { type: 'Tráng miệng', name: 'Nho Mỹ' }
    ]
  },
  {
    name: 'SET MENU TIỆC 16',
    price: 590000,
    priceLabel: '590.000 VNĐ / 1 KHÁCH',
    dishes: [
      { type: 'Khai vị', name: 'Súp bò ngó xuân' },
      { type: 'Khai vị', name: 'Salad trứng cá hồi' },
      { type: 'Món chính', name: 'Cá hồi chiên hạnh nhân' },
      { type: 'Món chính', name: 'Ba ba om chuối đậu (1.3kg)' },
      { type: 'Món chính', name: 'Tôm 1 lạng bỏ lò phomai' },
      { type: 'Món chính', name: 'Bò Nhật xào măng tây' },
      { type: 'Món chính', name: 'Gà rút xương sốt bát bảo' },
      { type: 'Món củ', name: 'Rau củ luộc chấm kho quẹt' },
      { type: 'Món ăn phụ', name: 'Bánh bí chiên' },
      { type: 'Cơm / Xôi', name: 'Cơm tám' },
      { type: 'Cơm / Xôi', name: 'Xôi chả mực Hạ Long' },
      { type: 'Tráng miệng', name: 'Nho Mỹ' }
    ]
  },
  {
    name: 'SET MENU TIỆC 17',
    price: 660000,
    priceLabel: '660.000 VNĐ / 1 KHÁCH',
    dishes: [
      { type: 'Khai vị', name: 'Súp gà sâm tươi' },
      { type: 'Khai vị', name: 'Salad rau má trứng cá hồi' },
      { type: 'Món chính', name: 'Nem cua bể chiên giòn' },
      { type: 'Món chính', name: 'Cá hồi xốt chanh leo' },
      { type: 'Món chính', name: 'Ba ba nướng lá lốt (1.5kg)' },
      { type: 'Món chính', name: 'Tôm sú chiên bơ tỏi (Tôm 1 lạng)' },
      { type: 'Món chính', name: 'Vịt trời hấp lá thơm (rút xương)' },
      { type: 'Món chính', name: 'Bò Fuji nướng xốt tiêu' },
      { type: 'Món củ', name: 'Ngó xuân xào tỏi' },
      { type: 'Canh', name: 'Canh mọc hải sản' },
      { type: 'Cơm / Xôi', name: 'Xôi chim câu' },
      { type: 'Cơm / Xôi', name: 'Cơm tám' },
      { type: 'Tráng miệng', name: 'Bưởi da xanh' }
    ]
  },
  {
    name: 'SET MENU TIỆC 18',
    price: 690000,
    priceLabel: '690.000 VNĐ / 1 KHÁCH',
    dishes: [
      { type: 'Khai vị', name: 'Súp nấm bào ngư' },
      { type: 'Khai vị', name: 'Salad lườn ngỗng xông khói' },
      { type: 'Món chính', name: 'Nem cá chiên giòn' },
      { type: 'Món chính', name: 'Bò Fuji nướng xốt tiêu + Bánh mì' },
      { type: 'Món chính', name: 'Cá hồi áp chảo xốt xì dầu Nhật' },
      { type: 'Món chính', name: 'Tôm 1 lạng chiên hạnh nhân' },
      { type: 'Món chính', name: 'Chim câu quay' },
      { type: 'Món chính', name: 'Cồi điệp sốt X.O' },
      { type: 'Món củ', name: 'Rau củ luộc ngũ sắc' },
      { type: 'Canh', name: 'Canh nấm hải sản' },
      { type: 'Cơm / Xôi', name: 'Xôi sen dừa' },
      { type: 'Cơm / Xôi', name: 'Cơm tám' },
      { type: 'Tráng miệng', name: 'Bưởi da xanh' }
    ]
  }
];

const SPECIALTY_MENUS_6 = [
  {
    name: 'MENU CÁ LĂNG / CÁ TRẮM',
    subtitle: 'Cá tươi chọn lọc chế biến 6 món độc đáo',
    dishes: ['1. Súp cá tươi', '2. Gỏi cá chanh ớt', '3. Cá xào nấm đông cô', '4. Rang muối thảo mộc / Hấp Hồng Kông', '5. Nướng muối ớt dân tộc', '6. Lẩu cá măng chua + Bún']
  },
  {
    name: 'MENU BA BA HOÀNG GIA',
    subtitle: 'Ba ba sông trọn vị 6 món bổ dưỡng',
    dishes: ['1. Rượu tiết mật ba ba', '2. Ba ba tiềm thuốc bắc', '3. Ba ba xào gừng tươi', '4. Nướng lá lốt thơm lừng', '5. Ba ba rang muối hột', '6. Om chuối đậu + Bún + Hoa chuối']
  },
  {
    name: 'MENU DÚI NÚI',
    subtitle: 'Đặc sản dúi rừng 5 món hấp dẫn',
    dishes: ['1. Tiết canh dúi', '2. Dúi hấp lá tía tô', '3. Dúi xào lăn', '4. Lẩu dúi rau má', '5. Lòng dúi xào dưa chua']
  },
  {
    name: 'MENU VỊT TRỜI',
    subtitle: 'Vịt trời tự nhiên 5 món thơm ngọt',
    dishes: ['1. Tiết canh vịt trời', '2. Lòng xào giá hẹ', '3. Vịt trời hấp gừng', '4. Vịt trời nấu chao', '5. Vịt trời quay da giòn']
  },
  {
    name: 'MENU LỢN MÁN MẸT',
    subtitle: 'Lợn mán cắp nách 10 món đặc sắc',
    dishes: ['1. Tiết canh lợn mán', '2. Lòng nhồi đỗ phộng', '3. Cháo lòng', '4. Xào lăn sả ớt', '5. Lợn mán hấp lá mớ', '6. Chao dầu', '7. Tiết xương xông', '8. Nướng riềng mẻ', '9. Nhựa mận + Bánh mì', '10. Canh xương măng + Bún']
  },
  {
    name: 'MENU BÊ TẢNG',
    subtitle: 'Bê tươi Nam Định 7 món đậm đà',
    dishes: ['1. Bê tái chanh', '2. Bê nướng tảng nguyên miếng', '3. Bê xào lăn', '4. Bê cháy tỏi', '5. Bê ủ muối thảo mộc', '6. Bê hầm vang đỏ + Bánh mì', '7. Bê nhúng me chua ngọt']
  }
];

const KIDS_MENUS = [
  {
    name: 'COMBO 1',
    subtitle: 'Dành cho học sinh cấp 1',
    price: 130000,
    priceLabel: '130.000 VNĐ / suất',
    dishes: ['Khoai tây chiên giòn', 'Thăn lợn chiên vừng', 'Cánh gà lắc phô mai', 'Thịt xiên nướng sốt BBQ', 'Cơm rang thập cẩm', 'Cơm cháy sốt bò bằm', 'Nước ngọt: Coca hoặc Nước cam lon']
  },
  {
    name: 'COMBO 2',
    subtitle: 'Dành cho học sinh cấp 1',
    price: 150000,
    priceLabel: '150.000 VNĐ / suất',
    dishes: ['Ngô chiên bơ', 'Khoai tây chiên', 'Mực chiên bơ tỏi', 'Đùi gà chiên giòn', 'Sườn nướng BBQ', 'Cơm rang thập cẩm', 'Mỳ Ý sốt bò bằm', 'Nước ngọt: Coca hoặc Nước cam lon']
  },
  {
    name: 'COMBO 3',
    subtitle: 'Dành cho học sinh cấp 1 & 2',
    price: 160000,
    priceLabel: '160.000 VNĐ / suất',
    dishes: ['Ngô chiên bơ', 'Phô mai chiên giòn', 'Xúc xích lắc phô mai', 'Thăn heo chiên xù', 'Cơm cuộn Hàn Quốc', 'Mỳ xào bò hoặc Mỳ Ý sốt bò bằm', 'Cánh gà chiên mắm / chiên giòn', 'Tráng miệng: Bánh tuyết hoặc Caramel', 'Nước ngọt: Coca hoặc Nước cam lon']
  },
  {
    name: 'COMBO 4',
    subtitle: 'Dành cho học sinh cấp 1 & 2',
    price: 180000,
    priceLabel: '180.000 VNĐ / suất',
    dishes: ['Nem chua rán', 'Khoai tây chiên lắc phô mai', 'Sườn rang muối hoặc Sườn nướng thảo mộc', 'Xúc xích sốt phô mai bơ tỏi', 'Gà xiên nướng sốt BBQ', 'Cơm rang thập cẩm', 'Mỳ Ý sốt bò bằm hoặc Mỳ xào', 'Tráng miệng: Kem Caramel', 'Nước ngọt: Coca hoặc Nước cam lon']
  },
  {
    name: 'COMBO 5',
    subtitle: 'Dành cho học sinh cấp 1 & 2',
    price: 190000,
    priceLabel: '190.000 VNĐ / suất',
    dishes: ['Ngô chiên bơ', 'Khoai tây chiên phô mai', 'Pizza Hải sản cỡ vừa', 'Gà chiên lắc phô mai', 'Mỳ Ý sốt bò bằm Bolognese', 'Bánh ngọt tráng miệng', 'Nước ép trái cây / Nước ngọt lon']
  },
  {
    name: 'COMBO 6',
    subtitle: 'Dành cho học sinh cấp 2 & 3',
    price: 200000,
    priceLabel: '200.000 VNĐ / suất',
    dishes: ['Khoai tây chiên lắc phô mai', 'Bánh bí chiên', 'Má đào nướng thảo mộc', 'Gà rang muối', 'Ếch chiên bơ', 'Xúc xích sốt phô mai + bánh mì', 'Cơm rang thập cẩm', 'Xôi chim chiên giòn', 'Đồ uống: Coca hoặc Nước cam lon']
  },
  {
    name: 'COMBO 7',
    subtitle: 'Dành cho học sinh cấp 2 & 3',
    price: 220000,
    priceLabel: '220.000 VNĐ / suất',
    dishes: ['Ngô chiên', 'Bánh bí chiên', 'Sườn nướng', 'Mực chiên bơ', 'Bò chiên kiểu Thái', 'Lẩu riêu cua bắp bò hoặc Lẩu Thái', 'Tráng miệng: Sữa chua', 'Đồ uống: Coca hoặc Nước cam lon']
  }
];

const ALACARTE_3_SECTIONS = [
  {
    name: 'I. KHAI VỊ & SALAD',
    subtitle: 'Các món súp nóng hổi, salad và nộm khai vị tinh tế',
    dishes: [
      {
        subTitle: 'Súp Khai Vị Bổ Dưỡng',
        dishes: [
          'Súp gà ngô nấm', 'Súp gà nấm đông trùng', 'Súp gà Hoàng Kim', 'Súp gà hải sâm', 'Súp dê bát bảo', 'Súp dê nấm tươi', 'Súp bò nấm tươi', 'Súp cua gỡ nấm tuyết', 'Súp cua gỡ rong biển', 'Súp cua gỡ măng tây', 'Súp nấm cua gỡ', 'Súp cua gỡ thảo mộc', 'Súp nấm Bạch Ngọc', 'Súp tôm nấm', 'Súp tôm bí đỏ', 'Súp lươn bát bảo', 'Súp bào ngư nấm đông trùng', 'Súp bào ngư nấm đông cô', 'Súp gà yến sâm'
        ]
      },
      {
        subTitle: 'Salad & Nộm Tươi Mát',
        dishes: [
          'Salad rau xanh bắp bò muối', 'Salad trứng cá hồi', 'Salad cá hồi chiên giòn', 'Salad lườn ngỗng xông khói', 'Salad rau mầm', 'Salad cá ngừ', 'Salad rau má bắp bò', 'Nộm bắp bò hoa chuối', 'Nộm bò nướng cay', 'Nộm miến hải sản sốt Thái', 'Nộm hải sản sốt Thái', 'Nộm gà hoa chuối', 'Nộm cổ hũ dừa tôm thịt', 'Nộm sứa hoa chuối', 'Nộm bắp bò rau tiến vua', 'Nộm rau tiến vua tai heo'
        ]
      }
    ]
  },
  {
    name: 'II. MÓN CHÍNH & LẨU',
    subtitle: 'Đặc sản Hải sản, Bò - Bê - Dê - Lợn mán, Canh xào và Lẩu tươi nóng',
    dishes: [
      {
        subTitle: 'Đặc Sản Cá & Ba Ba Sông',
        dishes: [
          'Cá lăng chiên riềng mẻ', 'Cá lăng nướng dân tộc', 'Cá lăng om chuối đậu', 'Cá lăng hấp Hồng Kông nguyên con', 'Cá quả nướng mắm ớt', 'Cá quả hấp Thái', 'Cá trắm hấp mẻ', 'Ba ba rang muối hột', 'Ba ba om chuối đậu + Bún', 'Ba ba xào gừng tươi', 'Ba ba nướng lá lốt'
        ]
      },
      {
        subTitle: 'Các Món Bò, Bê & Dê Núi',
        dishes: [
          'Bò xào lúc lắc hạnh nhân', 'Bò sốt tiêu đen + Bánh bao chiên', 'Bắp bò xào cổ hũ dừa', 'Bê tái chanh Nam Định', 'Bê nướng tảng nguyên miếng', 'Bê xào lăn sả ớt', 'Bê cháy tỏi', 'Bê ủ muối thảo mộc', 'Bê hầm vang đỏ + Bánh mì', 'Dê chiên riềng', 'Dê hấp lá tía tô', 'Dê nướng tảng mạ vàng', 'Dê tái chanh'
        ]
      },
      {
        subTitle: 'Tôm, Bề Bề, Ếch & Chân Giò / Sườn',
        dishes: [
          'Tôm thẻ 6 hoa chiên giòn', 'Tôm thẻ chiên hạnh nhân', 'Tôm sú bỏ lò phô mai Pháp', 'Tôm chiên hoàng kim trứng muối', 'Bề bề rang muối hột', 'Bề bề hấp sả ớt', 'Hải sản xào sốt X.O', 'Ếch rang muối thảo mộc', 'Ếch xào măng củ', 'Chân giò hầm sen nấm', 'Chân giò nướng giòn da', 'Sườn nướng sốt BBQ', 'Sườn rang muối'
        ]
      },
      {
        subTitle: 'Canh, Xào & Các Loại Lẩu Tươi',
        dishes: [
          'Canh măng mọc', 'Canh mọc hải sản', 'Rau củ luộc chấm kho quẹt', 'Rau xào theo mùa', 'Măng tây xào tỏi', 'Lẩu cá lăng măng chua', 'Lẩu hải sản thập cẩm', 'Lẩu riêu cua bắp bò', 'Lẩu dê núi tía tô'
        ]
      }
    ]
  },
  {
    name: 'III. TRÁNG MIỆNG',
    subtitle: 'Hoa quả tươi theo mùa, bánh ngọt và kem chè tráng miệng thanh mát',
    dishes: [
      {
        subTitle: 'Hoa Quả Tươi & Món Ngọt',
        dishes: [
          'Bưởi da xanh', 'Nho Mỹ nhập khẩu', 'Nho xanh nhập khẩu', 'Cam Canh ngọt', 'Chuối ngự Nam Định', 'Hoa quả tươi theo mùa', 'Sữa chua', 'Kem Caramel', 'Bánh tuyết Mochi'
        ]
      }
    ]
  }
];

const BEVERAGES_LIST = [
  { name: 'Coca', category: 'Nước ngọt & Nước lọc', price: 15000, unit: 'lon', priceLabel: '15.000/lon', isCorkageFee: false },
  { name: 'Nước cam', category: 'Nước ngọt & Nước lọc', price: 12000, unit: 'lon', priceLabel: '12.000/lon', isCorkageFee: false },
  { name: '7 up', category: 'Nước ngọt & Nước lọc', price: 12000, unit: 'lon', priceLabel: '12.000/lon', isCorkageFee: false },
  { name: 'Bò húc', category: 'Nước ngọt & Nước lọc', price: 18000, unit: 'lon', priceLabel: '18.000/lon', isCorkageFee: false },
  { name: 'Rượu ngâm (táo mèo, đỗ đen, ba kích, xuyên đá)', category: 'Rượu', price: 120000, unit: 'lít', priceLabel: '120.000/lít', isCorkageFee: false },
  { name: 'Dasani', category: 'Nước ngọt & Nước lọc', price: 10000, unit: 'chai', priceLabel: '10.000/chai', isCorkageFee: false },
  { name: 'Vodka đen', category: 'Rượu', price: 230000, unit: 'chai', priceLabel: '230.000/chai', isCorkageFee: false },
  { name: 'Vodka xanh', category: 'Rượu', price: 120000, unit: 'chai', priceLabel: '120.000/chai', isCorkageFee: false },
  { name: 'Vodka men', category: 'Rượu', price: 110000, unit: 'chai', priceLabel: '110.000/chai', isCorkageFee: false },
  { name: 'Heineken', category: 'Bia', price: 30000, unit: 'chai', priceLabel: '30.000/chai', isCorkageFee: false },
  { name: 'Sài gòn lùn', category: 'Bia', price: 20000, unit: 'chai', priceLabel: '20.000/chai', isCorkageFee: false },
  { name: 'Tiger', category: 'Bia', price: 25000, unit: 'chai', priceLabel: '25.000/chai', isCorkageFee: false },
  { name: 'Rượu mạnh', category: 'Rượu', price: 0, unit: 'chai', priceLabel: 'Liên hệ', isCorkageFee: false },
  { name: 'Rượu vang', category: 'Rượu', price: 0, unit: 'chai', priceLabel: 'Liên hệ', isCorkageFee: false },
  // 5 mục Phí mang đồ vào
  { name: 'Rượu ngâm', category: 'Phí mang vào', price: 30000, unit: 'lít', priceLabel: '30.000/lít', isCorkageFee: true },
  { name: 'Rượu vodka', category: 'Phí mang vào', price: 7000, unit: 'người', priceLabel: '7.000/người', isCorkageFee: true },
  { name: 'Rượu vang', category: 'Phí mang vào', price: 15000, unit: 'người', priceLabel: '15.000/người', isCorkageFee: true },
  { name: 'Rượu mạnh', category: 'Phí mang vào', price: 20000, unit: 'người', priceLabel: '20.000/người', isCorkageFee: true },
  { name: 'Bia, nước ngọt, nước lọc', category: 'Phí mang vào', price: 10000, unit: 'người', priceLabel: '10.000/người', isCorkageFee: true }
];

const ADDONS_DATA = [
  {
    name: 'Thêm Trang Trí Theo Yêu Cầu',
    category: 'Trang trí theo yêu cầu',
    price: 0,
    unit: 'Gói',
    priceLabel: 'Liên hệ',
    description: 'Liên hệ tư vấn concept & báo giá riêng'
  },
  {
    name: 'Nhạc công Keyboard',
    category: 'Giải trí nâng cao',
    price: 800000,
    unit: 'người',
    priceLabel: '800.000 VNĐ / người',
    description: '800.000 VNĐ / người'
  },
  {
    name: 'Ca sĩ (Hát 3 bài)',
    category: 'Giải trí nâng cao',
    price: 800000,
    unit: 'ca sĩ',
    priceLabel: '800.000 VNĐ / ca sĩ',
    description: '800.000 VNĐ / người (hát 3 bài)'
  },
  {
    name: 'Người dẫn chương trình (MC)',
    category: 'Giải trí nâng cao',
    price: 800000,
    unit: 'người',
    priceLabel: '800.000 VNĐ / người',
    description: '800.000 VNĐ / người'
  },
  {
    name: 'Thiên thần (1 cặp)',
    category: 'Giải trí nâng cao',
    price: 1000000,
    unit: 'cặp',
    priceLabel: '1.000.000 VNĐ / cặp',
    description: '1.000.000 VNĐ / cặp'
  },
  {
    name: 'Ban nhạc Saxophone',
    category: 'Giải trí nâng cao',
    price: 5000000,
    unit: 'ban',
    priceLabel: '5.000.000 VNĐ / ban',
    description: '5.000.000 VNĐ / ban'
  },
  {
    name: 'Ban nhạc tứ tấu',
    category: 'Giải trí nâng cao',
    price: 14000000,
    unit: 'ban',
    priceLabel: '14.000.000 VNĐ / ban',
    description: '14.000.000 VNĐ / ban'
  },
  {
    name: 'Vòng ánh sáng laser trao nhẫn',
    category: 'Phụ kiện & Hiệu ứng',
    price: 700000,
    unit: 'lần',
    priceLabel: '700.000 VNĐ / lần',
    description: '700.000 VNĐ / lần (Tặng miễn phí tiệc chốt > 400 khách)'
  },
  {
    name: 'Bóng bay kích nổ (Làm từ 4 quả)',
    category: 'Phụ kiện & Hiệu ứng',
    price: 900000,
    unit: 'quả',
    priceLabel: '900.000 VNĐ / quả',
    description: '900.000 VNĐ / quả (Làm từ 4 quả)'
  },
  {
    name: 'Flycam trao nhẫn cưới',
    category: 'Phụ kiện & Hiệu ứng',
    price: 1000000,
    unit: 'lần',
    priceLabel: '1.000.000 VNĐ / lần',
    description: '1.000.000 VNĐ / lần'
  },
  {
    name: 'Bướm dẫn đường cô dâu',
    category: 'Phụ kiện & Hiệu ứng',
    price: 3000000,
    unit: 'con',
    priceLabel: '3.000.000 VNĐ / con',
    description: '3.000.000 VNĐ / con'
  },
  {
    name: 'Rót gạo / Tranh cát',
    category: 'Phụ kiện & Hiệu ứng',
    price: 800000,
    unit: 'hộp',
    priceLabel: '800.000 VNĐ / hộp',
    description: '800.000 VNĐ / Hộp kỷ niệm'
  },
  {
    name: 'Tưới cây hạnh phúc',
    category: 'Phụ kiện & Hiệu ứng',
    price: 500000,
    unit: 'lần',
    priceLabel: '500.000 VNĐ / lần',
    description: '500.000 VNĐ / lần'
  },
  {
    name: 'Múa lân sung hỷ',
    category: 'Giải trí nâng cao',
    price: 0,
    unit: 'lần',
    priceLabel: 'Liên hệ',
    description: 'Liên hệ báo giá theo kịch bản & số lượng lân'
  },
  {
    name: 'Photobooth Gói 1 (1.5 giờ, 200 ảnh nhỏ/100 ảnh to)',
    category: 'Photobooth',
    price: 3400000,
    unit: 'máy',
    priceLabel: '3.400.000 VNĐ / máy',
    description: '3.400.000 VNĐ / máy (Gồm 1 nhân viên, file mềm, phụ kiện checkin, sổ lưu giữ)'
  },
  {
    name: 'Photobooth Gói 2 (2 giờ, Không giới hạn ảnh)',
    category: 'Photobooth',
    price: 4000000,
    unit: 'máy',
    priceLabel: '4.000.000 VNĐ / máy',
    description: '4.000.000 VNĐ / máy (Gồm 1 nhân viên, file mềm, phụ kiện checkin, sổ lưu giữ)'
  },
  {
    name: 'Photobooth Gói 3 (3 giờ, Không giới hạn ảnh)',
    category: 'Photobooth',
    price: 5000000,
    unit: 'máy',
    priceLabel: '5.000.000 VNĐ / máy',
    description: '5.000.000 VNĐ / máy (Gồm 1 nhân viên, file mềm, phụ kiện checkin, sổ lưu giữ)'
  }
];

const SAMPLE_POSTS = [
  {
    title: 'Kinh nghiệm chọn sảnh tiệc cưới phù hợp quy mô khách tại Golden Palace Nam Định',
    slug: 'kinh-nghiem-chon-sanh-tiec-cuoi-golden-palace-nam-dinh',
    category: 'Kinh nghiệm cưới',
    type: 'NEWS',
    excerpt: 'Hướng dẫn cô dâu chú rể và hai bên gia đình chọn đúng hội trường Tầng 2, Tầng 3, Tầng 4, Quầy Bar hay Phòng VIP theo số lượng mâm cỗ và ngân sách tối ưu.',
    image: '/images/hd-venues/tang-2-hd-15.jpg',
    metaTitle: 'Chọn sảnh tiệc cưới tại Golden Palace Nam Định theo số lượng khách',
    metaDescription: 'So sánh sức chứa, màn hình LED 30m², gói trang trí cố định của 5 không gian tại Golden Palace Nam Định (98 Đông A) giúp bạn chọn đúng sảnh tiệc.',
    author: 'Golden Palace Nam Định',
    published: true,
    content: `## 1. Xác định chính xác số lượng khách mời và số mâm dự kiến
Trước khi đi khảo sát hội trường, hai bên gia đình nên thống nhất danh sách khách mời dự kiến (tính theo mâm 10 người và cộng thêm khoảng 10% mâm dự phòng).

## 2. Đối chiếu quy mô với 5 không gian tại Golden Palace
- **Hội trường Tầng 2 (350 - 750 khách):** Trần cao 7m không cột chắn, màn hình LED P2.5 30m² và giàn đèn bướm pha lê lộng lẫy. Lý tưởng cho đại tiệc cưới hoặc hội nghị lớn.
- **Hội trường Tầng 3 (300 - 650 khách):** Phong cách tân cổ điển Rose Gold ấm cúng, LED 30m², giàn đèn chùm sang trọng.
- **Hội trường Tầng 4 (100 - 300 khách):** Không gian ấm cúng, màn LED 10m², tối ưu chi phí với gói cố định ưu đãi 85%.
- **Quầy Bar Tầng 1 (40 - 100 khách):** Phù hợp tiệc báo hỷ, tiệc sinh nhật hoặc after-party phong cách Lounge hiện đại.
- **Phòng VIP (10 - 50 khách):** Không gian riêng tư tuyệt đối cho tiệc gia đình, gặp mặt thông gia và tiếp khách cao cấp.

## 3. Tận dụng công cụ Dự toán Chi phí & E-Brochure Online
Bạn có thể mở trang [Dự toán Chi phí](/du-toan-chi-phi) để so sánh trực tiếp chi phí sảnh, thực đơn 18 Set Menu và các dịch vụ bổ sung chỉ trong 3 phút.`
  },
  {
    title: 'Lộ trình 3 giai đoạn chuẩn bị tiệc cưới hoàn hảo tại Golden Palace',
    slug: 'lo-trinh-3-giai-doan-chuan-bi-tiec-cuoi-golden-palace',
    category: 'Cẩm nang cưới',
    type: 'PROMOTION',
    excerpt: 'Tổng hợp đầy đủ 3 mốc thời gian vàng (Trước 3 tháng - Trước 1 tuần - Trước 1 ngày) giúp dâu rể và phụ huynh chuẩn bị chu toàn, không sót hạng mục.',
    image: '/images/hd-venues/tang-3-hd-14.jpg',
    metaTitle: 'Quy trình 3 giai đoạn đặt tiệc cưới chuẩn tại Golden Palace Nam Định',
    metaDescription: 'Chi tiết quy trình đặt tiệc cưới tại Golden Palace Nam Định: giữ ngày đẹp trước 3 tháng, chốt thực đơn trước 1 tuần và bàn giao media trước 1 ngày.',
    author: 'Golden Palace Nam Định',
    published: true,
    content: `## Giai đoạn 1: Trước 03 tháng — Giữ lịch ngày đẹp & Khảo sát sảnh
- Tham quan thực tế hội trường phù hợp với quy mô khách mời từ 8h00 - 21h00 hàng ngày tại 98 Đông A, KĐT Hòa Vượng, TP Nam Định.
- Đặt cọc giữ chỗ sảnh tiệc để khóa ngày đẹp và khung giờ trưa/tối mong muốn.

## Giai đoạn 2: Trước 01 tuần — Thiết kế thực đơn & Chốt gói dịch vụ
- Tham khảo bộ 18 Set Menu tiệc cưới (từ 320.000đ đến 690.000đ/khách) và các dịch vụ nâng cao như Photobooth, MC, Ban nhạc, Nghi thức trao nhẫn.
- Thống nhất số lượng mâm chính thức, mâm dự phòng và ký hợp đồng tổ chức tiệc.

## Giai đoạn 3: Trước 01 ngày — Bàn giao thông tin cá nhân hóa & Đồ uống
- Sử dụng trang [Cá Nhân Hóa Tiệc Cưới](/ca-nhan-hoa) để thiết kế sẵn phông màn LED tên cô dâu chú rể, chọn kịch bản nhạc 4 giai đoạn và kiểm tra link Google Drive ảnh/video trình chiếu.
- Bàn giao thông tin thiệp cưới hai họ và đồ uống mang vào (nếu có) để bộ phận kỹ thuật, lễ tân chuẩn bị chu toàn nhất.`
  }
];

async function upsertMenuItem(data) {
  const existing = await prisma.menuCombo.findFirst({
    where: {
      name: data.name,
      category: data.category
    }
  });
  if (existing) {
    return prisma.menuCombo.update({
      where: { id: existing.id },
      data
    });
  }
  return prisma.menuCombo.create({ data });
}

async function main() {
  console.log('🚀 Bắt đầu đồng bộ dữ liệu gốc (Single Source of Truth)...');

  // 1. Sync 5 Venues (Giữ nguyên id, images, pricings đang có)
  const existingVenues = await prisma.venue.findMany({
    include: { pricings: true }
  });

  for (const vData of VENUES_DATA) {
    const matched = existingVenues.find(
      (v) =>
        v.slug === vData.slug ||
        v.name.toLowerCase().includes(vData.matchKey.toLowerCase())
    );

    const payload = {
      name: vData.name,
      slug: vData.slug,
      subTitle: vData.subTitle,
      floorTag: vData.floorTag,
      badgeTag: vData.badgeTag,
      category: vData.category,
      purpose: vData.purpose,
      ledHighlight: vData.ledHighlight,
      servicesSummary: vData.servicesSummary,
      decorPolicy: vData.decorPolicy,
      bestFor: vData.bestFor,
      description: vData.description,
      features: JSON.stringify(vData.features),
      minGuests: vData.minGuests,
      maxGuests: vData.maxGuests,
      displayOrder: vData.displayOrder,
      status: 'PUBLISHED',
      fixedPackageName: vData.fixedPackageName,
      fixedPackageDesc: vData.fixedPackageDesc,
      fixedPackageItems: JSON.stringify(vData.fixedPackageItems),
      fixedPackageListedTotal: vData.fixedPackageListedTotal,
      fixedPackagePromoPrice: vData.fixedPackagePromoPrice,
      fixedPackageDiscountNote: vData.fixedPackageDiscountNote
    };

    if (matched) {
      await prisma.venue.update({
        where: { id: matched.id },
        data: payload
      });
      console.log(`✅ Updated Venue: ${vData.name} (giữ nguyên ${JSON.parse(matched.images || '[]').length} ảnh & ${matched.pricings.length} bảng giá)`);
    } else {
      await prisma.venue.create({
        data: {
          ...payload,
          images: '[]'
        }
      });
      console.log(`✅ Created Venue: ${vData.name}`);
    }
  }

  // 2. Sync 18 Set Menus
  for (let i = 0; i < SET_MENUS_18.length; i++) {
    const s = SET_MENUS_18[i];
    await upsertMenuItem({
      name: s.name,
      category: 'SET_TIEC',
      subtitle: 'Mâm 10 khách tiêu chuẩn',
      estimatedPrice: s.price,
      priceLabel: s.priceLabel,
      dishes: JSON.stringify(s.dishes),
      images: '[]',
      displayOrder: i + 1,
      status: 'PUBLISHED'
    });
  }
  console.log(`✅ Synced ${SET_MENUS_18.length} Set Menus (SET_TIEC)`);

  // 3. Sync 6 Specialty Menus
  for (let i = 0; i < SPECIALTY_MENUS_6.length; i++) {
    const sp = SPECIALTY_MENUS_6[i];
    await upsertMenuItem({
      name: sp.name,
      category: 'CHUYEN_MON',
      subtitle: sp.subtitle,
      estimatedPrice: 0,
      priceLabel: 'Liên hệ',
      dishes: JSON.stringify(sp.dishes),
      images: '[]',
      displayOrder: i + 1,
      status: 'PUBLISHED'
    });
  }
  console.log(`✅ Synced ${SPECIALTY_MENUS_6.length} Specialty Menus (CHUYEN_MON)`);

  // 4. Sync 7 Kids Menus
  for (let i = 0; i < KIDS_MENUS.length; i++) {
    const k = KIDS_MENUS[i];
    await upsertMenuItem({
      name: k.name,
      category: 'TRE_EM',
      subtitle: k.subtitle,
      estimatedPrice: k.price,
      priceLabel: k.priceLabel,
      dishes: JSON.stringify(k.dishes),
      images: '[]',
      displayOrder: i + 1,
      status: 'PUBLISHED'
    });
  }
  console.log(`✅ Synced ${KIDS_MENUS.length} Kids Menus (TRE_EM)`);

  // 5. Sync 3 Alacarte Sections
  for (let i = 0; i < ALACARTE_3_SECTIONS.length; i++) {
    const al = ALACARTE_3_SECTIONS[i];
    await upsertMenuItem({
      name: al.name,
      category: 'ALACARTE',
      subtitle: al.subtitle,
      estimatedPrice: 0,
      priceLabel: 'Theo món',
      dishes: JSON.stringify(al.dishes),
      images: '[]',
      displayOrder: i + 1,
      status: 'PUBLISHED'
    });
  }
  console.log(`✅ Synced ${ALACARTE_3_SECTIONS.length} A la carte Sections (ALACARTE)`);

  // 6. Sync 19 Beverage Items (14 drinks + 5 corkage fees)
  for (let i = 0; i < BEVERAGES_LIST.length; i++) {
    const b = BEVERAGES_LIST[i];
    const existing = await prisma.beverageItem.findFirst({
      where: {
        name: b.name,
        isCorkageFee: b.isCorkageFee
      }
    });
    const bData = {
      name: b.name,
      category: b.category,
      price: b.price,
      unit: b.unit,
      priceLabel: b.priceLabel,
      isCorkageFee: b.isCorkageFee,
      displayOrder: i + 1,
      status: 'PUBLISHED'
    };
    if (existing) {
      await prisma.beverageItem.update({ where: { id: existing.id }, data: bData });
    } else {
      await prisma.beverageItem.create({ data: bData });
    }
  }
  console.log(`✅ Synced ${BEVERAGES_LIST.length} Beverage Items & Corkage Fees`);

  // 6b. Sync 17 AddOnService items with structured price, unit, category, priceLabel
  for (let i = 0; i < ADDONS_DATA.length; i++) {
    const a = ADDONS_DATA[i];
    const existing = await prisma.addOnService.findFirst({
      where: { name: a.name }
    });
    const aData = {
      name: a.name,
      category: a.category,
      price: a.price,
      unit: a.unit,
      priceLabel: a.priceLabel,
      description: a.description,
      displayOrder: i + 1,
      isAvailable: true,
      status: 'PUBLISHED'
    };
    if (existing) {
      await prisma.addOnService.update({ where: { id: existing.id }, data: aData });
    } else {
      await prisma.addOnService.create({ data: aData });
    }
  }
  console.log(`✅ Synced ${ADDONS_DATA.length} Add-On Services with full pricing`);

  // 6c. Ensure AiRule for full Add-on catalog exists/updated
  const addOnOverviewKw = 'dịch vụ bổ sung, dịch vụ nâng cao, giá dịch vụ, bảng giá dịch vụ, thuê dịch vụ, múa lân';
  const existingOverviewRule = await prisma.aiRule.findFirst({
    where: { keywords: { contains: 'dịch vụ bổ sung' } }
  });
  const overviewAnswer = `Dạ Golden Palace có đầy đủ 17 Dịch vụ bổ sung niêm yết rõ ràng (chưa gồm VAT):

📸 **Photobooth chụp in lấy ngay:** Gói 1 (1.5h): **3.400.000đ** | Gói 2 (2h không giới hạn): **4.000.000đ** | Gói 3 (3h không giới hạn): **5.000.000đ**
🎤 **Giải trí nâng cao:** MC **800.000đ** | Ca sĩ (3 bài) **800.000đ** | Keyboard **800.000đ** | Thiên thần (1 cặp) **1.000.000đ** | Saxophone **5.000.000đ** | Tứ tấu **14.000.000đ** | Múa lân sung hỷ (Liên hệ)
✨ **Hiệu ứng & Nghi thức:** Tưới cây **500.000đ** | Vòng laser trao nhẫn **700.000đ** *(Miễn phí tiệc ≥ 400 khách)* | Rót gạo/Tranh cát **800.000đ** | Bóng bay kích nổ **900.000đ/quả** (từ 4 quả) | Flycam trao nhẫn **1.000.000đ** | Bướm dẫn đường **3.000.000đ**

👉 Chọn trực tiếp tại **[Dự toán Chi phí](/du-toan-chi-phi)** hoặc xem **[E-Brochure 2026](/brochure-online)** ạ!`;

  if (existingOverviewRule) {
    await prisma.aiRule.update({
      where: { id: existingOverviewRule.id },
      data: { answer: overviewAnswer, category: 'DICH_VU', displayOrder: 1, isActive: true }
    });
  } else {
    await prisma.aiRule.create({
      data: {
        keywords: addOnOverviewKw,
        answer: overviewAnswer,
        category: 'DICH_VU',
        displayOrder: 1,
        isActive: true
      }
    });
  }
  console.log(`✅ Synced Add-on AI Rule`);

  // 7. Migrate old Personalize Profiles from Lead.internalNotes -> PersonalizeProfile
  const leadsWithProfile = await prisma.lead.findMany({
    where: { internalNotes: { contains: '[PERSONALIZE_PROFILE]' } }
  });
  let migratedProfiles = 0;
  for (const lead of leadsWithProfile) {
    try {
      const match = lead.internalNotes.match(/\[PERSONALIZE_PROFILE\]([\s\S]*)/);
      if (!match || !match[1]) continue;
      const parsed = JSON.parse(match[1].trim());
      const cleanPhone = (parsed.phone || lead.phone || '').replace(/[^0-9]/g, '') || lead.phone;

      const existing = await prisma.personalizeProfile.findFirst({
        where: {
          OR: [
            { leadId: lead.id },
            ...(cleanPhone && cleanPhone.length >= 8 ? [{ phone: cleanPhone }] : [])
          ]
        }
      });

      const profData = {
        leadId: lead.id,
        phone: cleanPhone,
        partyTitle: parsed.partyTitle || 'Lễ Thành Hôn',
        groomName: parsed.groomName || '',
        brideName: parsed.brideName || '',
        eventDate: parsed.eventDate || '',
        eventTime: parsed.eventTime || '11:00',
        venueFloor: parsed.venueFloor || 'FLOOR_3',
        driveLink: parsed.driveLink || '',
        ledTemplate: parsed.ledTemplate || 'led-video-sao-roi',
        ledFont: parsed.ledFont || 'ballet',
        musicSelections: JSON.stringify(parsed.musicSelections || {}),
        payload: JSON.stringify({ ...parsed, dbLeadId: lead.id })
      };

      if (existing) {
        await prisma.personalizeProfile.update({ where: { id: existing.id }, data: profData });
      } else {
        await prisma.personalizeProfile.create({ data: profData });
      }
      migratedProfiles++;
    } catch (err) {
      console.error('Skip invalid personalize JSON for lead', lead.id, err.message);
    }
  }
  console.log(`✅ Migrated ${migratedProfiles} Personalize Profiles into personalize_profiles table`);

  // 8. Seed sample SEO/GEO Posts if empty
  const postCount = await prisma.post.count();
  if (postCount === 0) {
    for (const post of SAMPLE_POSTS) {
      await prisma.post.create({ data: post });
    }
    console.log(`✅ Seeded ${SAMPLE_POSTS.length} sample SEO/GEO Posts`);
  } else {
    console.log(`ℹ️  Skipped Post seed (already has ${postCount} posts)`);
  }

  console.log('🎉 Hoàn tất đồng bộ Single Source of Truth!');
}

main()
  .catch((e) => {
    console.error('❌ Lỗi sync:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
