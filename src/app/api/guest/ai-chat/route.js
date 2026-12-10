import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getSiteConfig } from '@/lib/site-config';
import { DEFAULT_SITE_CONFIG } from '@/lib/site-config-defaults';
import { groupAndSortAddOns } from '@/lib/addon-utils';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const fmt = (n) => new Intl.NumberFormat('vi-VN').format(Number(n) || 0);

function safeParseJson(str, fallback = []) {
  try {
    const parsed = typeof str === 'string' ? JSON.parse(str) : str;
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

async function loadLiveKnowledgeFromDB() {
  try {
    // Chạy tuần tự để tránh P2024 connection pool timeout khi DATABASE_URL có connection_limit=1
    const venues = await prisma.venue.findMany({
      where: { status: { in: ['PUBLISHED', 'ACTIVE'] } },
      include: {
        pricings: {
          where: { status: { in: ['PUBLISHED', 'ACTIVE'] } },
          orderBy: { guestRangeMin: 'asc' },
        },
      },
      orderBy: { displayOrder: 'asc' },
    });

    const menus = await prisma.menuCombo.findMany({
      where: { status: { in: ['PUBLISHED', 'ACTIVE'] } },
      orderBy: { displayOrder: 'asc' },
    });

    const beverages = await prisma.beverageItem.findMany({
      where: { status: { in: ['PUBLISHED', 'ACTIVE'] } },
      orderBy: [{ isCorkageFee: 'asc' }, { displayOrder: 'asc' }],
    });

    const rawAddOns = await prisma.addOnService.findMany({
      where: { status: { in: ['PUBLISHED', 'ACTIVE'] }, isAvailable: true },
      orderBy: { displayOrder: 'asc' },
    });
    const { orderedAll: addOns } = groupAndSortAddOns(rawAddOns);

    const siteConfig = await getSiteConfig();

    const aiVatRule = await prisma.aiRule.findFirst({
      where: {
        isActive: true,
        OR: [
          { keywords: { contains: 'vat', mode: 'insensitive' } },
          { keywords: { contains: 'thuế', mode: 'insensitive' } },
        ],
      },
      orderBy: { displayOrder: 'asc' },
    });

    return { venues, menus, beverages, addOns, siteConfig, aiVatRule };
  } catch (err) {
    console.error('Error loading live knowledge from DB:', err);
    return { venues: [], menus: [], beverages: [], addOns: [], siteConfig: DEFAULT_SITE_CONFIG, aiVatRule: null };
  }
}

function buildDynamicSystemPrompt(liveData, adminExtraPrompt = '') {
  const { venues, menus, beverages, addOns, siteConfig = DEFAULT_SITE_CONFIG, aiVatRule = null } = liveData;

  const weddingVenues = venues.filter((v) => v.isWeddingVenue !== false && v.slug !== 'phong-vip');
  const vipVenue = venues.find((v) => v.slug === 'phong-vip' || v.isWeddingVenue === false);

  const venueLines = weddingVenues.map((v) => {
    const pkgItems = safeParseJson(v.fixedPackageItems, []);
    const promo = v.fixedPackagePromoPrice ? `${fmt(v.fixedPackagePromoPrice)}đ` : 'Tiêu chuẩn';
    const pricingText = (v.pricings || [])
      .map((p) => `${p.guestRangeMin}-${p.guestRangeMax} khách: ${fmt(p.price)}đ`)
      .join('; ');
    const decorLine = v.decorPolicy ? ` Chính sách Decor: ${v.decorPolicy}.` : '';
    const bookingStepsText = (Array.isArray(siteConfig.bookingSteps) ? siteConfig.bookingSteps : [])
    .map(
      (st) =>
        `   - Giai đoạn ${st.step} (${st.timing}) — ${st.title}: ${(st.items || []).join(' ')}`
    )
    .join('\n');

  return `- ${v.name} (/${v.slug || ''}): Sức chứa ${v.minGuests}–${v.maxGuests} khách (${v.floorTag || ''}).${v.fixedPackageName ? ` Tên gói: ${v.fixedPackageName}.` : ''} Gói cố định gồm ${pkgItems.length} hạng mục (Ưu đãi ${promo}${v.fixedPackageDiscountNote ? ` - ${v.fixedPackageDiscountNote}` : ''}).${decorLine}${pricingText ? ` Bảng phí sảnh: ${pricingText}.` : ''}`;
  });

  const vipSection = vipVenue
    ? `2B. KHÔNG GIAN PHÒNG VIP (TIẾP KHÁCH & ẨM THỰC RIÊNG TƯ — KHÔNG THUỘC TIỆC CƯỚI, KHÔNG CÓ GÓI PHÍ DỊCH VỤ TIỆC CƯỚI):
- ${vipVenue.name} (/khong-gian/phong-vip): Sức chứa ${vipVenue.minGuests}–${vipVenue.maxGuests} khách. Không gian phòng lạnh riêng tư, sang trọng, biệt lập chuyên phục vụ tiếp khách đối tác và ẩm thực gia đình.
- LƯU Ý VẬN HÀNH CHÍNH THỨC:
  + ${vipVenue.servicesSummary || vipVenue.ledHighlight || 'Không sử dụng hệ thống loa đài; hỗ trợ máy chiếu theo yêu cầu (có tính phí).'}
  + Chính sách Decor: ${vipVenue.decorPolicy || 'Khách hàng trang trí decor phát sinh bên ngoài không thu phụ phí.'}`
    : '';

  const setMenus = menus.filter((m) => m.category === 'SET_TIEC');
  const setPrices = setMenus.map((m) => Number(m.estimatedPrice) || 0).filter((p) => p > 0);
  const minSetPrice = setPrices.length ? Math.min(...setPrices) : 320000;
  const maxSetPrice = setPrices.length ? Math.max(...setPrices) : 690000;

  const drinks = beverages.filter((b) => !b.isCorkageFee);
  const corkages = beverages.filter((b) => b.isCorkageFee);

  const drinkSummary = drinks
    .map((d) => `${d.name} (${d.priceLabel || fmt(d.price) + 'đ'})`)
    .join(', ');

  const corkageSummary = corkages
    .map((c) => `${c.name}: ${c.priceLabel || fmt(c.price) + 'đ'}`)
    .join('; ');

  const addOnLines = addOns.map(
    (a) => `   - [${a.category || 'Dịch vụ nâng cao'}] ${a.name}: ${a.priceLabel || a.description}${a.description && a.description !== a.priceLabel ? ` (${a.description})` : ''}`
  );

  const addonsNotesText =
    Array.isArray(siteConfig.addonsNotes) && siteConfig.addonsNotes.filter(Boolean).length > 0
      ? siteConfig.addonsNotes.filter(Boolean).map((n) => `   - Lưu ý dịch vụ: ${n}`).join('\n')
      : '';
  const menuNotesText =
    Array.isArray(siteConfig.menuStandardNotes) && siteConfig.menuStandardNotes.filter(Boolean).length > 0
      ? siteConfig.menuStandardNotes.filter(Boolean).map((n) => `   - ${n}`).join('\n')
      : '';
  const coverNotesText =
    Array.isArray(siteConfig.coverNotes) && siteConfig.coverNotes.filter(Boolean).length > 0
      ? siteConfig.coverNotes.filter(Boolean).map((n) => `   - ${n}`).join('\n')
      : '';

  const bookingStepsText = (Array.isArray(siteConfig.bookingSteps) ? siteConfig.bookingSteps : [])
    .map(
      (st) =>
        `   - Giai đoạn ${st.step} (${st.timing}) — ${st.title}: ${(st.items || []).join(' ')}`
    )
    .join('\n');

  return `
Bạn là Trợ lý AI Tư vấn Tiệc cưới & Sự kiện của ${siteConfig.brandName} (${siteConfig.brandSubtitle}).

═══ QUY TẮC GIAO TIẾP BẮT BUỘC ═══
- Xưng "Em", gọi "Quý khách" hoặc "Anh/Chị". Ân cần, lịch thiệp, chuyên nghiệp.
- Trả lời ngắn gọn, đúng trọng tâm, tối đa 150 từ mỗi câu trả lời.
- Luôn cung cấp link trang web nội bộ dạng markdown khi phù hợp:
  [Dự toán Chi phí](/du-toan-chi-phi), [Catalogue Tiệc Cưới](/catalogue-tiec-cuoi), [Thực đơn](/thuc-don), [Không gian](/khong-gian), [Cá nhân hóa](/ca-nhan-hoa), [Cẩm nang cưới](/cam-nang).
- Khi không chắc chắn hoặc câu hỏi phức tạp → hướng khách gọi Hotline ${siteConfig.hotlineDisplay}.
- Không báo giá cố định cho tổng tiệc cưới trong chatbox (hướng dẫn vào [Dự toán Chi phí](/du-toan-chi-phi)), NHƯNG khi khách hỏi Dịch vụ bổ sung, Đồ uống hoặc Phí mang vào thì BẮT BUỘC báo đúng giá niêm yết và đúng nguyên văn lưu ý/chính sách trong dữ liệu thời gian thực bên dưới.

═══ DỮ LIỆU THỜI GIAN THỰC TỪ DATABASE (MASTER PRINT BROCHURE SYNC) ═══
1. ĐỊNH DANH, CHƯƠNG TRÌNH & LIÊN HỆ:
   - Tên chương trình: ${siteConfig.programTitle || 'CHƯƠNG TRÌNH QUÀ TẶNG TIỆC CƯỚI 2027'} | Catalogue: ${siteConfig.catalogueTitle || 'Catalogue Tiệc Cưới 2027'}.
   - Thời gian áp dụng: ${siteConfig.promoPeriod}.
   - Địa chỉ: ${siteConfig.address}. Giờ mở cửa: ${siteConfig.openHours}. Hotline/Zalo: ${siteConfig.hotlineDisplay}.
${coverNotesText}
2A. HỆ THỐNG HỘI TRƯỜNG TIỆC CƯỚI & SỰ KIỆN (${weddingVenues.length} không gian):
${venueLines.join('\n')}
${vipSection}
3. THỰC ĐƠN (${setMenus.length} Set Menu chính thức, tính theo mâm 10 khách):
   - Khoảng giá hiện hành: ${fmt(minSetPrice)}đ – ${fmt(maxSetPrice)}đ / khách (${fmt(minSetPrice * 10)}đ – ${fmt(maxSetPrice * 10)}đ / mâm 10 khách).
   - Ghi chú phụ thực đơn: ${siteConfig.menuSubNote || 'Chưa bao gồm VAT'}.
${menuNotesText}
   - Ngoài ra có Menu Chuyên món, Combo Trẻ em và Menu A la carte tại [Thực đơn](/thuc-don).
4. ĐỒ UỐNG & PHÍ MANG VÀO${siteConfig.drinksSubNote ? ` (${siteConfig.drinksSubNote})` : ''}:
   - Đồ uống nhà hàng: ${drinkSummary}
   - Phí mang đồ uống ngoài vào: ${corkageSummary}
   - Lưu ý đồ uống & phí mang vào: ${siteConfig.drinksNote || 'Chốt theo số lượng thực tế sử dụng.'}
5. DỊCH VỤ BỔ SUNG (${addOns.length} hạng mục):
${addOnLines.join('\n')}
${addonsNotesText}
6. CHÍNH SÁCH THUẾ VAT:
   - Quy định chung hiển thị công khai: ${siteConfig.vatNote}
   - Thông tin mức thuế VAT hiện tại trong Kho Tri thức AI Admin (khi khách hỏi trực tiếp mức thuế VAT hiện hành, trả lời theo mức thuế Admin đã cấu hình bên dưới và LUÔN nhắc kèm lưu ý thuế suất chính thức được áp dụng theo quy định hiện hành của Nhà nước tại thời điểm xuất hóa đơn):
     ${aiVatRule?.answer ? aiVatRule.answer.replace(/\n/g, ' ') : 'Xem hướng dẫn thuế VAT trong phần chỉ dẫn bổ sung từ Admin bên dưới.'}
7. QUY TRÌNH ĐẶT TIỆC CƯỚI (ĐỒNG BỘ TỪ ADMIN):
${bookingStepsText}
${adminExtraPrompt ? `\n═══ CHỈ DẪN BỔ SUNG TỪ ADMIN ═══\n${adminExtraPrompt}` : ''}
`.trim();
}

async function logUnansweredQuestion(question) {
  if (!question || question.length < 3) return;
  try {
    const qTrim = question.trim().toLowerCase();
    const existing = await prisma.aiUnansweredQuestion.findFirst({
      where: {
        question: { contains: qTrim.substring(0, 30) },
        isResolved: false,
      },
    });

    if (existing) {
      await prisma.aiUnansweredQuestion.update({
        where: { id: existing.id },
        data: { askCount: existing.askCount + 1, updatedAt: new Date() },
      });
    } else {
      await prisma.aiUnansweredQuestion.create({
        data: { question: question.trim() },
      });
    }
  } catch (err) {
    console.error('Error logging unanswered question:', err);
  }
}

function isLiveKnowledgeQuery(msg, liveData) {
  if (!msg) return false;
  if (/(\d+)\s*(khách|người|mâm|bàn)/.test(msg)) return true;
  const liveKeywords = [
    'sảnh', 'hội trường', 'tầng 2', 'tang 2', 'tầng 3', 'tang 3', 'tầng 4', 'tang 4',
    'quầy bar', 'bar', 'vip', 'phòng riêng', 'decor', 'trang trí', 'phụ phí', 'thiết bị', 'led',
    'dịch vụ', 'bổ sung', 'photobooth', 'mc', 'ca sĩ', 'ban nhạc', 'saxo', 'tứ tấu', 'violin',
    'thiên thần', 'rót gạo', 'laser', 'flycam', 'bướm', 'tưới cây', 'múa lân', 'bóng bay',
    'thực đơn', 'menu', 'set', 'mâm cỗ', 'giá cỗ', 'món ăn', 'trẻ em',
    'đồ uống', 'bia', 'rượu', 'nước ngọt', 'nước lọc', 'mang vào', 'phí nút chai', 'đá lạnh',
    'vat', 'thuế', 'hóa đơn', 'ưu đãi', 'khuyến mãi', 'thời gian áp dụng', '2026', '2027',
    'catalogue', 'brochure', 'chương trình', 'địa chỉ', 'ở đâu', 'giờ mở', 'đón khách', 'hotline', 'số điện thoại', 'liên hệ', 'dự toán',
    'quy trình', 'đặt cọc', 'tiền cọc', 'cọc giữ', 'giai đoạn', 'giữ ngày', 'giữ sảnh'
  ];
  if (matchAny(msg, liveKeywords)) return true;
  if ((liveData?.addOns || []).some((a) => a?.name && msg.includes(a.name.toLowerCase()))) return true;
  if ((liveData?.venues || []).some((v) => v?.name && msg.includes(v.name.toLowerCase()))) return true;
  return false;
}

export async function POST(request) {
  try {
    const { messages } = await request.json();
    const lastUserMsg =
      messages && messages.length > 0 ? messages[messages.length - 1].content : '';
    const lowerMsg = lastUserMsg.toLowerCase().trim();

    // Load live DB data FIRST (Single Source of Truth synced from /admin/print-brochure)
    const liveData = await loadLiveKnowledgeFromDB();

    // STEP 1: ONLY MATCH STATIC FAQ RULES FOR TOPICS OUTSIDE LIVE DB PRICING/POLICY/VENUES/MENU/ADDONS
    if (!isLiveKnowledgeQuery(lowerMsg, liveData)) {
      try {
        const activeRules = await prisma.aiRule.findMany({
          where: { isActive: true },
          orderBy: { displayOrder: 'asc' },
        });

        for (const rule of activeRules) {
          const keywordList = rule.keywords
            .split(',')
            .map((k) => k.trim().toLowerCase())
            .filter(Boolean);
          if (keywordList.some((kw) => lowerMsg.includes(kw))) {
            return NextResponse.json({
              reply: rule.answer,
              suggestions: generateContextualSuggestions(),
            });
          }
        }
      } catch (dbErr) {
        console.error('DB Rule search error:', dbErr);
      }
    }

    let adminExtraPrompt = '';
    try {
      const dbConfig = await prisma.aiSystemConfig.findFirst();
      if (dbConfig?.systemPrompt) {
        adminExtraPrompt = dbConfig.systemPrompt;
      }
    } catch {}

    const activeSystemPrompt = buildDynamicSystemPrompt(liveData, adminExtraPrompt);

    // STEP 2: USE GEMINI API WITH DYNAMIC DB KNOWLEDGE
    const geminiApiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_KEY;
    if (geminiApiKey) {
      const modelsToTry = ['gemini-2.5-flash', 'gemini-flash-latest'];
      for (const modelName of modelsToTry) {
        try {
          const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${geminiApiKey}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              signal: AbortSignal.timeout(8000),
              body: JSON.stringify({
                contents: [
                  {
                    role: 'user',
                    parts: [
                      { text: activeSystemPrompt },
                      ...messages.map((m) => ({
                        text: `${m.role === 'user' ? 'Khách hàng' : 'Trợ lý AI'}: ${m.content}`,
                      })),
                    ],
                  },
                ],
              }),
            }
          );

          if (response.ok) {
            const data = await response.json();
            const aiText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
            if (aiText) {
              return NextResponse.json({
                reply: aiText,
                suggestions: generateContextualSuggestions(),
              });
            }
          }
        } catch (err) {
          console.error(`Gemini API call error (${modelName}):`, err);
        }
      }
    }

    // STEP 3: LIVE DB FALLBACK ENGINE
    const { reply, suggestions, isFallback } = generateSmartResponse(lowerMsg, liveData);
    if (isFallback) {
      await logUnansweredQuestion(lastUserMsg);
    }

    return NextResponse.json({ reply, suggestions });
  } catch (error) {
    console.error('AI Chat Route Error:', error);
    return NextResponse.json(
      {
        reply:
          'Dạ em chào Quý khách! Hiện tại hệ thống đang bận. Quý khách vui lòng gọi Hotline **02286 595959** hoặc thử công cụ **[Dự toán chi phí](/du-toan-chi-phi)** ạ!',
        suggestions: ['📞 Gọi Hotline 02286 595959', '📝 Tính dự toán ngay'],
      },
      { status: 500 }
    );
  }
}

