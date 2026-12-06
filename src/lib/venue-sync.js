/**
 * Đồng bộ bảng VenuePricing khi Admin cập nhật giá ưu đãi gói cố định
 * (fixedPackagePromoPrice) hoặc minGuests / maxGuests từ /admin/venues hoặc /admin/print-brochure.
 * Toàn bộ truy vấn chạy tuần tự để an toàn với Supabase connection_limit=1.
 */
export async function syncVenuePricingsWithPromo(
  prisma,
  venueId,
  oldVenue,
  newPromoPrice,
  newMinGuests,
  newMaxGuests
) {
  if (!venueId) return;

  const pricings = await prisma.venuePricing.findMany({
    where: { venueId },
    orderBy: { guestRangeMin: 'asc' },
  });

  const oldPromo = Number(oldVenue?.fixedPackagePromoPrice) || 0;
  const nextPromo = Number(newPromoPrice) || 0;
  const delta = oldPromo > 0 ? nextPromo - oldPromo : 0;
  const minG = Number(newMinGuests) || oldVenue?.minGuests || 0;
  const maxG = Number(newMaxGuests) || oldVenue?.maxGuests || 0;

  if (pricings.length === 0) {
    if (nextPromo > 0) {
      await prisma.venuePricing.create({
        data: {
          venueId,
          guestRangeMin: minG,
          guestRangeMax: maxG,
          price: nextPromo,
          status: 'PUBLISHED',
        },
      });
    }
    return;
  }

  if (pricings.length === 1) {
    const tier = pricings[0];
    await prisma.venuePricing.update({
      where: { id: tier.id },
      data: {
        price: nextPromo > 0 ? nextPromo : tier.price,
        guestRangeMin: minG > 0 ? minG : tier.guestRangeMin,
        guestRangeMax: maxG > 0 ? maxG : tier.guestRangeMax,
      },
    });
    return;
  }

  // Nhiều tier theo khoảng khách (VD: Tầng 2, Tầng 3)
  if (nextPromo > 0 && nextPromo !== oldPromo) {
    for (let i = 0; i < pricings.length; i++) {
      const tier = pricings[i];
      const nextTierPrice =
        i === 0 ? nextPromo : Math.max(0, Number(tier.price) + delta);
      await prisma.venuePricing.update({
        where: { id: tier.id },
        data: { price: nextTierPrice },
      });
    }
  }

  if (maxG > 0 && maxG !== oldVenue?.maxGuests) {
    const lastTier = pricings[pricings.length - 1];
    await prisma.venuePricing.update({
      where: { id: lastTier.id },
      data: { guestRangeMax: maxG },
    });
  }
}
