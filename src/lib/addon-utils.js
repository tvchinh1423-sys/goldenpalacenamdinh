export function isEntertainmentAddOn(addon) {
  return String(addon?.category || '').toLowerCase().includes('giải trí');
}

export function sortAddOnsByPriceAsc(list = []) {
  return [...(Array.isArray(list) ? list : [])].sort((a, b) => {
    const pa = Number(a?.price);
    const pb = Number(b?.price);
    const aHasPrice = Number.isFinite(pa) && pa > 0;
    const bHasPrice = Number.isFinite(pb) && pb > 0;

    // Đẩy các mục "Liên hệ" (price = 0 hoặc null) xuống cuối cùng của nhóm
    if (aHasPrice !== bHasPrice) {
      return aHasPrice ? -1 : 1;
    }
    if (aHasPrice && pa !== pb) {
      return pa - pb;
    }

    const oa = Number(a?.displayOrder) || 999;
    const ob = Number(b?.displayOrder) || 999;
    if (oa !== ob) {
      return oa - ob;
    }

    return String(a?.name || '').localeCompare(String(b?.name || ''), 'vi');
  });
}

export function groupAndSortAddOns(addOns = []) {
  const arr = Array.isArray(addOns) ? addOns : [];
  const entertainment = sortAddOnsByPriceAsc(arr.filter((a) => isEntertainmentAddOn(a)));
  const accessory = sortAddOnsByPriceAsc(arr.filter((a) => !isEntertainmentAddOn(a)));
  return {
    entertainment,
    accessory,
    orderedAll: [...entertainment, ...accessory],
  };
}