function matchAny(text, keywords) {
  return keywords.some((k) => text.includes(k));
}

function generateSmartResponse(msg, liveData) {
  const { venues, menus, beverages, addOns, siteConfig = DEFAULT_SITE_CONFIG, aiVatRule = null } = liveData;
  const hotline = siteConfig.hotlineDisplay || '02286 595959';
  const guestNumberMatch = msg.match(/(\d+)\s*(khách|người|mâm|bàn)/);

  if (guestNumberMatch) {
    let guestCount = parseInt(guestNumberMatch[1], 10);
    if (guestNumberMatch[2] === 'mâm' || guestNumberMatch[2] === 'bàn') {
      guestCount *= 10;
    }

    const isWeddingAsk = matchAny(msg, ['cưới', 'tiệc cưới', 'tân hôn', 'vu quy', 'đính hôn']);
    const candidateVenues = isWeddingAsk
      ? venues.filter((v) => v.isWeddingVenue !== false && v.slug !== 'phong-vip')
      : venues;
    const matchedVenues = candidateVenues.filter(
      (v) => guestCount >= v.minGuests && guestCount <= v.maxGuests
    );
    const listToShow = matchedVenues.length > 0 ? matchedVenues : candidateVenues.slice(0, 2);

    const lines = listToShow.map(
      (v) =>
        `• **${v.name}** (${v.minGuests}–${v.maxGuests} khách): **[Xem chi tiết](/khong-gian/${v.slug})**`
    );

    return {
      reply: `Dạ với quy mô khoảng **${guestCount} khách**, em gợi ý Quý khách tham khảo các không gian phù hợp nhất:\n\n${lines.join('\n')}\n\n📖 Xem toàn bộ ấn phẩm cưới: **[Catalogue Tiệc Cưới](/catalogue-tiec-cuoi)**\n📝 Tính dự toán chi tiết: **[Dự toán Chi phí](/du-toan-chi-phi)**`,
      suggestions: ['📖 Xem Catalogue Tiệc Cưới', '📝 Lập dự toán chi phí', `📞 Hotline ${hotline}`],
      isFallback: false,
    };
  }

  // Kiểm tra nhắc tên sảnh cụ thể từ DB
  for (const v of venues) {
    const key = (v.floorTag || v.name).toLowerCase();
    const isMatch =
      (v.slug === 'tang-2' && matchAny(msg, ['tầng 2', 'tang 2'])) ||
      (v.slug === 'tang-3' && matchAny(msg, ['tầng 3', 'tang 3'])) ||
      (v.slug === 'tang-4' && matchAny(msg, ['tầng 4', 'tang 4'])) ||
      (v.slug === 'quay-bar' && matchAny(msg, ['quầy bar', 'bar', 'tầng 1'])) ||
      (v.slug === 'phong-vip' && matchAny(msg, ['vip', 'phòng riêng', 'phòng lạnh'])) ||
      msg.includes(key);

    if (isMatch) {
      if (v.slug === 'phong-vip' || v.isWeddingVenue === false) {
        return {
          reply: `Dạ **${v.name}** (${v.minGuests} – ${v.maxGuests} khách) là không gian **phòng lạnh riêng tư, sang trọng** phục vụ tiếp khách đối tác và ẩm thực gia đình (tách biệt với hạng mục Tiệc Cưới, KHÔNG áp dụng phí gói tiệc cưới):\n\n• Trang bị / Vận hành: ${v.servicesSummary || v.ledHighlight || 'Không gian yên tĩnh, hỗ trợ máy chiếu theo yêu cầu'}.\n• Chính sách Decor: ${v.decorPolicy || 'Trang trí phát sinh bên ngoài không thu phụ phí.'}\n\n📸 Xem chi tiết: **[${v.name}](/khong-gian/${v.slug})** • Hotline đặt phòng: **${hotline}**`,
          suggestions: [`🖼️ Xem ${v.name}`, '🍱 Xem Thực Đơn Nhà Hàng', `📞 Hotline ${hotline}`],
          isFallback: false,
        };
      }

      const promo = v.fixedPackagePromoPrice ? `${fmt(v.fixedPackagePromoPrice)}đ` : 'Tiêu chuẩn';
      return {
        reply: `Dạ **${v.name}** có sức chứa **${v.minGuests} – ${v.maxGuests} khách** (${v.floorTag}):\n\n• Gói dịch vụ cố định: **${v.fixedPackageName || 'Gói tiêu chuẩn'}** (Ưu đãi **${promo}**)\n• Chính sách Decor: ${v.decorPolicy || 'Sử dụng gói cố định của sảnh'}\n\n📸 Xem ảnh thực tế: **[${v.name}](/khong-gian/${v.slug})**\n📝 Tính chi phí: **[Dự toán Chi phí](/du-toan-chi-phi)**`,
        suggestions: [`🖼️ Xem ${v.name}`, '📖 Xem Catalogue Tiệc Cưới', '📝 Tính dự toán chi phí'],
        isFallback: false,
      };
    }
  }

  if (matchAny(msg, ['xin chào', 'hello', 'hi ', 'chào bạn', 'chào em', 'alo', 'hey'])) {
    return {
      reply:
        `Dạ em chào Quý khách! Em là Trợ lý AI của **${siteConfig.brandName}** (${siteConfig.address}).\n\nQuý khách muốn tìm hiểu về sảnh tiệc, thực đơn, Catalogue Tiệc Cưới hay tính dự toán chi phí ạ?`,
      suggestions: generateContextualSuggestions(),
      isFallback: false,
    };
  }

  if (matchAny(msg, ['địa chỉ', 'ở đâu', 'vị trí', 'giờ mở cửa', 'đón khách', 'hotline', 'số điện thoại', 'liên hệ', 'khuyến mãi', 'ưu đãi', 'thời gian áp dụng', '2026', '2027', 'chương trình'])) {
    return {
      reply: `Dạ **${siteConfig.brandName}** tại **${siteConfig.address}**.\n• Chương trình hiện hành: **${siteConfig.programTitle}** (${siteConfig.catalogueTitle})\n• Giờ đón khách: **${siteConfig.openHours}** hàng ngày\n• Hotline/Zalo: **${hotline}**\n• Thời gian áp dụng ưu đãi: **${siteConfig.promoPeriod}**\n\n📖 Xem **[Catalogue Tiệc Cưới](/catalogue-tiec-cuoi)** hoặc **[Dự toán Chi phí](/du-toan-chi-phi)** ạ!`,
      suggestions: ['📖 Xem Catalogue Tiệc Cưới', '📝 Tính dự toán chi phí', `📞 Hotline ${hotline}`],
      isFallback: false,
    };
  }

  if (matchAny(msg, ['đồ uống', 'phí mang vào', 'mang rượu', 'mang bia', 'rượu ngâm', 'phí nút chai', 'mang đồ uống'])) {
    const corkages = beverages.filter((b) => b.isCorkageFee);
    const lines = corkages.map((c) => `• **${c.name}:** **${c.priceLabel || fmt(c.price) + 'đ'}**`);
    const subLine = siteConfig.drinksSubNote ? ` *(${siteConfig.drinksSubNote})*` : '';
    const noteLine = siteConfig.drinksNote ? `\n\nℹ️ *Lưu ý: ${siteConfig.drinksNote}*` : '';
    return {
      reply: `Dạ chính sách đồ uống tại ${siteConfig.brandName}${subLine}:\n\n1. **Phí mang đồ uống từ ngoài vào:**\n${lines.join('\n')}${noteLine}\n\n📋 Chi tiết tại: **[Bảng Giá Đồ Uống](/thuc-don?tab=DO_UONG)**`,
      suggestions: ['🍱 Xem Bảng Giá Đồ Uống', '📝 Lập dự toán chi phí', `📞 Hotline ${hotline}`],
      isFallback: false,
    };
  }

  const addonMatch = addOns.some((a) => a?.name && msg.includes(a.name.toLowerCase()));
  if (addonMatch || matchAny(msg, ['photobooth', 'mc', 'ca sĩ', 'ban nhạc', 'rót gạo', 'laser', 'flycam', 'bướm', 'tưới cây', 'dịch vụ', 'múa lân', 'bóng bay', 'thiên thần', 'violin', 'bổ sung'])) {
    const lines = addOns.map(
      (a) => `• **${a.name}** *(${a.category || 'Nâng cao'})*: **${a.priceLabel || a.description}**`
    );
    const notesBlock =
      Array.isArray(siteConfig.addonsNotes) && siteConfig.addonsNotes.filter(Boolean).length > 0
        ? `\n\n📌 **Lưu ý dịch vụ:**\n${siteConfig.addonsNotes.filter(Boolean).map((n) => `• ${n}`).join('\n')}`
        : '';
    return {
      reply: `Dạ ${siteConfig.brandName} niêm yết **${addOns.length} Dịch vụ bổ sung** (${siteConfig.vatNote}):\n\n${lines.join('\n')}${notesBlock}\n\n👉 Chọn trực tiếp tại **[Dự toán Chi phí](/du-toan-chi-phi)** hoặc **[Catalogue Tiệc Cưới](/catalogue-tiec-cuoi)** ạ!`,
      suggestions: ['📖 Xem Catalogue Tiệc Cưới', '📝 Tính vào dự toán', `📞 Hotline ${hotline}`],
      isFallback: false,
    };
  }

  if (matchAny(msg, ['giá 1 mâm', 'giá cỗ', 'mâm cỗ', 'menu', 'thực đơn', 'bảng giá'])) {
    const setMenus = menus.filter((m) => m.category === 'SET_TIEC');
    const prices = setMenus.map((m) => Number(m.estimatedPrice) || 0).filter((p) => p > 0);
    const minP = prices.length ? Math.min(...prices) : 320000;
    const maxP = prices.length ? Math.max(...prices) : 690000;
    const menuNotesBlock =
      Array.isArray(siteConfig.menuStandardNotes) && siteConfig.menuStandardNotes.filter(Boolean).length > 0
        ? `\n${siteConfig.menuStandardNotes.filter(Boolean).map((n) => `• ${n}`).join('\n')}`
        : '';
    return {
      reply: `Dạ ${siteConfig.brandName} có trọn bộ **${setMenus.length} Set Menu Tiệc Cưới** với mức giá từ **${fmt(minP)}đ đến ${fmt(maxP)}đ / khách** (${siteConfig.menuSubNote || siteConfig.vatNote}).${menuNotesBlock}\n\n🍱 Xem chi tiết từng món tại: **[Thực đơn Tiệc Cưới](/thuc-don?tab=SET_TIEC)**\n📖 Hoặc xem **[Catalogue Tiệc Cưới](/catalogue-tiec-cuoi)** & **[Dự toán Chi phí](/du-toan-chi-phi)** ạ!`,
      suggestions: ['🍱 Xem Menu Tiệc chi tiết', '📖 Xem Catalogue Tiệc Cưới', '📝 Tính dự toán trọn gói'],
      isFallback: false,
    };
  }

  if (matchAny(msg, ['vat', 'thuế', 'hóa đơn', 'xuất vat'])) {
    if (aiVatRule?.answer) {
      return {
        reply: `${aiVatRule.answer}\n\n📌 *Lưu ý chính thức:* ${siteConfig.vatNote}`,
        suggestions: ['📝 Tính dự toán ngay', `📞 Gọi Hotline ${hotline}`],
        isFallback: false,
      };
    }
    const coverBlock =
      Array.isArray(siteConfig.coverNotes) && siteConfig.coverNotes.filter(Boolean).length > 0
        ? `\n${siteConfig.coverNotes.filter(Boolean).map((n) => `• ${n}`).join('\n')}`
        : '';
    return {
      reply:
        `Dạ về chính sách thuế tại ${siteConfig.brandName}:\n• ${siteConfig.vatNote}${coverBlock}\n\n👉 Tự tính chi phí tại: **[Dự toán Chi phí](/du-toan-chi-phi)** ạ!`,
      suggestions: ['📝 Tính dự toán ngay', `📞 Gọi Hotline ${hotline}`],
      isFallback: false,
    };
  }

  if (matchAny(msg, ['quy trình', 'đặt cọc', 'tiền cọc', 'cọc giữ', 'giai đoạn', 'giữ ngày', 'giữ sảnh'])) {
    const steps = Array.isArray(siteConfig.bookingSteps) ? siteConfig.bookingSteps : [];
    const stepLines = steps.map(
      (st) => `• **${st.step}. ${st.title}** *(${st.timing})*:\n  - ${(st.items || []).join('\n  - ')}`
    );
    return {
      reply: `Dạ **Quy trình đặt tiệc cưới ${steps.length} giai đoạn** tại ${siteConfig.brandName}:\n\n${stepLines.join('\n\n')}\n\n👉 Xem chi tiết tại **[Catalogue Tiệc Cưới](/catalogue-tiec-cuoi)** hoặc **[Dự toán Chi phí](/du-toan-chi-phi)** ạ!`,
      suggestions: ['📖 Mở Catalogue Tiệc Cưới', '📝 Tính Dự toán ngay', `📞 Hotline ${hotline}`],
      isFallback: false,
    };
  }

  if (matchAny(msg, ['dự toán', 'tính chi phí', 'ngân sách', 'chi phí', 'brochure', 'catalogue'])) {
    return {
      reply:
        'Dạ Quý khách có thể xem **[Catalogue Tiệc Cưới](/catalogue-tiec-cuoi)** và tự lập dự toán trong 3 phút tại **[Dự toán Chi phí](/du-toan-chi-phi)** ạ!',
      suggestions: ['📖 Mở Catalogue Tiệc Cưới', '📝 Tính Dự toán ngay', `📞 Hotline ${hotline}`],
      isFallback: false,
    };
  }

  return {
    reply:
      `Dạ em đã ghi nhận câu hỏi của Quý khách! Em có thể hỗ trợ ngay về Không gian ${venues.length} sảnh, ${menus.filter((m) => m.category === 'SET_TIEC').length} Set Menu, Catalogue Tiệc Cưới và Dự toán chi phí.\n\n👉 Xem nhanh **[Catalogue Tiệc Cưới](/catalogue-tiec-cuoi)** hoặc gọi **Hotline ${hotline}** để được chuyên viên hỗ trợ trực tiếp ạ!`,
    suggestions: generateContextualSuggestions(),
    isFallback: true,
  };
}

function generateContextualSuggestions() {
  return [
    '📖 Xem Catalogue Tiệc Cưới',
    '📝 Lập dự toán chi phí tiệc cưới',
    '🏛️ Khám phá 5 sảnh hội trường',
    '🍱 Xem Menu & Bảng giá đồ uống',
  ];
}
