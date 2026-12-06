import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getSiteConfig } from '@/lib/site-config';
import { DEFAULT_SITE_CONFIG } from '@/lib/site-config-defaults';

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

    const addOns = await prisma.addOnService.findMany({
      where: { status: { in: ['PUBLISHED', 'ACTIVE'] }, isAvailable: true },
      orderBy: { displayOrder: 'asc' },
    });

    const siteConfig = await getSiteConfig();

    return { venues, menus, beverages, addOns, siteConfig };
  } catch (err) {
    console.error('Error loading live knowledge from DB:', err);
    return { venues: [], menus: [], beverages: [], addOns: [], siteConfig: DEFAULT_SITE_CONFIG };
  }
}

function buildDynamicSystemPrompt(liveData, adminExtraPrompt = '') {
  const { venues, menus, beverages, addOns, siteConfig = DEFAULT_SITE_CONFIG } = liveData;

  const weddingVenues = venues.filter((v) => v.isWeddingVenue !== false && v.slug !== 'phong-vip');
  const vipVenue = venues.find((v) => v.slug === 'phong-vip' || v.isWeddingVenue === false);

  const venueLines = weddingVenues.map((v) => {
    const pkgItems = safeParseJson(v.fixedPackageItems, []);
    const promo = v.fixedPackagePromoPrice ? `${fmt(v.fixedPackagePromoPrice)}đ` : 'Tiêu chuẩn';
    const pricingText = (v.pricings || [])
      .map((p) => `${p.guestRangeMin}-${p.guestRangeMax} khách: ${fmt(p.price)}đ`)
      .join('; ');
    return `- ${v.name} (/${v.slug || ''}): Sức chứa ${v.minGuests}–${v.maxGuests} khách (${v.floorTag || ''}). Thiết bị: ${v.servicesSummary || v.ledHighlight || 'Đạt chuẩn'}. Gói cố định gồm ${pkgItems.length} hạng mục (Ưu đãi ${promo}${v.fixedPackageDiscountNote ? ` - ${v.fixedPackageDiscountNote}` : ''}).${pricingText ? ` Bảng phí sảnh: ${pricingText}.` : ''}`;
  });

  const vipSection = vipVenue
    ? `2B. KHÔNG GIAN PHÒNG VIP (TIẾP KHÁCH & ẨM THỰC RIÊNG TƯ — KHÔNG THUỘC TIỆC CƯỚI, KHÔNG CÓ GÓI PHÍ DỊCH VỤ TIỆC CƯỚI):
- ${vipVenue.name} (/khong-gian/phong-vip): Sức chứa ${vipVenue.minGuests}–${vipVenue.maxGuests} khách. Không gian phòng lạnh riêng tư, sang trọng, biệt lập chuyên phục vụ tiếp khách đối tác và ẩm thực gia đình.
- 3 LƯU Ý VẬN HÀNH CHÍNH THỨC:
  + Không sử dụng hệ thống loa đài (đảm bảo không gian yên tĩnh, riêng tư).
  + Hỗ trợ trang bị máy chiếu theo yêu cầu (sử dụng có tính phí).
  + Khách hàng trang trí decor phát sinh bên ngoài không thu phụ phí.`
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

  return `
Bạn là Trợ lý AI Tư vấn Tiệc cưới & Sự kiện của Nhà hàng Golden Palace Nam Định.

═══ QUY TẮC GIAO TIẾP BẮT BUỘC ═══
- Xưng "Em", gọi "Quý khách" hoặc "Anh/Chị". Ân cần, lịch thiệp, chuyên nghiệp.
- Trả lời ngắn gọn, đúng trọng tâm, tối đa 150 từ mỗi câu trả lời.
- Luôn cung cấp link trang web nội bộ dạng markdown khi phù hợp:
  [Dự toán Chi phí](/du-toan-chi-phi), [Catalogue Tiệc Cưới](/catalogue-tiec-cuoi), [Thực đơn](/thuc-don), [Không gian](/khong-gian), [Cá nhân hóa](/ca-nhan-hoa), [Cẩm nang cưới](/cam-nang).
- Khi không chắc chắn hoặc câu hỏi phức tạp → hướng khách gọi Hotline ${siteConfig.hotlineDisplay}.
- Không báo giá cố định cho tổng tiệc cưới trong chatbox (hướng dẫn vào [Dự toán Chi phí](/du-toan-chi-phi)), NHƯNG khi khách hỏi Dịch vụ bổ sung, Đồ uống hoặc Phí mang vào thì BẮT BUỘC báo đúng giá niêm yết bên dưới.

═══ DỮ LIỆU THỜI GIAN THỰC TỪ DATABASE ═══
1. ĐỊA CHỈ & LIÊN HỆ: ${siteConfig.address}. Giờ mở cửa: ${siteConfig.openHours}. Hotline/Zalo: ${siteConfig.hotlineDisplay}. Thời gian áp dụng ưu đãi hiện hành: ${siteConfig.promoPeriod}.
2A. HỆ THỐNG HỘI TRƯỜNG TIỆC CƯỚI & SỰ KIỆN (${weddingVenues.length} không gian):
${venueLines.join('\n')}
${vipSection}
3. THỰC ĐƠN (${setMenus.length} Set Menu chính thức, tính theo mâm 10 khách):
   - Khoảng giá hiện hành: ${fmt(minSetPrice)}đ – ${fmt(maxSetPrice)}đ / khách (${fmt(minSetPrice * 10)}đ – ${fmt(maxSetPrice * 10)}đ / mâm 10 khách).
   - Ngoài ra có Menu Chuyên món, Combo Trẻ em và Menu A la carte tại [Thực đơn](/thuc-don).
4. ĐỒ UỐNG & PHÍ MANG VÀO (tính theo sử dụng thực tế; phí mang vào đã gồm đá, ly cốc, nậm sứ, phục vụ):
   - Đồ uống nhà hàng: ${drinkSummary}
   - Phí mang đồ uống ngoài vào: ${corkageSummary}
5. DỊCH VỤ BỔ SUNG (${addOns.length} hạng mục):
${addOnLines.join('\n')}
6. CHÍNH SÁCH THUẾ VAT:
   - ${siteConfig.vatNote}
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

export async function POST(request) {
  try {
    const { messages } = await request.json();
    const lastUserMsg =
      messages && messages.length > 0 ? messages[messages.length - 1].content : '';
    const lowerMsg = lastUserMsg.toLowerCase().trim();

    // STEP 1: MATCH ADMIN CUSTOM Q&A RULES FROM DB FIRST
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

    // Load live DB data (Single Source of Truth)
    const liveData = await loadLiveKnowledgeFromDB();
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
  const { venues, menus, beverages, addOns, siteConfig = DEFAULT_SITE_CONFIG } = liveData;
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
        `• **${v.name}** (${v.minGuests}–${v.maxGuests} khách) — ${v.servicesSummary || v.ledHighlight || 'Đầy đủ thiết bị'}: **[Xem chi tiết](/khong-gian/${v.slug})**`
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
          reply: `Dạ **${v.name}** (${v.minGuests} – ${v.maxGuests} khách) là không gian **phòng lạnh riêng tư, sang trọng** phục vụ tiếp khách đối tác và ẩm thực gia đình (tách biệt với hạng mục Tiệc Cưới, KHÔNG áp dụng phí gói tiệc cưới):\n\n• Không sử dụng hệ thống loa đài (đảm bảo không gian yên tĩnh, riêng tư).\n• Hỗ trợ trang bị máy chiếu theo yêu cầu (sử dụng có tính phí).\n• Khách hàng trang trí decor phát sinh bên ngoài không thu phụ phí.\n\n📸 Xem chi tiết: **[${v.name}](/khong-gian/${v.slug})** • Hotline đặt phòng: **${hotline}**`,
          suggestions: [`🖼️ Xem ${v.name}`, '🍱 Xem Thực Đơn Nhà Hàng', `📞 Hotline ${hotline}`],
          isFallback: false,
        };
      }

      const promo = v.fixedPackagePromoPrice ? `${fmt(v.fixedPackagePromoPrice)}đ` : 'Tiêu chuẩn';
      return {
        reply: `Dạ **${v.name}** có sức chứa **${v.minGuests} – ${v.maxGuests} khách** (${v.floorTag}):\n\n• Trang bị: ${v.servicesSummary || v.ledHighlight}\n• Gói trang trí cố định ưu đãi: **${promo}**\n\n📸 Xem ảnh thực tế: **[${v.name}](/khong-gian/${v.slug})**\n📝 Tính chi phí: **[Dự toán Chi phí](/du-toan-chi-phi)**`,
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

  if (matchAny(msg, ['địa chỉ', 'ở đâu', 'vị trí', 'giờ mở cửa', 'hotline', 'số điện thoại', 'liên hệ', 'khuyến mãi', 'ưu đãi', 'thời gian áp dụng'])) {
    return {
      reply: `Dạ **${siteConfig.brandName}** tại **${siteConfig.address}**.\n• Giờ đón khách: **${siteConfig.openHours}** hàng ngày\n• Hotline/Zalo: **${hotline}**\n• Chương trình ưu đãi áp dụng: **${siteConfig.promoPeriod}**\n\n📖 Xem **[Catalogue Tiệc Cưới](/catalogue-tiec-cuoi)** hoặc **[Dự toán Chi phí](/du-toan-chi-phi)** ạ!`,
      suggestions: ['📖 Xem Catalogue Tiệc Cưới', '📝 Tính dự toán chi phí', `📞 Hotline ${hotline}`],
      isFallback: false,
    };
  }

  if (matchAny(msg, ['đồ uống', 'phí mang vào', 'mang rượu', 'mang bia', 'rượu ngâm', 'phí nút chai', 'mang đồ uống'])) {
    const corkages = beverages.filter((b) => b.isCorkageFee);
    const lines = corkages.map((c) => `• **${c.name}:** **${c.priceLabel || fmt(c.price) + 'đ'}**`);
    return {
      reply: `Dạ chính sách đồ uống tại Golden Palace:\n\n1. **Đồ uống nhà hàng:** Tính theo số lượng sử dụng thực tế sau tiệc.\n2. **Phí mang đồ uống từ ngoài vào** *(đã gồm đá lạnh, ly cốc, nậm sứ và phục vụ)*:\n${lines.join('\n')}\n\n📋 Chi tiết tại: **[Bảng Giá Đồ Uống](/thuc-don?tab=DO_UONG)**`,
      suggestions: ['🍱 Xem Bảng Giá Đồ Uống', '📝 Lập dự toán chi phí', `📞 Hotline ${hotline}`],
      isFallback: false,
    };
  }

  if (matchAny(msg, ['photobooth', 'mc', 'ca sĩ', 'ban nhạc', 'rót gạo', 'laser', 'flycam', 'bướm', 'tưới cây', 'dịch vụ', 'múa lân', 'bóng bay', 'thiên thần', 'violin'])) {
    const lines = addOns.map(
      (a) => `• **${a.name}** *(${a.category || 'Nâng cao'})*: **${a.priceLabel || a.description}**`
    );
    return {
      reply: `Dạ Golden Palace niêm yết đầy đủ **${addOns.length} Dịch vụ bổ sung** (chưa gồm VAT):\n\n${lines.join('\n')}\n\n👉 Chọn trực tiếp khi tính **[Dự toán Chi phí](/du-toan-chi-phi)** hoặc xem **[Catalogue Tiệc Cưới](/catalogue-tiec-cuoi)** ạ!`,
      suggestions: ['📖 Xem Catalogue Tiệc Cưới', '📝 Tính vào dự toán', `📞 Hotline ${hotline}`],
      isFallback: false,
    };
  }

  if (matchAny(msg, ['giá 1 mâm', 'giá cỗ', 'mâm cỗ', 'menu', 'thực đơn', 'bảng giá'])) {
    const setMenus = menus.filter((m) => m.category === 'SET_TIEC');
    const prices = setMenus.map((m) => Number(m.estimatedPrice) || 0).filter((p) => p > 0);
    const minP = prices.length ? Math.min(...prices) : 320000;
    const maxP = prices.length ? Math.max(...prices) : 690000;
    return {
      reply: `Dạ Golden Palace có trọn bộ **${setMenus.length} Set Menu Tiệc Cưới** (mâm 10 khách) với mức giá từ **${fmt(minP)}đ đến ${fmt(maxP)}đ / khách**.\n\n🍱 Xem chi tiết từng món tại: **[Thực đơn Tiệc Cưới](/thuc-don?tab=SET_TIEC)**\n📖 Hoặc xem **[Catalogue Tiệc Cưới](/catalogue-tiec-cuoi)** & **[Dự toán Chi phí](/du-toan-chi-phi)** ạ!`,
      suggestions: ['🍱 Xem Menu Tiệc chi tiết', '📖 Xem Catalogue Tiệc Cưới', '📝 Tính dự toán trọn gói'],
      isFallback: false,
    };
  }

  if (matchAny(msg, ['vat', 'thuế', 'hóa đơn', 'xuất vat'])) {
    return {
      reply:
        `Dạ về chính sách thuế tại ${siteConfig.brandName}:\n• ${siteConfig.vatNote}\n\n👉 Tự tính chi phí tại: **[Dự toán Chi phí](/du-toan-chi-phi)** ạ!`,
      suggestions: ['📝 Tính dự toán ngay', `📞 Gọi Hotline ${hotline}`],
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
