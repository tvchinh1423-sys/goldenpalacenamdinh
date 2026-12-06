// Helper tính phí hội trường trực tiếp từ bảng VenuePricing trong Database

export function formatVnd(amount) {
  return new Intl.NumberFormat('vi-VN').format(Number(amount) || 0) + ' VNĐ';
}

export function getVenueFeeFromPricings(venue, guestCount) {
  const count = Number(guestCount) || 100;
  const pricings = Array.isArray(venue?.pricings) ? venue.pricings : [];

  if (pricings.length > 0) {
    const sorted = [...pricings].sort((a, b) => a.guestRangeMin - b.guestRangeMin);
    const minSupported = sorted[0].guestRangeMin;
    const maxSupported = sorted[sorted.length - 1].guestRangeMax;

    if (count < minSupported) {
      return {
        eligible: false,
        fee: 0,
        reason: `${venue.name} áp dụng từ ${minSupported} khách trở lên`
      };
    }

    const matched = sorted.find((p) => count >= p.guestRangeMin && count <= p.guestRangeMax);
    if (matched) {
      const fee = Number(matched.price) || 0;
      return {
        eligible: true,
        fee,
        label: `${formatVnd(fee)} (${matched.guestRangeMin} - ${matched.guestRangeMax} khách)`
      };
    }

    // Nếu vượt ngưỡng tối đa trong bảng giá nhưng vẫn hợp lệ sảnh lớn, lấy mức cao nhất
    if (count > maxSupported) {
      const highest = sorted[sorted.length - 1];
      const fee = Number(highest.price) || 0;
      return {
        eligible: true,
        fee,
        label: `${formatVnd(fee)} (Từ ${highest.guestRangeMin} khách trở lên)`
      };
    }
  }

  // Fallback nếu sảnh chưa cấu hình VenuePricing nhưng có fixedPackagePromoPrice
  const fallbackFee = Number(venue?.fixedPackagePromoPrice) || 2000000;
  return {
    eligible: count >= (venue?.minGuests || 10),
    fee: fallbackFee,
    label: `${formatVnd(fallbackFee)} (Phí dịch vụ tiêu chuẩn)`,
    reason: count < (venue?.minGuests || 10) ? `${venue?.name || 'Sảnh'} áp dụng từ ${venue?.minGuests || 10} khách trở lên` : undefined
  };
}
