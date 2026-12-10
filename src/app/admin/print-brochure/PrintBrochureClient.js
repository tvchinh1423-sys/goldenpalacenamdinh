'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import { DEFAULT_SITE_CONFIG } from '@/lib/site-config-defaults';
import {
  DEFAULT_PRINT_STUDIO_CONFIG,
  mergeStudioConfig,
} from '@/lib/print-studio-defaults';
import { isEntertainmentAddOn, sortAddOnsByPriceAsc } from '@/lib/addon-utils';
import {
  downloadStandaloneBrochureHtml,
  EXPORT_HTML_FILENAME,
} from '@/lib/brochure-html-exporter';

/* Định dạng số chuẩn Việt Nam dùng dấu chấm (.) phân tách hàng nghìn */
function fmt(n) {
  const num = Math.round(Number(n) || 0);
  return String(num).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function normalizeVNText(str = '') {
  return String(str ?? '')
    .replace(/(\d+),(\d{3})/g, '$1.$2')
    .replace(/(\d+)\s+m²/g, '$1m²')
    .replace(/\u0392\u0399\u0391/g, 'BIA');
}

function parseNumber(val, fallback = 0) {
  const digits = String(val ?? '')
    .replace(/\./g, '')
    .replace(/,/g, '')
    .replace(/[^\d]/g, '');
  return digits ? Number(digits) : fallback;
}

function getTodayVN() {
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date());
}

function compressImageToJpeg(file, maxDim = 1600, quality = 0.85) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = ev.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function EditableText({
  value,
  onCommit,
  editMode,
  isNumeric = false,
  fieldKey,
  className = '',
  style,
  tag: Tag = 'span',
}) {
  const ref = useRef(null);
  const [blurTick, setBlurTick] = useState(0);

  useEffect(() => {
    if (!editMode || !ref.current) return;
    if (document.activeElement !== ref.current) {
      const nextStr = String(value ?? '');
      if (ref.current.textContent !== nextStr) {
        ref.current.textContent = nextStr;
      }
    }
  }, [value, editMode, blurTick]);

  if (!editMode) {
    return (
      <Tag className={className} style={style} data-field-key={fieldKey}>
        {value}
      </Tag>
    );
  }

  return (
    <Tag
      ref={ref}
      contentEditable
      suppressContentEditableWarning
      data-field-key={fieldKey}
      style={style}
      onClick={(e) => e.stopPropagation()}
      onPaste={(e) => {
        e.preventDefault();
        const plain = e.clipboardData?.getData('text/plain') || '';
        document.execCommand('insertText', false, plain);
      }}
      onInput={(e) => {
        const text = e.currentTarget.textContent ?? '';
        if (isNumeric) {
          onCommit(parseNumber(text, 0));
        } else {
          onCommit(text);
        }
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          e.currentTarget.blur();
        }
      }}
      onBlur={(e) => {
        const nextVal = e.currentTarget.textContent ?? '';
        if (isNumeric) {
          const parsed = parseNumber(nextVal, 0);
          onCommit(parsed);
        } else {
          onCommit(nextVal.trim());
        }
        setBlurTick((t) => t + 1);
      }}
      className={`${className} outline-1 outline-dashed outline-amber-600/80 rounded px-0.5 bg-amber-50/40 focus:outline-2 focus:outline-amber-700 focus:bg-amber-50 print:outline-none print:bg-transparent cursor-text`}
    />
  );
}

function MasterFooter({
  pageNum,
  releaseDate,
  onChangeReleaseDate,
  isBW,
  siteConfig,
  onUpdateSiteField,
  studioColors,
  editMode,
  getText,
  setText,
}) {
  const numStr = String(pageNum).padStart(2, '0');
  const accentColor = isBW ? '#000000' : studioColors?.accentColor || '#8B6914';
  const website = siteConfig?.websiteUrl || 'goldenpalacenamdinh.com';
  const hotline = siteConfig?.hotline || '02286 595959';
  const brandName = siteConfig?.brandName || 'GOLDEN PALACE NAM ĐỊNH';
  const brandSubtitle =
    siteConfig?.brandSubtitle || 'Trung tâm hội nghị, tiệc cưới & nhà hàng';

  return (
    <footer
      className="shrink-0 mt-auto pt-2 bg-white flex items-center justify-between gap-3 text-[10px]"
      style={{ borderTop: `2px solid ${accentColor}` }}
    >
      <div className="flex items-center gap-2 shrink-0">
        <span
          className="inline-flex items-center justify-center w-7 h-7 bg-white font-bold text-xs tracking-wider"
          style={{ border: `2px solid ${accentColor}`, color: accentColor }}
        >
          {numStr}
        </span>
        <img
          src="/logo-icon.png"
          alt="Golden Palace Logo"
          width={28}
          height={28}
          loading="eager"
          decoding="sync"
          className={`w-7 h-7 object-contain shrink-0 ${
            isBW ? 'grayscale contrast-125' : ''
          }`}
        />
        <div className="leading-tight">
          <div
            className="font-playfair font-bold uppercase tracking-wider text-[10.5px]"
            style={{ color: accentColor }}
          >
            <EditableText
              value={brandName}
              editMode={editMode}
              onCommit={(val) => onUpdateSiteField?.('brandName', val)}
            />
          </div>
          <div className="text-[8.5px] text-gray-700">
            <EditableText
              value={brandSubtitle}
              editMode={editMode}
              onCommit={(val) => onUpdateSiteField?.('brandSubtitle', val)}
            />
          </div>
        </div>
      </div>

      <div className="text-center leading-tight px-1">
        <div className="font-bold text-[#111111]">
          <EditableText
            value={website}
            editMode={editMode}
            onCommit={(val) => onUpdateSiteField?.('websiteUrl', val)}
          />{' '}
          |{' '}
          <EditableText
            value={hotline}
            editMode={editMode}
            onCommit={(val) => onUpdateSiteField?.('hotline', val)}
          />
        </div>
        <div className="italic text-[9px] text-gray-700 mt-0.5">
          <EditableText
            value={getText('footerNote')}
            editMode={editMode}
            onCommit={(val) => setText('footerNote', val)}
          />
        </div>
      </div>

      <div className="text-right font-semibold text-[#111111] whitespace-nowrap shrink-0">
        <EditableText
          value={getText('releaseDateLabel')}
          editMode={editMode}
          onCommit={(val) => setText('releaseDateLabel', val)}
        />{' '}
        <span
          id={pageNum === 1 ? 'dynamic-release-date' : undefined}
          className="font-bold dynamic-release-date"
        >
          <EditableText
            value={releaseDate}
            editMode={editMode}
            onCommit={(val) => onChangeReleaseDate?.(val)}
          />
        </span>
      </div>
    </footer>
  );
}

const BLOCK_LABELS = {
  'cover:header': 'Bìa • Đầu trang & Thương hiệu',
  'cover:title': 'Bìa • Tiêu đề Chương trình',
  'cover:hero': 'Bìa • Ảnh đại diện Sảnh',
  'cover:notes': 'Bìa • Thông tin chung & Lưu ý',
  'cover:contact': 'Bìa • Liên hệ & Mã QR',
  'addons:header': 'Trang 05 • Tiêu đề Dịch vụ',
  'addons:entertainment': 'Trang 05 • Giải trí nâng cao',
  'addons:accessory': 'Trang 05 • Phụ kiện nâng cao',
  'addons:policy': 'Trang 05 • Lưu ý & Mã QR',
  'drinks:header': 'Trang 11 • Tiêu đề Đồ uống',
  'drinks:drinks': 'Trang 11 • Đồ uống Nhà hàng',
  'drinks:corkage': 'Trang 11 • Phí mang vào',
  'drinks:note': 'Trang 11 • Lưu ý Đồ uống',
};

export default function PrintBrochureClient({
  venues: initialVenues = [],
  setMenus: initialSetMenus = [],
  drinks: initialDrinks = [],
  corkageFees: initialCorkageFees = [],
  addOns: initialAddOns = [],
  siteConfig: initialSiteConfig = DEFAULT_SITE_CONFIG,
  printStudioConfig: initialStudioConfig = DEFAULT_PRINT_STUDIO_CONFIG,
  todayDate = '',
  userRole = 'STAFF',
}) {
  const router = useRouter();
  const isAdmin = userRole === 'ADMIN';
  const cfg = { ...DEFAULT_SITE_CONFIG, ...(initialSiteConfig || {}) };

  const [colorMode, setColorMode] = useState('color'); // 'color' | 'bw'
  const [zoomPercent, setZoomPercent] = useState(90); // 75 | 90 | 100
  const [studioTab, setStudioTab] = useState('common'); // 'layout' | 'block' | 'common'
  const [processModalOpen, setProcessModalOpen] = useState(false);
  const [activePageNum, setActivePageNum] = useState(1);
  const [editMode, setEditMode] = useState(false);
  const [savingSync, setSavingSync] = useState(false);
  const [exportingHtml, setExportingHtml] = useState(false);
  const [syncMessage, setSyncMessage] = useState(null);
  const [copiedBrochureLink, setCopiedBrochureLink] = useState(false);

  // Studio Design Config (PPT-style)
  const [studioConfig, setStudioConfig] = useState(() =>
    mergeStudioConfig(initialStudioConfig)
  );
  const [selectedBlockId, setSelectedBlockId] = useState(null);
  const [newBoxPageNum, setNewBoxPageNum] = useState(1);
  const [overflowPages, setOverflowPages] = useState([]);
  const [checkedOverflow, setCheckedOverflow] = useState(false);
  const pagesContainerRef = useRef(null);

  // Site Config fields (Single Source of Truth)
  const [brandNameState, setBrandNameState] = useState(cfg.brandName);
  const [brandSubtitleState, setBrandSubtitleState] = useState(cfg.brandSubtitle);
  const [programTitleState, setProgramTitleState] = useState(
    cfg.programTitle ||
      initialStudioConfig?.texts?.coverTitle ||
      DEFAULT_SITE_CONFIG.programTitle
  );
  const [catalogueTitleState, setCatalogueTitleState] = useState(
    cfg.catalogueTitle || DEFAULT_SITE_CONFIG.catalogueTitle
  );
  const [websiteUrlState, setWebsiteUrlState] = useState(cfg.websiteUrl);
  const [openHoursState, setOpenHoursState] = useState(cfg.openHours);
  const [promoPeriod, setPromoPeriod] = useState(cfg.promoPeriod);
  const [addressState, setAddressState] = useState(cfg.address);
  const [hotlineState, setHotlineState] = useState(cfg.hotline);
  const [vatNoteState, setVatNoteState] = useState(cfg.vatNote);
  const [bookingStepsState, setBookingStepsState] = useState(() =>
    structuredClone(
      Array.isArray(cfg.bookingSteps) && cfg.bookingSteps.length > 0
        ? cfg.bookingSteps
        : DEFAULT_SITE_CONFIG.bookingSteps
    )
  );
  const [addonsNotes, setAddonsNotes] = useState(() =>
    structuredClone(
      Array.isArray(cfg.addonsNotes) && cfg.addonsNotes.length > 0
        ? cfg.addonsNotes
        : DEFAULT_SITE_CONFIG.addonsNotes
    )
  );
  const [menuSubNoteState, setMenuSubNoteState] = useState(
    cfg.menuSubNote ??
      initialStudioConfig?.texts?.menuSubNote ??
      DEFAULT_SITE_CONFIG.menuSubNote
  );
  const [drinksSubNoteState, setDrinksSubNoteState] = useState(
    cfg.drinksSubNote ??
      initialStudioConfig?.texts?.drinksSubNote ??
      DEFAULT_SITE_CONFIG.drinksSubNote
  );
  const [drinksNoteState, setDrinksNoteState] = useState(
    cfg.drinksNote ??
      initialStudioConfig?.texts?.drinksNoteBody ??
      DEFAULT_SITE_CONFIG.drinksNote
  );
  const [releaseDate, setReleaseDate] = useState(() => todayDate || getTodayVN());

  const liveSiteConfig = useMemo(
    () => ({
      ...cfg,
      brandName: brandNameState,
      brandSubtitle: brandSubtitleState,
      websiteUrl: websiteUrlState,
      openHours: openHoursState,
      address: addressState,
      hotline: hotlineState,
    }),
    [
      cfg,
      brandNameState,
      brandSubtitleState,
      websiteUrlState,
      openHoursState,
      addressState,
      hotlineState,
    ]
  );

  const handleUpdateSiteField = (field, val) => {
    if (field === 'brandName') setBrandNameState(val);
    else if (field === 'brandSubtitle') setBrandSubtitleState(val);
    else if (field === 'websiteUrl') setWebsiteUrlState(val);
    else if (field === 'openHours') setOpenHoursState(val);
    else if (field === 'hotline') setHotlineState(val);
    else if (field === 'address') setAddressState(val);
  };

  const getText = (key) =>
    studioConfig.texts?.[key] ?? DEFAULT_PRINT_STUDIO_CONFIG.texts?.[key] ?? '';

  const setText = (key, val) => {
    setStudioConfig((prev) => ({
      ...prev,
      texts: {
        ...(prev.texts || DEFAULT_PRINT_STUDIO_CONFIG.texts),
        [key]: val,
      },
    }));
  };

  // Editable Draft Data States
  const [venuesState, setVenuesState] = useState(() =>
    structuredClone(
      (initialVenues || []).filter(
        (v) => v.isWeddingVenue !== false && v.slug !== 'phong-vip'
      )
    )
  );
  const [setMenusState, setSetMenusState] = useState(() =>
    structuredClone(initialSetMenus)
  );
  const [drinksState, setDrinksState] = useState(() =>
    structuredClone(initialDrinks)
  );
  const [corkageState, setCorkageState] = useState(() =>
    structuredClone(initialCorkageFees)
  );
  const [addOnsState, setAddOnsState] = useState(() =>
    structuredClone(initialAddOns)
  );

  // Track deleted DB records for real CRUD sync
  const [deletedAddOnIds, setDeletedAddOnIds] = useState([]);
  const [deletedBeverageIds, setDeletedBeverageIds] = useState([]);
  const [uploadingPhotoModal, setUploadingPhotoModal] = useState(false);

  // Page 01 & Page 10 Editable Config Blocks
  const [coverImageUrl, setCoverImageUrl] = useState(
    () =>
      cfg.coverImageUrl ||
      initialVenues.find((v) => v.slug === 'tang-2')?.images?.[0] ||
      '/images/hd-venues/tang-2-hd-15.jpg'
  );
  const [coverNotes, setCoverNotes] = useState(() =>
    structuredClone(cfg.coverNotes || DEFAULT_SITE_CONFIG.coverNotes)
  );
  const [menuStandardNotes, setMenuStandardNotes] = useState(() =>
    structuredClone(
      cfg.menuStandardNotes || DEFAULT_SITE_CONFIG.menuStandardNotes
    )
  );

  // PPT Photo Editor Modal state
  const [photoModal, setPhotoModal] = useState(null); // { type, venueId?, slotIdx?, imageKey, currentUrl, gallery: [], posX, posY, zoom }
  const [customPhotoInput, setCustomPhotoInput] = useState('');

  useEffect(() => {
    setReleaseDate(getTodayVN());
  }, []);

  const isBW = colorMode === 'bw';
  const activeAccent = isBW ? '#000000' : studioConfig.colors.accentColor || '#8B6914';
  const activeBorder = isBW ? '#000000' : studioConfig.colors.borderColor || '#8B6914';
  const activeText = isBW ? '#000000' : studioConfig.colors.textColor || '#111111';
  const activeTint = isBW ? '#FFFFFF' : studioConfig.colors.tintBg || '#FBF8F1';
  const imgTone = isBW ? 'grayscale contrast-110' : '';

  const pagePadStyle = {
    padding: `${studioConfig.spacing.pagePadYmm}mm ${studioConfig.spacing.pagePadXmm}mm`,
    color: activeText,
    lineHeight: studioConfig.typography.lineHeight,
  };

  // Pages 02, 03, 04: Tầng 2, Tầng 3, Tầng 4 ONLY (KHÔNG bao gồm Phòng VIP)
  const weddingHalls = useMemo(() => {
    const order = ['tang-2', 'tang-3', 'tang-4'];
    return order
      .map((slug) => venuesState.find((v) => v.slug === slug))
      .filter(Boolean);
  }, [venuesState]);

  // Page 05: Split Add-Ons into 2 tables (giá tăng dần, "Liên hệ" cuối bảng)
  const entertainmentAddOns = useMemo(
    () =>
      sortAddOnsByPriceAsc(
        addOnsState.filter((a) => isEntertainmentAddOn(a))
      ),
    [addOnsState]
  );

  const accessoryAddOns = useMemo(
    () =>
      sortAddOnsByPriceAsc(
        addOnsState.filter((a) => !isEntertainmentAddOn(a))
      ),
    [addOnsState]
  );

  // Pages 06–09 (4 sets/page = Set 1..16), Page 10 (Set 17..18)
  const menuPages4x4 = useMemo(() => {
    const first16 = setMenusState.slice(0, 16);
    const chunks = [];
    for (let i = 0; i < first16.length; i += 4) {
      chunks.push(first16.slice(i, i + 4));
    }
    return chunks;
  }, [setMenusState]);

  const set17And18 = useMemo(() => setMenusState.slice(16, 18), [setMenusState]);

  // Page 11: Drinks grouped by ASCII Latin titles: 1. RƯỢU, 2. BIA, 3. NƯỚC LỌC & NƯỚC NGỌT
  const drinkGroups = useMemo(() => {
    const ruou = drinksState.filter((d) =>
      String(d.category || '').toLowerCase().includes('rượu')
    );
    const bia = drinksState.filter((d) => {
      const cat = normalizeVNText(d.category || '').toLowerCase();
      return cat.includes('bia');
    });
    const nuoc = drinksState.filter((d) => {
      const cat = normalizeVNText(d.category || '').toLowerCase();
      return !cat.includes('rượu') && !cat.includes('bia');
    });
    const rawGroups = [
      { title: getText('drinksGroupRuou'), textKey: 'drinksGroupRuou', categoryKey: 'Rượu', items: ruou },
      { title: getText('drinksGroupBia'), textKey: 'drinksGroupBia', categoryKey: 'Bia', items: bia },
      { title: getText('drinksGroupNuoc'), textKey: 'drinksGroupNuoc', categoryKey: 'Nước lọc & Nước ngọt', items: nuoc },
    ];
    return rawGroups;
  }, [drinksState, studioConfig.texts]);

  /* ═══ STUDIO STYLE HELPERS ═══ */
  const updateStudioGlobal = (section, key, val) => {
    setStudioConfig((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [key]: val,
      },
    }));
  };

  const getBlockStyle = (blockId) => {
    const bs = studioConfig.blockStyles?.[blockId] || {};
    const style = {};
    if (bs.fontSizePt) style.fontSize = `${bs.fontSizePt}pt`;
    if (bs.fontWeight) style.fontWeight = bs.fontWeight;
    if (bs.fontStyle) style.fontStyle = bs.fontStyle;
    if (!isBW && bs.color) style.color = bs.color;
    if (!isBW && bs.borderColor) style.borderColor = bs.borderColor;
    if (bs.paddingPx !== undefined && bs.paddingPx !== '') {
      style.padding = `${bs.paddingPx}px`;
    }
    return style;
  };

  const updateSelectedBlockStyle = (patch) => {
    if (!selectedBlockId) return;
    setStudioConfig((prev) => ({
      ...prev,
      blockStyles: {
        ...prev.blockStyles,
        [selectedBlockId]: {
          ...(prev.blockStyles?.[selectedBlockId] || {}),
          ...patch,
        },
      },
    }));
  };

  const resetSelectedBlockStyle = () => {
    if (!selectedBlockId) return;
    setStudioConfig((prev) => {
      const next = { ...(prev.blockStyles || {}) };
      delete next[selectedBlockId];
      return { ...prev, blockStyles: next };
    });
  };

  const moveBlockInOrder = (pageKey, blockName, dir) => {
    setStudioConfig((prev) => {
      const list = [...(prev.pageBlockOrder?.[pageKey] || [])];
      const idx = list.indexOf(blockName);
      if (idx === -1) return prev;
      const target = idx + dir;
      if (target < 0 || target >= list.length) return prev;
      const tmp = list[idx];
      list[idx] = list[target];
      list[target] = tmp;
      return {
        ...prev,
        pageBlockOrder: {
          ...prev.pageBlockOrder,
          [pageKey]: list,
        },
      };
    });
  };

  const selectBlock = (e, blockId) => {
    if (!editMode || !isAdmin) return;
    e.stopPropagation();
    setSelectedBlockId(blockId);
    setStudioTab('block');
  };

  const jumpToPage = (p) => {
    setActivePageNum(p);
    setNewBoxPageNum(p);
    const id = `print-page-${String(p).padStart(2, '0')}`;
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const blockWrapperProps = (blockId, pageKey, blockName, orderIdx, orderTotal) => {
    const isSelected = editMode && isAdmin && selectedBlockId === blockId;
    return {
      onClick: (e) => selectBlock(e, blockId),
      className: `relative transition-shadow ${
        editMode && isAdmin
          ? isSelected
            ? 'ring-2 ring-blue-500 ring-offset-1 rounded-xs print:ring-0'
            : 'hover:outline hover:outline-1 hover:outline-dashed hover:outline-blue-400/70 print:outline-none'
          : ''
      }`,
      badge: isSelected ? (
        <div
          onClick={(e) => e.stopPropagation()}
          className="print:hidden -top-6 left-0 absolute z-30 flex items-center gap-1 bg-blue-600 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow-md whitespace-nowrap"
        >
          <span>{BLOCK_LABELS[blockId] || blockName}</span>
          {pageKey && orderTotal > 1 && (
            <>
              <button
                type="button"
                disabled={orderIdx === 0}
                onClick={() => moveBlockInOrder(pageKey, blockName, -1)}
                className="px-1 bg-blue-800 hover:bg-blue-900 rounded disabled:opacity-40 cursor-pointer"
                title="Đẩy khối lên"
              >
                ↑
              </button>
              <button
                type="button"
                disabled={orderIdx === orderTotal - 1}
                onClick={() => moveBlockInOrder(pageKey, blockName, 1)}
                className="px-1 bg-blue-800 hover:bg-blue-900 rounded disabled:opacity-40 cursor-pointer"
                title="Đẩy khối xuống"
              >
                ↓
              </button>
            </>
          )}
        </div>
      ) : null,
    };
  };

  const getCropStyle = (imageKey) => {
    const c = studioConfig.imageCrops?.[imageKey];
    if (!c) {
      return {
        objectPosition: imageKey === 'cover-hero' ? '50% 38%' : '50% 50%',
      };
    }
    const zoom = Number(c.zoom) || 1;
    return {
      objectPosition: `${c.posX ?? 50}% ${c.posY ?? 50}%`,
      transform: zoom > 1 ? `scale(${zoom})` : undefined,
      transformOrigin: `${c.posX ?? 50}% ${c.posY ?? 50}%`,
    };
  };

  const preventLastWordOrphan = (str = '') => {
    const clean = String(str || '').trim().replace(/Tỉnh Ninh Bình/g, 'Tỉnh\u00A0Ninh\u00A0Bình');
    const lastSpace = clean.lastIndexOf(' ');
    if (lastSpace <= 0) return clean;
    return `${clean.slice(0, lastSpace)}\u00A0${clean.slice(lastSpace + 1)}`;
  };

  const renderQrCaption = (captionStr = '', domainStr = '') => {
    const cleanDomain = String(domainStr || '').trim();
    const upperCap = String(captionStr || '').trim();
    if (!cleanDomain) return preventLastWordOrphan(upperCap);
    const re = new RegExp(`(${cleanDomain.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'i');
    const parts = upperCap.split(re);
    if (parts.length < 3) return preventLastWordOrphan(upperCap);
    return (
      <>
        <span>{parts[0].trim()}</span>
        <span className="block whitespace-nowrap font-extrabold tracking-tight text-[9.5px] my-0.5">
          {cleanDomain.toUpperCase()}
        </span>
        <span>{preventLastWordOrphan(parts.slice(2).join('').trim())}</span>
      </>
    );
  };

  const addCustomBox = () => {
    const newBox = {
      id: `box-${Date.now()}`,
      pageNum: Number(newBoxPageNum) || 1,
      title: 'Ghi chú bổ sung',
      content: 'Nhập nội dung ghi chú tùy chỉnh tại đây...',
      fontSizePt: 10,
      textColor: '#111111',
      borderColor: '#8B6914',
      bgColor: '#FBF8F1',
    };
    setStudioConfig((prev) => ({
      ...prev,
      customBoxes: [...(prev.customBoxes || []), newBox],
    }));
  };

  const updateCustomBox = (boxId, patch) => {
    setStudioConfig((prev) => ({
      ...prev,
      customBoxes: (prev.customBoxes || []).map((b) =>
        b.id === boxId ? { ...b, ...patch } : b
      ),
    }));
  };

  const removeCustomBox = (boxId) => {
    setStudioConfig((prev) => ({
      ...prev,
      customBoxes: (prev.customBoxes || []).filter((b) => b.id !== boxId),
    }));
  };

  const renderCustomBoxesForPage = (pageNum) => {
    const boxes = (studioConfig.customBoxes || []).filter(
      (b) => Number(b.pageNum) === pageNum
    );
    if (boxes.length === 0) return null;
    return (
      <div className="space-y-1.5 shrink-0">
        {boxes.map((box) => (
          <div
            key={box.id}
            style={{
              border: `1.5px solid ${isBW ? '#000000' : box.borderColor || activeBorder}`,
              backgroundColor: isBW ? '#FFFFFF' : box.bgColor || activeTint,
              color: isBW ? '#000000' : box.textColor || activeText,
              fontSize: `${box.fontSizePt || 10}pt`,
            }}
            className="relative px-3 py-2"
          >
            {editMode && isAdmin && (
              <button
                type="button"
                onClick={() => removeCustomBox(box.id)}
                className="print:hidden absolute top-1 right-1 w-5 h-5 rounded bg-rose-600 text-white text-[11px] font-bold flex items-center justify-center cursor-pointer"
                title="Xóa hộp ghi chú"
              >
                ×
              </button>
            )}
            <div
              className="font-bold uppercase text-[9.5pt] mb-0.5"
              style={{ color: isBW ? '#000000' : activeAccent }}
            >
              <EditableText
                value={box.title}
                editMode={editMode && isAdmin}
                onCommit={(val) => updateCustomBox(box.id, { title: val })}
              />
            </div>
            <div>
              <EditableText
                value={box.content}
                editMode={editMode && isAdmin}
                onCommit={(val) => updateCustomBox(box.id, { content: val })}
              />
            </div>
          </div>
        ))}
      </div>
    );
  };

  /* ═══ MUTATION HELPERS FOR DATA CRUD ═══ */
  const updateVenueField = (venueId, patch) => {
    setVenuesState((prev) =>
      prev.map((v) => (v.id === venueId ? { ...v, ...patch } : v))
    );
  };

  const recomputeVenueTotals = (v, nextItems, promoOverride) => {
    const nextListed = nextItems.reduce(
      (sum, it) =>
        sum + (Number(it.qty) || 0) * (Number(it.unitPrice) || 0),
      0
    );
    const promo =
      promoOverride !== undefined
        ? promoOverride
        : Number(v.fixedPackagePromoPrice) || 0;
    const pct =
      nextListed > promo && nextListed > 0
        ? Math.round(((nextListed - promo) / nextListed) * 100)
        : 0;
    return {
      ...v,
      fixedPackageItems: nextItems,
      fixedPackageListedTotal: nextListed,
      fixedPackagePromoPrice: promo,
      fixedPackageDiscountNote:
        pct > 0 ? `Ưu đãi áp dụng (giảm ${pct}%)` : 'Giá trị ưu đãi áp dụng',
    };
  };

  const updateVenueItem = (venueId, itemIdx, field, val) => {
    setVenuesState((prev) =>
      prev.map((v) => {
        if (v.id !== venueId) return v;
        const nextItems = (v.fixedPackageItems || []).map((it, idx) => {
          if (idx !== itemIdx) return it;
          const updated = { ...it, [field]: val };
          if (field === 'qty' || field === 'unitPrice') {
            updated.totalPrice =
              (Number(updated.qty) || 0) * (Number(updated.unitPrice) || 0);
          }
          return updated;
        });
        return recomputeVenueTotals(v, nextItems);
      })
    );
  };

  const addVenueItem = (venueId) => {
    setVenuesState((prev) =>
      prev.map((v) => {
        if (v.id !== venueId) return v;
        const nextItems = [
          ...(v.fixedPackageItems || []),
          {
            name: 'Hạng mục mới',
            unit: 'Bộ',
            qty: 1,
            unitPrice: 500000,
            totalPrice: 500000,
          },
        ];
        return recomputeVenueTotals(v, nextItems);
      })
    );
  };

  const removeVenueItem = (venueId, itemIdx) => {
    setVenuesState((prev) =>
      prev.map((v) => {
        if (v.id !== venueId) return v;
        const nextItems = (v.fixedPackageItems || []).filter(
          (_, idx) => idx !== itemIdx
        );
        return recomputeVenueTotals(v, nextItems);
      })
    );
  };

  const updateVenuePromoPrice = (venueId, newPromo) => {
    setVenuesState((prev) =>
      prev.map((v) =>
        v.id === venueId
          ? recomputeVenueTotals(v, v.fixedPackageItems || [], newPromo)
          : v
      )
    );
  };

  const updateAddOn = (id, patch) => {
    setAddOnsState((prev) =>
      prev.map((a) => (a.id === id ? { ...a, ...patch } : a))
    );
  };

  const addAddOnRow = (category) => {
    setAddOnsState((prev) => [
      ...prev,
      {
        id: `new-addon-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        name: 'Dịch vụ bổ sung mới',
        category,
        price: 1000000,
        unit: 'lần',
        priceLabel: '1.000.000 VNĐ / lần',
        description: '1.000.000 VNĐ / lần',
      },
    ]);
  };

  const removeAddOnRow = (id) => {
    if (!String(id).startsWith('new-')) {
      setDeletedAddOnIds((prev) => [...prev, id]);
    }
    setAddOnsState((prev) => prev.filter((a) => a.id !== id));
  };

  const updateSetMenuPrice = (id, newGuestPrice) => {
    setSetMenusState((prev) =>
      prev.map((m) =>
        m.id === id
          ? {
              ...m,
              pricePerGuest: newGuestPrice,
              estimatedPrice: newGuestPrice,
              pricePerTable: newGuestPrice * 10,
            }
          : m
      )
    );
  };

  const updateSetMenuDish = (id, dishIdx, newName) => {
    setSetMenusState((prev) =>
      prev.map((m) => {
        if (m.id !== id) return m;
        const nextDishes = (m.dishes || []).map((d, i) => {
          if (i !== dishIdx) return d;
          return typeof d === 'string' ? newName : { ...d, name: newName };
        });
        return { ...m, dishes: nextDishes };
      })
    );
  };

  const addSetMenuDish = (id) => {
    setSetMenusState((prev) =>
      prev.map((m) => {
        if (m.id !== id) return m;
        return {
          ...m,
          dishes: [...(m.dishes || []), { name: 'Món ăn mới', type: 'Món chính' }],
        };
      })
    );
  };

  const removeSetMenuDish = (id, dishIdx) => {
    setSetMenusState((prev) =>
      prev.map((m) => {
        if (m.id !== id) return m;
        return {
          ...m,
          dishes: (m.dishes || []).filter((_, i) => i !== dishIdx),
        };
      })
    );
  };

  const updateBeverage = (isCorkage, id, patch) => {
    const setter = isCorkage ? setCorkageState : setDrinksState;
    setter((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  };

  const addBeverageRow = (isCorkage, category = 'Nước lọc & Nước ngọt') => {
    const newRow = {
      id: `new-bev-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      name: isCorkage ? 'Loại đồ uống mới' : 'Đồ uống mới',
      category: isCorkage ? 'Phí mang vào' : category,
      price: isCorkage ? 10000 : 20000,
      unit: isCorkage ? 'người' : 'lon',
      priceLabel: isCorkage ? '10.000đ / người' : '20.000đ / lon',
    };
    if (isCorkage) {
      setCorkageState((prev) => [...prev, newRow]);
    } else {
      setDrinksState((prev) => [...prev, newRow]);
    }
  };

  const removeBeverageRow = (isCorkage, id) => {
    if (!String(id).startsWith('new-')) {
      setDeletedBeverageIds((prev) => [...prev, id]);
    }
    const setter = isCorkage ? setCorkageState : setDrinksState;
    setter((prev) => prev.filter((b) => b.id !== id));
  };

  const handleCheckOverflow = () => {
    const root = pagesContainerRef.current;
    if (!root) return;
    const pageEls = root.querySelectorAll('.print-a4-page');
    const overflows = [];
    pageEls.forEach((el, idx) => {
      // clientHeight ~ 296.5mm (~1120px at 96dpi)
      if (el.scrollHeight > el.clientHeight + 3) {
        overflows.push({
          pageNum: idx + 1,
          extraPx: Math.round(el.scrollHeight - el.clientHeight),
        });
      }
    });
    setOverflowPages(overflows);
    setCheckedOverflow(true);
  };

  const handleAutoFitOverflow = () => {
    setStudioConfig((prev) => ({
      ...prev,
      spacing: {
        ...prev.spacing,
        pagePadYmm: Math.max(7, (prev.spacing.pagePadYmm || 10) - 2),
        sectionGapPx: Math.max(6, (prev.spacing.sectionGapPx || 12) - 4),
        tableCellPadY: Math.max(2, (prev.spacing.tableCellPadY || 5) - 2),
        coverPhotoHeightMm: Math.max(78, (prev.spacing.coverPhotoHeightMm || 102) - 10),
        hallPhotoHeightMm: Math.max(36, (prev.spacing.hallPhotoHeightMm || 46) - 6),
      },
      typography: {
        ...prev.typography,
        bodyFontPt: Math.max(9.5, Number((prev.typography.bodyFontPt - 0.5).toFixed(1))),
        tableFontPt: Math.max(9, Number((prev.typography.tableFontPt - 0.5).toFixed(1))),
      },
    }));
    setTimeout(handleCheckOverflow, 150);
  };

  const handlePrint = async () => {
    if (typeof document !== 'undefined') {
      const imgs = Array.from(document.querySelectorAll('#printable-brochure img'));
      await Promise.all(
        imgs.map((img) => {
          if (img.complete && img.naturalWidth > 0) {
            return typeof img.decode === 'function' ? img.decode().catch(() => {}) : Promise.resolve();
          }
          return new Promise((res) => {
            img.addEventListener('load', res, { once: true });
            img.addEventListener('error', res, { once: true });
          });
        })
      );
    }
    window.print();
  };

  const handleDownloadStandaloneHtml = async () => {
    if (exportingHtml) return;
    setExportingHtml(true);
    setSyncMessage(null);
    try {
      if (typeof document !== 'undefined') {
        const active = document.activeElement;
        if (
          active &&
          typeof active.blur === 'function' &&
          active.getAttribute?.('contenteditable') === 'true'
        ) {
          active.blur();
          await new Promise((r) => setTimeout(r, 30));
        }
      }
      const brochureEl = document.getElementById('printable-brochure');
      if (!brochureEl) {
        throw new Error('Không tìm thấy nội dung ấn phẩm để xuất file HTML.');
      }
      const stats = await downloadStandaloneBrochureHtml(brochureEl, {
        filename: EXPORT_HTML_FILENAME,
      });
      setSyncMessage({
        type: 'success',
        text: `Đã tải ${stats.filename} (${stats.pageCount} trang A4, nhúng ${stats.embeddedFontFaces || 0} font WOFF2 & ${stats.embeddedCount}/${stats.totalImages} ảnh offline).`,
      });
      setTimeout(() => setSyncMessage(null), 5000);
    } catch (err) {
      setSyncMessage({
        type: 'error',
        text: err?.message || 'Lỗi tạo file HTML in ấn độc lập.',
      });
    } finally {
      setExportingHtml(false);
    }
  };

  const handleResetDefault = () => {
    setVenuesState(
      structuredClone(
        (initialVenues || []).filter(
          (v) => v.isWeddingVenue !== false && v.slug !== 'phong-vip'
        )
      )
    );
    setSetMenusState(structuredClone(initialSetMenus));
    setDrinksState(structuredClone(initialDrinks));
    setCorkageState(structuredClone(initialCorkageFees));
    setAddOnsState(structuredClone(initialAddOns));
    setDeletedAddOnIds([]);
    setDeletedBeverageIds([]);
    setCoverImageUrl(
      cfg.coverImageUrl ||
        initialVenues.find((v) => v.slug === 'tang-2')?.images?.[0] ||
        '/images/hd-venues/tang-2-hd-15.jpg'
    );
    setBrandNameState(cfg.brandName);
    setBrandSubtitleState(cfg.brandSubtitle);
    setProgramTitleState(cfg.programTitle || DEFAULT_SITE_CONFIG.programTitle);
    setCatalogueTitleState(cfg.catalogueTitle || DEFAULT_SITE_CONFIG.catalogueTitle);
    setWebsiteUrlState(cfg.websiteUrl);
    setOpenHoursState(cfg.openHours);
    setPromoPeriod(cfg.promoPeriod);
    setAddressState(cfg.address);
    setHotlineState(cfg.hotline);
    setVatNoteState(cfg.vatNote);
    setBookingStepsState(
      structuredClone(cfg.bookingSteps || DEFAULT_SITE_CONFIG.bookingSteps)
    );
    setAddonsNotes(structuredClone(cfg.addonsNotes || DEFAULT_SITE_CONFIG.addonsNotes));
    setMenuSubNoteState(cfg.menuSubNote ?? DEFAULT_SITE_CONFIG.menuSubNote);
    setDrinksSubNoteState(cfg.drinksSubNote ?? DEFAULT_SITE_CONFIG.drinksSubNote);
    setDrinksNoteState(cfg.drinksNote ?? DEFAULT_SITE_CONFIG.drinksNote);
    setReleaseDate(todayDate || getTodayVN());
    setCoverNotes(structuredClone(cfg.coverNotes || DEFAULT_SITE_CONFIG.coverNotes));
    setMenuStandardNotes(
      structuredClone(
        cfg.menuStandardNotes || DEFAULT_SITE_CONFIG.menuStandardNotes
      )
    );
    setStudioConfig(mergeStudioConfig(initialStudioConfig));
    setSelectedBlockId(null);
    setSyncMessage({
      type: 'info',
      text: 'Đã khôi phục dữ liệu & thiết kế gốc từ Database.',
    });
    setTimeout(() => setSyncMessage(null), 3500);
  };

  const latestDraftRef = useRef(null);
  latestDraftRef.current = {
    venues: venuesState,
    addOns: addOnsState,
    deletedAddOnIds,
    setMenus: setMenusState,
    drinks: drinksState,
    corkageFees: corkageState,
    deletedBeverageIds,
    siteConfig: {
      brandName: brandNameState,
      brandSubtitle: brandSubtitleState,
      programTitle: programTitleState,
      catalogueTitle: catalogueTitleState,
      websiteUrl: websiteUrlState,
      openHours: openHoursState,
      promoPeriod,
      address: addressState,
      hotline: hotlineState,
      hotlineDisplay: hotlineState,
      vatNote: vatNoteState,
      coverImageUrl,
      coverNotes,
      bookingSteps: bookingStepsState,
      addonsNotes,
      menuSubNote: menuSubNoteState,
      menuStandardNotes,
      drinksSubNote: drinksSubNoteState,
      drinksNote: drinksNoteState,
    },
    printStudioConfig: studioConfig,
  };

  const handleSaveSync = async () => {
    if (!isAdmin || savingSync) return;
    setSavingSync(true);
    setSyncMessage(null);
    try {
      // Ép blur phần tử contentEditable đang focus để commit nốt sự kiện onBlur trước khi gửi API
      if (typeof document !== 'undefined') {
        const active = document.activeElement;
        if (
          active &&
          typeof active.blur === 'function' &&
          active.getAttribute?.('contenteditable') === 'true'
        ) {
          active.blur();
          await new Promise((r) => setTimeout(r, 40));
        }
      }

      const payload = latestDraftRef.current;
      // Tách biệt tuyệt đối: Lưu đồng bộ chỉ gửi văn bản & số liệu giá, TUYỆT ĐỐI KHÔNG gửi hay chạm vào cột images của sảnh
      const slimVenues = (payload.venues || []).map(
        ({ images, pricings, ...rest }) => rest
      );
      const res = await fetch('/api/admin/print-brochure', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, venues: slimVenues }),
      });

      const rawText = await res.text();
      let data = null;
      try {
        data = rawText ? JSON.parse(rawText) : null;
      } catch {
        throw new Error(
          `Lỗi máy chủ (HTTP ${res.status}): ${rawText.slice(0, 140) || 'Phản hồi không hợp lệ'}`
        );
      }

      if (!res.ok || !data?.success) {
        throw new Error(data?.error || `Lỗi lưu dữ liệu vào Database (HTTP ${res.status})`);
      }

      if (data.data) {
        const d = data.data;
        if (Array.isArray(d.venues)) {
          setVenuesState(
            structuredClone(
              d.venues.filter((v) => v.isWeddingVenue !== false && v.slug !== 'phong-vip')
            )
          );
        }
        if (Array.isArray(d.setMenus)) setSetMenusState(structuredClone(d.setMenus));
        if (Array.isArray(d.drinks)) setDrinksState(structuredClone(d.drinks));
        if (Array.isArray(d.corkageFees)) setCorkageState(structuredClone(d.corkageFees));
        if (Array.isArray(d.addOns)) setAddOnsState(structuredClone(d.addOns));
        if (d.siteConfig) {
          setBrandNameState(d.siteConfig.brandName || cfg.brandName);
          setBrandSubtitleState(d.siteConfig.brandSubtitle || cfg.brandSubtitle);
          if (d.siteConfig.programTitle) setProgramTitleState(d.siteConfig.programTitle);
          if (d.siteConfig.catalogueTitle) setCatalogueTitleState(d.siteConfig.catalogueTitle);
          setWebsiteUrlState(d.siteConfig.websiteUrl || cfg.websiteUrl);
          setOpenHoursState(d.siteConfig.openHours || cfg.openHours);
          setPromoPeriod(d.siteConfig.promoPeriod || cfg.promoPeriod);
          setAddressState(d.siteConfig.address || cfg.address);
          setHotlineState(d.siteConfig.hotline || cfg.hotline);
          setVatNoteState(d.siteConfig.vatNote || cfg.vatNote);
          if (d.siteConfig.coverImageUrl) setCoverImageUrl(d.siteConfig.coverImageUrl);
          if (Array.isArray(d.siteConfig.coverNotes)) {
            setCoverNotes(structuredClone(d.siteConfig.coverNotes));
          }
          if (Array.isArray(d.siteConfig.bookingSteps)) {
            setBookingStepsState(structuredClone(d.siteConfig.bookingSteps));
          }
          if (Array.isArray(d.siteConfig.addonsNotes)) {
            setAddonsNotes(structuredClone(d.siteConfig.addonsNotes));
          }
          if (d.siteConfig.menuSubNote !== undefined) {
            setMenuSubNoteState(d.siteConfig.menuSubNote);
          }
          if (Array.isArray(d.siteConfig.menuStandardNotes)) {
            setMenuStandardNotes(structuredClone(d.siteConfig.menuStandardNotes));
          }
          if (d.siteConfig.drinksSubNote !== undefined) {
            setDrinksSubNoteState(d.siteConfig.drinksSubNote);
          }
          if (d.siteConfig.drinksNote !== undefined) {
            setDrinksNoteState(d.siteConfig.drinksNote);
          }
        }
        if (d.printStudioConfig) {
          setStudioConfig(mergeStudioConfig(d.printStudioConfig));
        }
      }

      setDeletedAddOnIds([]);
      setDeletedBeverageIds([]);
      const timeStr = new Intl.DateTimeFormat('vi-VN', {
        timeZone: 'Asia/Ho_Chi_Minh',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }).format(new Date());
      setSyncMessage({
        type: 'success',
        text: `Đã lưu vĩnh viễn vào Database lúc ${timeStr} (${data.synced?.venues || 0} sảnh, ${data.synced?.setMenus || 0} set menu, ${data.synced?.addOns || 0} dịch vụ, ${data.synced?.beverages || 0} đồ uống). Tải lại F5 sẽ giữ nguyên 100%.`,
      });
      router.refresh();
    } catch (err) {
      setSyncMessage({ type: 'error', text: err.message });
    } finally {
      setSavingSync(false);
    }
  };

  const handleCopyBrochureLink = async () => {
    const url = `${
      typeof window !== 'undefined'
        ? window.location.origin
        : 'https://goldenpalacenamdinh.com'
    }/catalogue-tiec-cuoi`;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        throw new Error('Clipboard API unavailable');
      }
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = url;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.top = '-9999px';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
      } finally {
        document.body.removeChild(textarea);
      }
    }
    setCopiedBrochureLink(true);
    setTimeout(() => setCopiedBrochureLink(false), 3000);
  };

  const openPhotoEditor = ({ type, venueId, slotIdx, imageKey, currentUrl, gallery }) => {
    const existingCrop = studioConfig.imageCrops?.[imageKey] || {
      posX: 50,
      posY: 50,
      zoom: 1,
    };
    setPhotoModal({
      type,
      venueId,
      slotIdx,
      imageKey,
      currentUrl,
      gallery: gallery || [],
      posX: existingCrop.posX ?? 50,
      posY: existingCrop.posY ?? 50,
      zoom: existingCrop.zoom ?? 1,
    });
  };

  const applyPhotoChoice = async (url, cropOverride) => {
    if (!photoModal) return;
    const finalUrl = url || photoModal.currentUrl;
    if (!finalUrl) return;

    if (photoModal.type === 'cover') {
      setCoverImageUrl(finalUrl);
    } else if (photoModal.type === 'venue') {
      const targetVenue = venuesState.find((v) => v.id === photoModal.venueId);
      const nextImgs = [...(targetVenue?.images || [])];
      nextImgs[photoModal.slotIdx] = finalUrl;

      setVenuesState((prev) =>
        prev.map((v) => (v.id === photoModal.venueId ? { ...v, images: nextImgs } : v))
      );

      // Lưu trực tiếp mảng ảnh vào API riêng của sảnh, tách biệt hoàn toàn với nút Lưu đồng bộ văn bản
      if (isAdmin && photoModal.venueId) {
        try {
          await fetch(`/api/admin/venues/${photoModal.venueId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ images: JSON.stringify(nextImgs) }),
          });
        } catch (err) {
          console.error('Lỗi cập nhật ảnh sảnh:', err);
        }
      }
    }

    const posX = cropOverride?.posX ?? photoModal.posX ?? 50;
    const posY = cropOverride?.posY ?? photoModal.posY ?? 50;
    const zoom = cropOverride?.zoom ?? photoModal.zoom ?? 1;

    setStudioConfig((prev) => ({
      ...prev,
      imageCrops: {
        ...(prev.imageCrops || {}),
        [photoModal.imageKey]: { posX, posY, zoom },
      },
    }));

    setPhotoModal(null);
    setCustomPhotoInput('');
  };

  /* ═══ SET MENU CARD RENDERER (PAGES 06–10) ═══ */
  const renderSetMenuCard = (menu, isLarge = false) => {
    const dishes = Array.isArray(menu.dishes) ? menu.dishes : [];
    const guestPrice = Number(menu.estimatedPrice ?? menu.pricePerGuest) || 0;
    const baseMenuPt = Math.max(12, Number(studioConfig.typography.menuFontPt) || 12);
    const menuFontSize = isLarge ? Math.max(12.5, baseMenuPt + 0.5) : baseMenuPt;

    return (
      <div
        key={menu.id}
        className="bg-white h-full flex flex-col overflow-hidden"
        style={{ border: `2px solid ${activeBorder}` }}
      >
        <div
          className="px-3 py-1.5 text-center shrink-0"
          style={{
            backgroundColor: activeTint,
            borderBottom: `2px solid ${activeBorder}`,
          }}
        >
          <div
            className="text-[13.5pt] font-bold uppercase tracking-wide leading-tight"
            style={{ color: activeAccent }}
          >
            <EditableText
              fieldKey={`menu-${menu.id}-name`}
              value={menu.name}
              editMode={editMode && isAdmin}
              onCommit={(val) =>
                setSetMenusState((prev) =>
                  prev.map((m) => (m.id === menu.id ? { ...m, name: val } : m))
                )
              }
            />
          </div>
          <div className="flex flex-wrap items-baseline justify-center gap-1.5 mt-0.5 overflow-visible">
            <span className="text-[11.8pt] font-bold text-[#111111] whitespace-nowrap">
              <EditableText
                fieldKey={`menu-${menu.id}-price`}
                value={fmt(guestPrice)}
                editMode={editMode && isAdmin}
                isNumeric
                onCommit={(num) => updateSetMenuPrice(menu.id, num)}
              />
              <span>₫ / khách</span>
            </span>
          </div>
        </div>

        <div className="px-3 py-1.5 flex-1 flex flex-col justify-between min-h-0">
          {dishes.map((d, dIdx) => {
            const num = String(dIdx + 1).padStart(2, '0');
            const dishName = typeof d === 'string' ? d : d.name;
            return (
              <div
                key={dIdx}
                style={{ fontSize: `${menuFontSize}pt`, lineHeight: 1.22 }}
                className="flex items-center gap-1.5 border-b border-gray-200/75 last:border-b-0 py-[1px]"
              >
                <span className="font-bold text-[#111111] tabular-nums shrink-0 w-7">
                  {num}.
                </span>
                <EditableText
                  fieldKey={`menu-${menu.id}-dish-${dIdx}`}
                  value={dishName}
                  editMode={editMode && isAdmin}
                  onCommit={(val) => updateSetMenuDish(menu.id, dIdx, val)}
                  className="font-medium text-[#111111] flex-1"
                />
                {editMode && isAdmin && (
                  <button
                    type="button"
                    onClick={() => removeSetMenuDish(menu.id, dIdx)}
                    className="print:hidden text-rose-600 hover:text-rose-800 font-bold text-xs px-1 cursor-pointer shrink-0"
                    title="Xóa món"
                  >
                    ×
                  </button>
                )}
              </div>
            );
          })}

          {editMode && isAdmin && (
            <div className="print:hidden pt-1">
              <button
                type="button"
                onClick={() => addSetMenuDish(menu.id)}
                className="text-[10px] font-bold text-emerald-700 hover:underline cursor-pointer"
              >
                + Thêm món vào Set
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  const selectedBlockStyle = selectedBlockId
    ? studioConfig.blockStyles?.[selectedBlockId] || {}
    : {};

  return (
    <div className="flex flex-col lg:flex-row h-full min-h-0 print:block print:h-auto font-montserrat">
      {/* Hard-Locked 11-Page A4 Portrait Print CSS */}
      <style jsx global>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 0;
          }
          html,
          body {
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
          }
          #printable-brochure {
            zoom: 1 !important;
            transform: none !important;
            margin: 0 !important;
            padding: 0 !important;
            height: auto !important;
          }
          #printable-brochure,
          #printable-brochure * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          #printable-brochure .print-a4-page {
            width: 210mm !important;
            height: 296mm !important;
            max-height: 296mm !important;
            box-sizing: border-box !important;
            margin: 0 !important;
            overflow: hidden !important;
            display: flex !important;
            flex-direction: column !important;
            justify-content: space-between !important;
            page-break-after: always !important;
            break-after: page !important;
            box-shadow: none !important;
            border: none !important;
          }
          #printable-brochure .print-a4-page:last-of-type,
          #printable-brochure #print-page-11 {
            page-break-after: auto !important;
            break-after: auto !important;
            margin-bottom: 0 !important;
          }
        }
      `}</style>

      {/* ═══ VÙNG GIỮA: 100% CHIỀU DỌC CHO MẶT GIẤY A4 (KHÔNG THANH CHE) ═══ */}
      <div
        ref={pagesContainerRef}
        onClick={() => setSelectedBlockId(null)}
        className="flex-1 min-w-0 h-full overflow-auto bg-stone-950 py-5 px-3 sm:px-6 print:overflow-visible print:p-0 print:bg-white print:block"
      >
        <div
          id="printable-brochure"
          style={{ zoom: zoomPercent / 100 }}
          className="text-[#111111] print:!zoom-100"
        >
          {/* ════════════ TRANG 01: BÌA CHƯƠNG TRÌNH QUÀ TẶNG TIỆC CƯỚI 2027 ════════════ */}
          <section
            id="print-page-01"
            style={pagePadStyle}
            className="print-a4-page w-[210mm] h-[296mm] box-border overflow-hidden flex flex-col justify-between bg-white shadow-2xl mx-auto mb-6"
          >
            <div
              className="flex-1 flex flex-col justify-between min-h-0 pb-3"
              style={{ gap: `${Math.max(14, Number(studioConfig.spacing.sectionGapPx) || 12)}px` }}
            >
              {(studioConfig.pageBlockOrder?.cover || [
                'header',
                'title',
                'hero',
                'notes',
                'contact',
              ]).map((blockName, bIdx, arr) => {
                const blockId = `cover:${blockName}`;
                const bWrap = blockWrapperProps(blockId, 'cover', blockName, bIdx, arr.length);
                const bStyle = getBlockStyle(blockId);

                if (blockName === 'header') {
                  return (
                    <div
                      key={blockName}
                      onClick={bWrap.onClick}
                      style={{ borderBottom: `2px solid ${activeBorder}`, ...bStyle }}
                      className={`pb-3 flex items-center justify-between gap-4 ${bWrap.className}`}
                    >
                      {bWrap.badge}
                      <div className="flex items-center gap-3">
                        <img
                          src="/logo-icon.png"
                          alt="Golden Palace Nam Định"
                          width={56}
                          height={56}
                          loading="eager"
                          decoding="sync"
                          className={`w-14 h-14 object-contain shrink-0 ${imgTone}`}
                        />
                        <div>
                          <h1
                            className="text-2xl font-playfair font-bold uppercase tracking-wide"
                            style={{ color: activeAccent }}
                          >
                            <EditableText
                              value={brandNameState}
                              editMode={editMode && isAdmin}
                              onCommit={setBrandNameState}
                            />
                          </h1>
                          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gray-800">
                            <EditableText
                              value={brandSubtitleState}
                              editMode={editMode && isAdmin}
                              onCommit={setBrandSubtitleState}
                            />
                          </p>
                        </div>
                      </div>
                      <div className="text-right text-xs font-bold leading-snug text-[#111111]">
                        <div className="text-sm">
                          <EditableText
                            value={getText('coverHotlinePrefix')}
                            editMode={editMode && isAdmin}
                            onCommit={(val) => setText('coverHotlinePrefix', val)}
                          />{' '}
                          <EditableText
                            value={hotlineState}
                            editMode={editMode && isAdmin}
                            onCommit={setHotlineState}
                          />
                        </div>
                        <div className="text-gray-700">
                          <EditableText
                            value={websiteUrlState}
                            editMode={editMode && isAdmin}
                            onCommit={setWebsiteUrlState}
                          />
                        </div>
                      </div>
                    </div>
                  );
                }

                if (blockName === 'title') {
                  return (
                    <div
                      key={blockName}
                      onClick={bWrap.onClick}
                      style={bStyle}
                      className={`space-y-2 pt-1 ${bWrap.className}`}
                    >
                      {bWrap.badge}
                      <span
                        className="inline-block px-3.5 py-1 text-[10.5px] font-bold uppercase tracking-widest"
                        style={{
                          border: `1px solid ${activeBorder}`,
                          backgroundColor: activeTint,
                          color: activeAccent,
                        }}
                      >
                        <EditableText
                          value={getText('coverBadge')}
                          editMode={editMode && isAdmin}
                          onCommit={(val) => setText('coverBadge', val)}
                        />
                      </span>
                      <h2 className="text-[28pt] font-playfair font-bold uppercase leading-[1.15]">
                        <EditableText
                          value={programTitleState}
                          editMode={editMode && isAdmin}
                          onCommit={(val) => {
                            setProgramTitleState(val);
                            setText('coverTitle', val);
                            const yrMatch = String(val || '').match(/\b(20\d{2})\b/);
                            if (yrMatch) {
                              setCatalogueTitleState(`Catalogue Tiệc Cưới ${yrMatch[1]}`);
                            }
                          }}
                        />
                      </h2>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5pt] font-bold pt-0.5">
                        <p>
                          <EditableText
                            value={getText('coverPeriodLabel')}
                            editMode={editMode && isAdmin}
                            onCommit={(val) => setText('coverPeriodLabel', val)}
                          />{' '}
                          <EditableText
                            value={promoPeriod}
                            editMode={editMode && isAdmin}
                            onCommit={setPromoPeriod}
                            className="underline"
                          />
                        </p>
                        <p className="text-[10.5pt] text-gray-800 whitespace-nowrap">
                          <span>{getText('releaseDateLabel')}</span>{' '}
                          <span className="dynamic-release-date font-bold">{releaseDate}</span>
                        </p>
                      </div>
                    </div>
                  );
                }

                if (blockName === 'hero') {
                  const heroHeightMm = Math.min(Number(studioConfig.spacing.coverPhotoHeightMm) || 53, 60);
                  return (
                    <div
                      key={blockName}
                      onClick={() => {
                        if (editMode && isAdmin) {
                          openPhotoEditor({
                            type: 'cover',
                            imageKey: 'cover-hero',
                            currentUrl: coverImageUrl,
                            gallery: weddingHalls
                              .flatMap((h) => h.images || [])
                              .slice(0, 18),
                          });
                        }
                      }}
                      style={{
                        height: `${heroHeightMm}mm`,
                        border: `2px solid ${activeBorder}`,
                      }}
                      className={`relative w-full overflow-hidden bg-stone-100 shrink-0 ${
                        editMode && isAdmin ? 'cursor-pointer group' : ''
                      }`}
                    >
                      <img
                        src={coverImageUrl}
                        alt="Không gian sảnh Tiệc Cưới Golden Palace Nam Định"
                        loading="eager"
                        decoding="sync"
                        style={{
                          ...getCropStyle('cover-hero'),
                          ...(isBW
                            ? { filter: 'grayscale(100%) brightness(1.12) contrast(1.05)' }
                            : {}),
                        }}
                        className="w-full h-full object-cover"
                      />
                      {editMode && isAdmin && (
                        <span className="print:hidden absolute bottom-2 right-2 px-3 py-1.5 rounded-lg bg-black/80 text-amber-300 text-xs font-bold">
                          Bấm để đổi ảnh / cắt khung
                        </span>
                      )}
                    </div>
                  );
                }

                if (blockName === 'notes') {
                  return (
                    <div
                      key={blockName}
                      onClick={bWrap.onClick}
                      style={{
                        border: `2px solid ${activeBorder}`,
                        backgroundColor: activeTint,
                        fontSize: '11.5pt',
                        ...bStyle,
                      }}
                      className={`px-5 py-4 space-y-2.5 ${bWrap.className}`}
                    >
                      {bWrap.badge}
                      <h3
                        className="font-bold uppercase text-[11pt] tracking-wider pb-1.5 flex items-center justify-between gap-2"
                        style={{
                          borderBottom: `1px solid ${activeBorder}`,
                          color: activeAccent,
                        }}
                      >
                        <EditableText
                          value={getText('coverNotesTitle')}
                          editMode={editMode && isAdmin}
                          onCommit={(val) => setText('coverNotesTitle', val)}
                        />
                        {editMode && isAdmin && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setCoverNotes((prev) => [...prev, 'Dòng lưu ý mới...']);
                            }}
                            className="print:hidden px-2 py-0.5 bg-emerald-600 text-white rounded text-[10px] font-bold cursor-pointer normal-case"
                          >
                            + Thêm dòng
                          </button>
                        )}
                      </h3>
                      <ul className="list-disc pl-5 space-y-2 leading-[1.52]">
                        {coverNotes.map((note, idx) => (
                          <li key={idx}>
                            <div className="flex items-start justify-between gap-2">
                              {editMode && isAdmin ? (
                                <EditableText
                                  value={note}
                                  editMode
                                  onCommit={(val) => {
                                    const cleanVal = String(val || '').trim();
                                    setCoverNotes((prev) =>
                                      prev.map((n, i) => (i === idx ? cleanVal : n))
                                    );
                                    if (/vat|thuế/i.test(note) || /\bvat\b/i.test(cleanVal)) {
                                      setVatNoteState(cleanVal);
                                      setMenuStandardNotes((prev) =>
                                        prev.map((n) =>
                                          /thuế giá trị gia tăng|\bvat\b/i.test(String(n || ''))
                                            ? `Thuế giá trị gia tăng (VAT): ${cleanVal}`
                                            : n
                                        )
                                      );
                                    }
                                  }}
                                  className="flex-1"
                                />
                              ) : (
                                <span className="flex-1">{preventLastWordOrphan(note)}</span>
                              )}
                              {editMode && isAdmin && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setCoverNotes((prev) => prev.filter((_, i) => i !== idx));
                                  }}
                                  className="print:hidden text-rose-600 font-bold text-xs px-1 cursor-pointer shrink-0"
                                >
                                  ×
                                </button>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                }

                return (
                  <div
                    key={blockName}
                    onClick={bWrap.onClick}
                    style={{ border: `2px solid ${activeBorder}`, ...bStyle }}
                    className={`bg-white px-5 py-4 flex items-center justify-between gap-4 ${bWrap.className}`}
                  >
                    {bWrap.badge}
                    <div className="flex-1 min-w-0 space-y-1.5 text-[11.2pt] leading-[1.42]">
                      <div
                        className="font-bold uppercase text-[11pt] tracking-wider"
                        style={{ color: activeAccent }}
                      >
                        <EditableText
                          value={getText('coverContactTitle')}
                          editMode={editMode && isAdmin}
                          onCommit={(val) => setText('coverContactTitle', val)}
                        />
                      </div>
                      <div>
                        •{' '}
                        <EditableText
                          value={getText('coverOpenHoursLabel')}
                          editMode={editMode && isAdmin}
                          onCommit={(val) => setText('coverOpenHoursLabel', val)}
                        />{' '}
                        <EditableText
                          value={openHoursState}
                          editMode={editMode && isAdmin}
                          onCommit={setOpenHoursState}
                        />{' '}
                        <EditableText
                          value={getText('coverOpenHoursSuffix')}
                          editMode={editMode && isAdmin}
                          onCommit={(val) => setText('coverOpenHoursSuffix', val)}
                        />
                      </div>
                      <div>
                        •{' '}
                        <EditableText
                          value={getText('coverHotlineLabel')}
                          editMode={editMode && isAdmin}
                          onCommit={(val) => setText('coverHotlineLabel', val)}
                        />{' '}
                        <strong className="text-[12.5pt] font-extrabold whitespace-nowrap">
                          <EditableText
                            value={hotlineState}
                            editMode={editMode && isAdmin}
                            onCommit={setHotlineState}
                          />
                        </strong>
                      </div>
                      <div>
                        •{' '}
                        {editMode && isAdmin ? (
                          <EditableText
                            value={addressState}
                            editMode
                            onCommit={setAddressState}
                          />
                        ) : (
                          <span>{preventLastWordOrphan(addressState)}</span>
                        )}
                      </div>
                    </div>

                    <div
                      className="flex items-center gap-3.5 shrink-0 pl-4"
                      style={{ borderLeft: `2px solid ${activeBorder}` }}
                    >
                      <div className="w-[56mm] shrink-0 text-[9.5px] font-bold uppercase leading-[1.38] text-right text-[#111111]">
                        {editMode && isAdmin ? (
                          <EditableText
                            value={getText('coverQrCaption').replace('{WEBSITE}', websiteUrlState)}
                            editMode
                            onCommit={(val) => setText('coverQrCaption', val)}
                          />
                        ) : (
                          renderQrCaption(
                            getText('coverQrCaption').replace('{WEBSITE}', websiteUrlState),
                            websiteUrlState
                          )
                        )}
                      </div>
                      <div
                        className="w-[96px] h-[96px] bg-white flex items-center justify-center shrink-0"
                        style={{ border: `1.5px solid ${activeBorder}` }}
                      >
                        <QRCodeSVG
                          value="https://goldenpalacenamdinh.com"
                          size={96}
                          level="M"
                          fgColor="#000000"
                          bgColor="#FFFFFF"
                          includeMargin
                        />
                      </div>
                    </div>
                  </div>
                );
              })}

              {renderCustomBoxesForPage(1)}
            </div>

            <MasterFooter
              pageNum={1}
              releaseDate={releaseDate}
              onChangeReleaseDate={setReleaseDate}
              isBW={isBW}
              siteConfig={liveSiteConfig}
              onUpdateSiteField={handleUpdateSiteField}
              studioColors={{ accentColor: activeAccent }}
              editMode={editMode && isAdmin}
              getText={getText}
              setText={setText}
            />
          </section>

          {/* ════════════ TRANG 02, 03, 04: HỘI TRƯỜNG TẦNG 2, TẦNG 3, TẦNG 4 ════════════ */}
          {weddingHalls.map((v, idx) => {
            const pageNum = idx + 2;
            const hallPhotos = (v.images || []).slice(0, 3);
            const items = Array.isArray(v.fixedPackageItems)
              ? v.fixedPackageItems
              : [];

            // Luôn tính tổng thực tế từ các dòng đang có (tránh tuyệt đối sai số phép cộng)
            const computedListedTotal = items.reduce(
              (sum, it) => sum + (Number(it.qty) || 0) * (Number(it.unitPrice) || 0),
              0
            );
            const promoPrice = Number(v.fixedPackagePromoPrice) || 0;
            const discountPct =
              computedListedTotal > promoPrice && computedListedTotal > 0
                ? Math.round(
                    ((computedListedTotal - promoPrice) / computedListedTotal) * 100
                  )
                : 0;
            const discountSub =
              v.fixedPackageDiscountNote ||
              (discountPct > 0
                ? `Ưu đãi áp dụng (giảm ${discountPct}%)`
                : 'Giá trị ưu đãi áp dụng');

            return (
              <section
                key={v.id}
                id={`print-page-${String(pageNum).padStart(2, '0')}`}
                style={pagePadStyle}
                className="print-a4-page w-[210mm] h-[296mm] box-border overflow-hidden flex flex-col justify-between bg-white shadow-2xl mx-auto mb-6"
              >
                <div
                  className="flex flex-col"
                  style={{ gap: `${Math.max(8, studioConfig.spacing.sectionGapPx - 2)}px` }}
                >
                  {(studioConfig.pageBlockOrder?.hall || [
                    'header',
                    'photos',
                    'table',
                    'summary',
                  ]).map((blockName, bIdx, arr) => {
                    const blockId = `hall-${v.slug}:${blockName}`;
                    const bWrap = blockWrapperProps(
                      blockId,
                      'hall',
                      blockName,
                      bIdx,
                      arr.length
                    );
                    const bStyle = getBlockStyle(blockId);

                    if (blockName === 'header') {
                      return (
                        <div
                          key={blockName}
                          onClick={bWrap.onClick}
                          style={{ borderBottom: `2px solid ${activeBorder}`, ...bStyle }}
                          className={`pb-2 flex items-end justify-between gap-4 ${bWrap.className}`}
                        >
                          {bWrap.badge}
                          <div>
                            <span
                              className="text-[10px] font-bold uppercase tracking-widest"
                              style={{ color: activeAccent }}
                            >
                              <EditableText
                                value={getText('hallEyebrow')}
                                editMode={editMode && isAdmin}
                                onCommit={(val) => setText('hallEyebrow', val)}
                              />{' '}
                              •{' '}
                              <EditableText
                                value={v.floorTag || ''}
                                editMode={editMode && isAdmin}
                                onCommit={(val) => updateVenueField(v.id, { floorTag: val })}
                              />
                            </span>
                            <h2 className="text-2xl font-playfair font-bold uppercase leading-tight">
                              <EditableText
                                value={v.name}
                                editMode={editMode && isAdmin}
                                onCommit={(val) => updateVenueField(v.id, { name: val })}
                              />
                            </h2>
                          </div>
                          <div
                            className="px-3 py-1 bg-white font-bold text-xs uppercase whitespace-nowrap"
                            style={{
                              border: `2px solid ${activeBorder}`,
                              color: activeAccent,
                            }}
                          >
                            <EditableText
                              value={getText('hallCapacityLabel')}
                              editMode={editMode && isAdmin}
                              onCommit={(val) => setText('hallCapacityLabel', val)}
                            />{' '}
                            <EditableText
                              value={String(v.minGuests)}
                              editMode={editMode && isAdmin}
                              isNumeric
                              onCommit={(num) => updateVenueField(v.id, { minGuests: num })}
                            />{' '}
                            –{' '}
                            <EditableText
                              value={String(v.maxGuests)}
                              editMode={editMode && isAdmin}
                              isNumeric
                              onCommit={(num) => updateVenueField(v.id, { maxGuests: num })}
                            />{' '}
                            <EditableText
                              value={getText('hallGuestSuffix')}
                              editMode={editMode && isAdmin}
                              onCommit={(val) => setText('hallGuestSuffix', val)}
                            />
                          </div>
                        </div>
                      );
                    }

                    if (blockName === 'photos') {
                      return (
                        <div key={blockName} className="grid grid-cols-3 gap-2.5">
                          {hallPhotos.map((imgUrl, pIdx) => {
                            const imageKey = `venue-${v.slug}-${pIdx}`;
                            return (
                              <div
                                key={pIdx}
                                onClick={() => {
                                  if (editMode && isAdmin) {
                                    openPhotoEditor({
                                      type: 'venue',
                                      venueId: v.id,
                                      slotIdx: pIdx,
                                      imageKey,
                                      currentUrl: imgUrl,
                                      gallery: v.images || [],
                                    });
                                  }
                                }}
                                style={{
                                  height: `${studioConfig.spacing.hallPhotoHeightMm}mm`,
                                  border: `1.5px solid ${activeBorder}`,
                                }}
                                className={`relative overflow-hidden bg-stone-100 ${
                                  editMode && isAdmin ? 'cursor-pointer group' : ''
                                }`}
                              >
                                <img
                                  src={imgUrl}
                                  alt={`${v.name} ảnh ${pIdx + 1}`}
                                  loading="eager"
                                  decoding="sync"
                                  style={getCropStyle(imageKey)}
                                  className={`w-full h-full object-cover ${imgTone}`}
                                />
                                {editMode && isAdmin && (
                                  <span className="print:hidden absolute bottom-1 right-1 px-2 py-0.5 rounded bg-black/80 text-amber-300 text-[10px] font-bold">
                                    Đổi / Cắt ảnh
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      );
                    }

                    if (blockName === 'table') {
                      return (
                        <div
                          key={blockName}
                          onClick={bWrap.onClick}
                          style={bStyle}
                          className={`space-y-1.5 ${bWrap.className}`}
                        >
                          {bWrap.badge}
                          <div
                            className="flex items-center justify-between px-3 py-1.5"
                            style={{
                              border: `1.5px solid ${activeBorder}`,
                              backgroundColor: activeTint,
                            }}
                          >
                            <span
                              className="font-bold uppercase text-xs"
                              style={{ color: activeAccent }}
                            >
                              <EditableText
                                value={normalizeVNText(v.fixedPackageName)}
                                editMode={editMode && isAdmin}
                                onCommit={(val) =>
                                  updateVenueField(v.id, { fixedPackageName: val })
                                }
                              />
                            </span>
                            <span className="text-[10px] font-semibold text-gray-700">
                              <EditableText
                                value={getText('hallUnitNote')}
                                editMode={editMode && isAdmin}
                                onCommit={(val) => setText('hallUnitNote', val)}
                              />
                            </span>
                          </div>

                          <table
                            className="w-full border-collapse text-left leading-tight"
                            style={{
                              border: `1.5px solid ${activeBorder}`,
                              fontSize: `${studioConfig.typography.tableFontPt}pt`,
                            }}
                          >
                            <thead>
                              <tr
                                style={{
                                  backgroundColor: activeTint,
                                  borderBottom: `2px solid ${activeBorder}`,
                                }}
                              >
                                <th className="border border-[#9A7B2C]/60 p-1.5 w-9 text-center">
                                  <EditableText
                                    value={getText('hallColStt')}
                                    editMode={editMode && isAdmin}
                                    onCommit={(val) => setText('hallColStt', val)}
                                  />
                                </th>
                                <th className="border border-[#9A7B2C]/60 p-1.5">
                                  <EditableText
                                    value={getText('hallColName')}
                                    editMode={editMode && isAdmin}
                                    onCommit={(val) => setText('hallColName', val)}
                                  />
                                </th>
                                <th className="border border-[#9A7B2C]/60 p-1.5 w-14 text-center">
                                  <EditableText
                                    value={getText('hallColUnit')}
                                    editMode={editMode && isAdmin}
                                    onCommit={(val) => setText('hallColUnit', val)}
                                  />
                                </th>
                                <th className="border border-[#9A7B2C]/60 p-1.5 w-12 text-center">
                                  <EditableText
                                    value={getText('hallColQty')}
                                    editMode={editMode && isAdmin}
                                    onCommit={(val) => setText('hallColQty', val)}
                                  />
                                </th>
                                <th className="border border-[#9A7B2C]/60 p-1.5 w-28 text-right">
                                  <EditableText
                                    value={getText('hallColUnitPrice')}
                                    editMode={editMode && isAdmin}
                                    onCommit={(val) => setText('hallColUnitPrice', val)}
                                  />
                                </th>
                                <th className="border border-[#9A7B2C]/60 p-1.5 w-32 text-right">
                                  <EditableText
                                    value={getText('hallColTotal')}
                                    editMode={editMode && isAdmin}
                                    onCommit={(val) => setText('hallColTotal', val)}
                                  />
                                </th>
                                {editMode && isAdmin && (
                                  <th className="print:hidden border border-[#9A7B2C]/60 p-1 w-8 text-center">
                                    Xóa
                                  </th>
                                )}
                              </tr>
                            </thead>
                            <tbody>
                              {items.map((it, itIdx) => {
                                const rowTotal =
                                  (Number(it.qty) || 0) * (Number(it.unitPrice) || 0);
                                return (
                                  <tr key={itIdx}>
                                    <td
                                      style={{
                                        paddingTop: `${studioConfig.spacing.tableCellPadY}px`,
                                        paddingBottom: `${studioConfig.spacing.tableCellPadY}px`,
                                      }}
                                      className="border border-[#9A7B2C]/50 px-1.5 text-center font-semibold"
                                    >
                                      {itIdx + 1}
                                    </td>
                                    <td
                                      style={{
                                        paddingTop: `${studioConfig.spacing.tableCellPadY}px`,
                                        paddingBottom: `${studioConfig.spacing.tableCellPadY}px`,
                                      }}
                                      className="border border-[#9A7B2C]/50 px-1.5 font-medium"
                                    >
                                      <EditableText
                                        value={normalizeVNText(it.name)}
                                        editMode={editMode && isAdmin}
                                        onCommit={(val) =>
                                          updateVenueItem(v.id, itIdx, 'name', val)
                                        }
                                      />
                                    </td>
                                    <td className="border border-[#9A7B2C]/50 px-1.5 text-center">
                                      <EditableText
                                        value={it.unit}
                                        editMode={editMode && isAdmin}
                                        onCommit={(val) =>
                                          updateVenueItem(v.id, itIdx, 'unit', val)
                                        }
                                      />
                                    </td>
                                    <td className="border border-[#9A7B2C]/50 px-1.5 text-center font-semibold">
                                      <EditableText
                                        value={String(it.qty)}
                                        editMode={editMode && isAdmin}
                                        isNumeric
                                        onCommit={(num) =>
                                          updateVenueItem(v.id, itIdx, 'qty', num)
                                        }
                                      />
                                    </td>
                                    <td className="border border-[#9A7B2C]/50 px-1.5 text-right tabular-nums">
                                      <EditableText
                                        value={fmt(it.unitPrice)}
                                        editMode={editMode && isAdmin}
                                        isNumeric
                                        onCommit={(num) =>
                                          updateVenueItem(v.id, itIdx, 'unitPrice', num)
                                        }
                                      />
                                    </td>
                                    <td className="border border-[#9A7B2C]/50 px-1.5 text-right font-bold tabular-nums">
                                      {fmt(rowTotal)}
                                    </td>
                                    {editMode && isAdmin && (
                                      <td className="print:hidden border border-[#9A7B2C]/50 px-1 text-center">
                                        <button
                                          type="button"
                                          onClick={() => removeVenueItem(v.id, itIdx)}
                                          className="text-rose-600 hover:text-rose-800 font-bold cursor-pointer"
                                          title="Xóa dòng"
                                        >
                                          ×
                                        </button>
                                      </td>
                                    )}
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>

                          {editMode && isAdmin && (
                            <div className="print:hidden">
                              <button
                                type="button"
                                onClick={() => addVenueItem(v.id)}
                                className="px-3 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded text-[11px] font-bold cursor-pointer"
                              >
                                + Thêm dòng hạng mục
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    }

                    return (
                      <div
                        key={blockName}
                        onClick={bWrap.onClick}
                        style={bStyle}
                        className={`grid grid-cols-2 gap-4 pt-1 ${bWrap.className}`}
                      >
                        {bWrap.badge}
                        <div
                          className="p-3 bg-white flex flex-col justify-between"
                          style={{ border: `2px solid ${activeBorder}` }}
                        >
                          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-700">
                            <EditableText
                              value={getText('hallListedTotalLabel')}
                              editMode={editMode && isAdmin}
                              onCommit={(val) => setText('hallListedTotalLabel', val)}
                            />
                          </span>
                          <div className="text-xl font-bold text-[#111111] mt-1 line-through tabular-nums">
                            {fmt(computedListedTotal)} VNĐ
                          </div>
                        </div>

                        <div
                          className="p-3 flex flex-col justify-between"
                          style={{
                            border: `2px solid ${activeBorder}`,
                            backgroundColor: activeTint,
                          }}
                        >
                          <span
                            className="text-[10px] font-bold uppercase tracking-wider"
                            style={{ color: activeAccent }}
                          >
                            <EditableText
                              value={getText('hallPromoLabel')}
                              editMode={editMode && isAdmin}
                              onCommit={(val) => setText('hallPromoLabel', val)}
                            />
                          </span>
                          <div className="flex items-baseline justify-between gap-2 mt-1">
                            <span
                              className="text-xl font-bold tabular-nums"
                              style={{ color: activeAccent }}
                            >
                              <EditableText
                                value={fmt(promoPrice)}
                                editMode={editMode && isAdmin}
                                isNumeric
                                onCommit={(num) => updateVenuePromoPrice(v.id, num)}
                              />{' '}
                              VNĐ
                            </span>
                            <span className="text-[10px] font-bold text-[#111111]">
                              <EditableText
                                value={discountSub}
                                editMode={editMode && isAdmin}
                                onCommit={(val) =>
                                  updateVenueField(v.id, { fixedPackageDiscountNote: val })
                                }
                              />
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {/* Chính sách Decor sảnh (đồng bộ trực tiếp từ DB Venue.decorPolicy) */}
                  <div
                    className="px-3 py-1.5 text-[10pt] leading-snug"
                    style={{
                      border: `1px solid ${activeBorder}`,
                      backgroundColor: activeTint,
                    }}
                  >
                    <strong style={{ color: activeAccent }}>Chính sách Decor:</strong>{' '}
                    <EditableText
                      value={
                        v.decorPolicy ||
                        'Sử dụng gói dịch vụ cố định của sảnh; trang trí phát sinh bên ngoài có phụ phí tùy mức độ.'
                      }
                      editMode={editMode && isAdmin}
                      onCommit={(val) => updateVenueField(v.id, { decorPolicy: val })}
                    />
                  </div>

                  {renderCustomBoxesForPage(pageNum)}
                </div>

                <MasterFooter
                  pageNum={pageNum}
                  releaseDate={releaseDate}
                  onChangeReleaseDate={setReleaseDate}
                  isBW={isBW}
                  siteConfig={liveSiteConfig}
                  onUpdateSiteField={handleUpdateSiteField}
                  studioColors={{ accentColor: activeAccent }}
                  editMode={editMode && isAdmin}
                  getText={getText}
                  setText={setText}
                />
              </section>
            );
          })}

          {/* ════════════ TRANG 05: DỊCH VỤ THEO YÊU CẦU + MÃ QR ════════════ */}
          <section
            id="print-page-05"
            style={pagePadStyle}
            className="print-a4-page w-[210mm] h-[296mm] box-border overflow-hidden flex flex-col justify-between bg-white shadow-2xl mx-auto mb-6"
          >
            <div
              className="flex flex-col"
              style={{ gap: `${studioConfig.spacing.sectionGapPx}px` }}
            >
              {(studioConfig.pageBlockOrder?.addons || [
                'header',
                'entertainment',
                'accessory',
                'policy',
              ]).map((blockName, bIdx, arr) => {
                const blockId = `addons:${blockName}`;
                const bWrap = blockWrapperProps(blockId, 'addons', blockName, bIdx, arr.length);
                const bStyle = getBlockStyle(blockId);

                if (blockName === 'header') {
                  return (
                    <div
                      key={blockName}
                      onClick={bWrap.onClick}
                      style={{ borderBottom: `2px solid ${activeBorder}`, ...bStyle }}
                      className={`pb-2 flex items-end justify-between ${bWrap.className}`}
                    >
                      {bWrap.badge}
                      <div>
                        <span
                          className="text-[10px] font-bold uppercase tracking-widest"
                          style={{ color: activeAccent }}
                        >
                          <EditableText
                            value={getText('addonsEyebrow')}
                            editMode={editMode && isAdmin}
                            onCommit={(val) => setText('addonsEyebrow', val)}
                          />
                        </span>
                        <h2 className="text-2xl font-playfair font-bold uppercase">
                          <EditableText
                            value={getText('addonsTitle')}
                            editMode={editMode && isAdmin}
                            onCommit={(val) => setText('addonsTitle', val)}
                          />
                        </h2>
                      </div>
                      <span className="text-[10.5px] font-bold text-gray-800">
                        <EditableText
                          value={getText('addonsVatTag')}
                          editMode={editMode && isAdmin}
                          onCommit={(val) => setText('addonsVatTag', val)}
                        />
                      </span>
                    </div>
                  );
                }

                if (blockName === 'entertainment' || blockName === 'accessory') {
                  const isEnt = blockName === 'entertainment';
                  const rows = isEnt ? entertainmentAddOns : accessoryAddOns;
                  const titleKey = isEnt ? 'addonsEntTitle' : 'addonsAccTitle';
                  const catName = isEnt ? 'Giải trí nâng cao' : 'Phụ kiện nâng cao';

                  return (
                    <div
                      key={blockName}
                      onClick={bWrap.onClick}
                      style={bStyle}
                      className={`space-y-1.5 ${bWrap.className}`}
                    >
                      {bWrap.badge}
                      <div
                        className="px-3 py-1.5 font-bold uppercase text-xs tracking-wider flex items-center justify-between"
                        style={{
                          border: `1.5px solid ${activeBorder}`,
                          backgroundColor: activeTint,
                          color: activeAccent,
                        }}
                      >
                        <EditableText
                          value={getText(titleKey)}
                          editMode={editMode && isAdmin}
                          onCommit={(val) => setText(titleKey, val)}
                        />
                        {editMode && isAdmin && (
                          <button
                            type="button"
                            onClick={() => addAddOnRow(catName)}
                            className="print:hidden px-2 py-0.5 bg-emerald-600 text-white rounded text-[10px] font-bold cursor-pointer"
                          >
                            + Thêm dòng
                          </button>
                        )}
                      </div>
                      <table
                        className="w-full border-collapse text-left"
                        style={{
                          border: `1.5px solid ${activeBorder}`,
                          fontSize: `${studioConfig.typography.tableFontPt}pt`,
                        }}
                      >
                        <thead>
                          <tr
                            style={{
                              backgroundColor: activeTint,
                              borderBottom: `2px solid ${activeBorder}`,
                            }}
                          >
                            <th className="border border-[#9A7B2C]/60 p-1.5 w-10 text-center">
                              <EditableText
                                value={getText('addonsColStt')}
                                editMode={editMode && isAdmin}
                                onCommit={(val) => setText('addonsColStt', val)}
                              />
                            </th>
                            <th className="border border-[#9A7B2C]/60 p-1.5">
                              <EditableText
                                value={getText('addonsColName')}
                                editMode={editMode && isAdmin}
                                onCommit={(val) => setText('addonsColName', val)}
                              />
                            </th>
                            <th className="border border-[#9A7B2C]/60 p-1.5 w-52 text-right">
                              <EditableText
                                value={getText('addonsColPrice')}
                                editMode={editMode && isAdmin}
                                onCommit={(val) => setText('addonsColPrice', val)}
                              />
                            </th>
                            {editMode && isAdmin && (
                              <th className="print:hidden border border-[#9A7B2C]/60 p-1 w-8 text-center">
                                Xóa
                              </th>
                            )}
                          </tr>
                        </thead>
                        <tbody>
                          {rows.map((a, idx) => (
                            <tr key={a.id}>
                              <td className="border border-[#9A7B2C]/50 px-2 py-1.5 text-center font-semibold">
                                {idx + 1}
                              </td>
                              <td className="border border-[#9A7B2C]/50 px-2 py-1.5 font-semibold">
                                <EditableText
                                  value={a.name}
                                  editMode={editMode && isAdmin}
                                  onCommit={(val) => updateAddOn(a.id, { name: val })}
                                />
                              </td>
                              <td className="border border-[#9A7B2C]/50 px-2 py-1.5 text-right font-bold whitespace-nowrap tabular-nums">
                                <EditableText
                                  value={normalizeVNText(a.priceLabel)}
                                  editMode={editMode && isAdmin}
                                  onCommit={(val) =>
                                    updateAddOn(a.id, { priceLabel: val })
                                  }
                                />
                              </td>
                              {editMode && isAdmin && (
                                <td className="print:hidden border border-[#9A7B2C]/50 px-1 text-center">
                                  <button
                                    type="button"
                                    onClick={() => removeAddOnRow(a.id)}
                                    className="text-rose-600 hover:text-rose-800 font-bold cursor-pointer"
                                    title="Xóa dịch vụ"
                                  >
                                    ×
                                  </button>
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  );
                }

                return (
                  <div
                    key={blockName}
                    onClick={bWrap.onClick}
                    style={{ border: `2px solid ${activeBorder}`, ...bStyle }}
                    className={`bg-white p-3 flex items-center justify-between gap-4 ${bWrap.className}`}
                  >
                    {bWrap.badge}
                    <div className="space-y-1 text-[10.5pt] leading-snug flex-1">
                      <div
                        className="font-bold uppercase text-xs flex items-center justify-between gap-2"
                        style={{ color: activeAccent }}
                      >
                        <EditableText
                          value={getText('addonsPolicyTitle')}
                          editMode={editMode && isAdmin}
                          onCommit={(val) => setText('addonsPolicyTitle', val)}
                        />
                        {editMode && isAdmin && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setAddonsNotes((prev) => [...prev, 'Chính sách mới...']);
                            }}
                            className="print:hidden px-2 py-0.5 bg-emerald-600 text-white rounded text-[10px] font-bold normal-case cursor-pointer"
                          >
                            + Thêm dòng
                          </button>
                        )}
                      </div>
                      {addonsNotes.map((note, idx) => (
                        <div key={idx} className="flex items-start justify-between gap-2">
                          <div className="flex-1">
                            •{' '}
                            <EditableText
                              value={note}
                              editMode={editMode && isAdmin}
                              onCommit={(val) => {
                                setAddonsNotes((prev) =>
                                  prev.map((n, i) => (i === idx ? val : n))
                                );
                                if (idx === 0) setText('addonsPolicy1', val);
                                if (idx === 1) setText('addonsPolicy2', val);
                              }}
                            />
                          </div>
                          {editMode && isAdmin && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setAddonsNotes((prev) => prev.filter((_, i) => i !== idx));
                              }}
                              className="print:hidden text-rose-600 font-bold text-xs px-1 cursor-pointer shrink-0"
                            >
                              ×
                            </button>
                          )}
                        </div>
                      ))}
                    </div>

                    <div
                      className="flex items-center gap-2.5 shrink-0 pl-3"
                      style={{ borderLeft: `2px solid ${activeBorder}` }}
                    >
                      <div className="text-right leading-tight">
                        <div className="font-bold text-[10.5px] uppercase text-[#111111]">
                          <EditableText
                            value={getText('addonsQrTitle')}
                            editMode={editMode && isAdmin}
                            onCommit={(val) => setText('addonsQrTitle', val)}
                          />
                        </div>
                        <div className="text-[9.5px] text-gray-700">
                          <EditableText
                            value={websiteUrlState}
                            editMode={editMode && isAdmin}
                            onCommit={setWebsiteUrlState}
                          />
                        </div>
                      </div>
                      <div
                        className="w-[96px] h-[96px] bg-white flex items-center justify-center shrink-0"
                        style={{ border: `1.5px solid ${activeBorder}` }}
                      >
                        <QRCodeSVG
                          value="https://goldenpalacenamdinh.com"
                          size={96}
                          level="M"
                          fgColor="#000000"
                          bgColor="#FFFFFF"
                          includeMargin
                        />
                      </div>
                    </div>
                  </div>
                );
              })}

              {renderCustomBoxesForPage(5)}
            </div>

            <MasterFooter
              pageNum={5}
              releaseDate={releaseDate}
              onChangeReleaseDate={setReleaseDate}
              isBW={isBW}
              siteConfig={liveSiteConfig}
              onUpdateSiteField={handleUpdateSiteField}
              studioColors={{ accentColor: activeAccent }}
              editMode={editMode && isAdmin}
              getText={getText}
              setText={setText}
            />
          </section>

          {/* ════════════ TRANG 06 – 09: THỰC ĐƠN SET 1–16 (LƯỚI 4 SET / TRANG) ════════════ */}
          {menuPages4x4.map((chunk, chunkIdx) => {
            const pageNum = chunkIdx + 6;
            return (
              <section
                key={chunkIdx}
                id={`print-page-${String(pageNum).padStart(2, '0')}`}
                style={pagePadStyle}
                className="print-a4-page w-[210mm] h-[296mm] box-border overflow-hidden flex flex-col justify-between bg-white shadow-2xl mx-auto mb-6"
              >
                <div className="flex-1 flex flex-col gap-2 min-h-0">
                  <div
                    style={{ borderBottom: `2px solid ${activeBorder}` }}
                    className="pb-1 flex items-end justify-between shrink-0"
                  >
                    <div>
                      <span
                        className="text-[10px] font-bold uppercase tracking-widest"
                        style={{ color: activeAccent }}
                      >
                        <EditableText
                          fieldKey="menuEyebrow"
                          value={getText('menuEyebrow')}
                          editMode={editMode && isAdmin}
                          onCommit={(val) => setText('menuEyebrow', val)}
                        />
                      </span>
                      <h2 className="text-2xl font-playfair font-bold uppercase leading-none mt-0.5">
                        <EditableText
                          fieldKey="menuTitle"
                          value={getText('menuTitle')}
                          editMode={editMode && isAdmin}
                          onCommit={(val) => setText('menuTitle', val)}
                        />
                      </h2>
                    </div>
                    <div className="text-right">
                      <span
                        className="px-2.5 py-0.5 font-bold text-xs uppercase"
                        style={{
                          border: `1.5px solid ${activeBorder}`,
                          color: activeAccent,
                        }}
                      >
                        Set {chunk[0]?.index} – {chunk[chunk.length - 1]?.index}
                      </span>
                      <div className="text-[9.5px] text-gray-700 mt-1">
                        <EditableText
                          fieldKey="menuSubNote"
                          value={menuSubNoteState}
                          editMode={editMode && isAdmin}
                          onCommit={(val) => {
                            setMenuSubNoteState(val);
                            setText('menuSubNote', val);
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* 2x2 Grid for 4 Sets/Page - lấp đầy toàn bộ chiều cao khả dụng */}
                  <div className="grid grid-cols-2 grid-rows-2 gap-2.5 flex-1 min-h-0">
                    {chunk.map((menu) => renderSetMenuCard(menu, false))}
                  </div>

                  {renderCustomBoxesForPage(pageNum)}
                </div>

                <MasterFooter
                  pageNum={pageNum}
                  releaseDate={releaseDate}
                  onChangeReleaseDate={setReleaseDate}
                  isBW={isBW}
                  siteConfig={liveSiteConfig}
                  onUpdateSiteField={handleUpdateSiteField}
                  studioColors={{ accentColor: activeAccent }}
                  editMode={editMode && isAdmin}
                  getText={getText}
                  setText={setText}
                />
              </section>
            );
          })}

          {/* ════════════ TRANG 10: SET 17–18 + QUY CHUẨN & LƯU Ý THỰC ĐƠN ════════════ */}
          <section
            id="print-page-10"
            style={pagePadStyle}
            className="print-a4-page w-[210mm] h-[296mm] box-border overflow-hidden flex flex-col justify-between bg-white shadow-2xl mx-auto mb-6"
          >
            <div className="flex-1 flex flex-col gap-2.5 min-h-0">
              <div
                style={{ borderBottom: `2px solid ${activeBorder}` }}
                className="pb-1 flex items-end justify-between shrink-0"
              >
                <div>
                  <span
                    className="text-[10px] font-bold uppercase tracking-widest"
                    style={{ color: activeAccent }}
                  >
                    <EditableText
                      fieldKey="menu10Eyebrow"
                      value={getText('menu10Eyebrow')}
                      editMode={editMode && isAdmin}
                      onCommit={(val) => setText('menu10Eyebrow', val)}
                    />
                  </span>
                  <h2 className="text-2xl font-playfair font-bold uppercase leading-none mt-0.5">
                    <EditableText
                      fieldKey="menu10Title"
                      value={getText('menu10Title')}
                      editMode={editMode && isAdmin}
                      onCommit={(val) => setText('menu10Title', val)}
                    />
                  </h2>
                </div>
                <div className="text-right">
                  <span
                    className="px-2.5 py-0.5 font-bold text-xs uppercase"
                    style={{
                      border: `1.5px solid ${activeBorder}`,
                      color: activeAccent,
                    }}
                  >
                    <EditableText
                      fieldKey="menu10Badge"
                      value={getText('menu10Badge')}
                      editMode={editMode && isAdmin}
                      onCommit={(val) => setText('menu10Badge', val)}
                    />
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 flex-1 min-h-0">
                {set17And18.map((menu) => renderSetMenuCard(menu, true))}
              </div>

              <div
                className="p-3 shrink-0 flex flex-col justify-center space-y-1.5"
                style={{
                  border: `2px solid ${activeBorder}`,
                  backgroundColor: activeTint,
                  fontSize: `${studioConfig.typography.bodyFontPt}pt`,
                }}
              >
                <h3
                  className="font-playfair font-bold uppercase text-base pb-1.5 flex items-center justify-between gap-2"
                  style={{
                    borderBottom: `1px solid ${activeBorder}`,
                    color: activeAccent,
                  }}
                >
                  <EditableText
                    value={getText('menuStandardTitle')}
                    editMode={editMode && isAdmin}
                    onCommit={(val) => setText('menuStandardTitle', val)}
                  />
                  {editMode && isAdmin && (
                    <button
                      type="button"
                      onClick={() =>
                        setMenuStandardNotes((prev) => [...prev, 'Quy chuẩn mới...'])
                      }
                      className="print:hidden px-2 py-0.5 bg-emerald-600 text-white rounded text-[10px] font-bold font-montserrat normal-case cursor-pointer"
                    >
                      + Thêm dòng
                    </button>
                  )}
                </h3>
                <ul className="list-disc pl-5 space-y-1.5 leading-relaxed">
                  {menuStandardNotes.map((line, idx) => (
                    <li key={idx}>
                      <div className="flex items-start justify-between gap-2">
                        <EditableText
                          value={line}
                          editMode={editMode && isAdmin}
                          onCommit={(val) => {
                            const cleanVal = String(val || '').trim();
                            setMenuStandardNotes((prev) =>
                              prev.map((n, i) => (i === idx ? cleanVal : n))
                            );
                            if (/thuế giá trị gia tăng|\bvat\b/i.test(line)) {
                              const stripped = cleanVal
                                .replace(/^Thuế giá trị gia tăng\s*\(VAT\)\s*:\s*/i, '')
                                .trim();
                              if (stripped) {
                                setVatNoteState(stripped);
                                setCoverNotes((prev) =>
                                  prev.map((n) => (/vat|thuế/i.test(String(n || '')) ? stripped : n))
                                );
                              }
                            }
                          }}
                          className="flex-1"
                        />
                        {editMode && isAdmin && (
                          <button
                            type="button"
                            onClick={() =>
                              setMenuStandardNotes((prev) =>
                                prev.filter((_, i) => i !== idx)
                              )
                            }
                            className="print:hidden text-rose-600 font-bold text-xs px-1 cursor-pointer shrink-0"
                          >
                            ×
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              {renderCustomBoxesForPage(10)}
            </div>

            <MasterFooter
              pageNum={10}
              releaseDate={releaseDate}
              onChangeReleaseDate={setReleaseDate}
              isBW={isBW}
              siteConfig={liveSiteConfig}
              onUpdateSiteField={handleUpdateSiteField}
              studioColors={{ accentColor: activeAccent }}
              editMode={editMode && isAdmin}
              getText={getText}
              setText={setText}
            />
          </section>

          {/* ════════════ TRANG 11: ĐỒ UỐNG & PHÍ MANG VÀO (LATIN CHUẨN: 2. BIA) ════════════ */}
          <section
            id="print-page-11"
            style={pagePadStyle}
            className="print-a4-page w-[210mm] h-[296mm] box-border overflow-hidden flex flex-col justify-between bg-white shadow-2xl mx-auto mb-6 print:mb-0"
          >
            <div
              className="flex flex-col"
              style={{ gap: `${studioConfig.spacing.sectionGapPx}px` }}
            >
              {(studioConfig.pageBlockOrder?.drinks || [
                'header',
                'drinks',
                'corkage',
                'note',
              ]).map((blockName, bIdx, arr) => {
                const blockId = `drinks:${blockName}`;
                const bWrap = blockWrapperProps(blockId, 'drinks', blockName, bIdx, arr.length);
                const bStyle = getBlockStyle(blockId);

                if (blockName === 'header') {
                  return (
                    <div
                      key={blockName}
                      onClick={bWrap.onClick}
                      style={{ borderBottom: `2px solid ${activeBorder}`, ...bStyle }}
                      className={`pb-2 flex items-end justify-between ${bWrap.className}`}
                    >
                      {bWrap.badge}
                      <div>
                        <span
                          className="text-[10px] font-bold uppercase tracking-widest"
                          style={{ color: activeAccent }}
                        >
                          <EditableText
                            value={getText('drinksEyebrow')}
                            editMode={editMode && isAdmin}
                            onCommit={(val) => setText('drinksEyebrow', val)}
                          />
                        </span>
                        <h2 className="text-2xl font-playfair font-bold uppercase">
                          <EditableText
                            value={getText('drinksTitle')}
                            editMode={editMode && isAdmin}
                            onCommit={(val) => setText('drinksTitle', val)}
                          />
                        </h2>
                      </div>
                      <span className="text-[10.5px] font-bold text-gray-800">
                        <EditableText
                          value={drinksSubNoteState}
                          editMode={editMode && isAdmin}
                          onCommit={(val) => {
                            setDrinksSubNoteState(val);
                            setText('drinksSubNote', val);
                          }}
                        />
                      </span>
                    </div>
                  );
                }

                if (blockName === 'drinks') {
                  return (
                    <div
                      key={blockName}
                      onClick={bWrap.onClick}
                      style={bStyle}
                      className={`space-y-2 ${bWrap.className}`}
                    >
                      {bWrap.badge}
                      <div
                        className="px-3 py-1.5 font-bold uppercase text-xs tracking-wider"
                        style={{
                          border: `1.5px solid ${activeBorder}`,
                          backgroundColor: activeTint,
                          color: activeAccent,
                        }}
                      >
                        <EditableText
                          value={getText('drinksPart1Title')}
                          editMode={editMode && isAdmin}
                          onCommit={(val) => setText('drinksPart1Title', val)}
                        />
                      </div>

                      <div className="space-y-2">
                        {drinkGroups.map((grp) => (
                          <div key={grp.textKey}>
                            <div
                              className="font-bold text-xs uppercase border border-b-0 px-2.5 py-1 flex items-center justify-between"
                              style={{
                                borderColor: activeBorder,
                                backgroundColor: activeTint,
                              }}
                            >
                              <EditableText
                                value={grp.title}
                                editMode={editMode && isAdmin}
                                onCommit={(val) => setText(grp.textKey, val)}
                              />
                              {editMode && isAdmin && (
                                <button
                                  type="button"
                                  onClick={() => addBeverageRow(false, grp.categoryKey)}
                                  className="print:hidden px-2 py-0.5 bg-emerald-600 text-white rounded text-[10px] font-bold cursor-pointer"
                                >
                                  + Thêm dòng
                                </button>
                              )}
                            </div>
                            <table
                              className="w-full border-collapse text-left"
                              style={{
                                border: `1.5px solid ${activeBorder}`,
                                fontSize: `${studioConfig.typography.tableFontPt}pt`,
                              }}
                            >
                              <tbody>
                                {grp.items.map((d, i) => (
                                  <tr key={d.id}>
                                    <td className="border border-[#9A7B2C]/50 px-2.5 py-1 w-9 text-center font-semibold">
                                      {i + 1}
                                    </td>
                                    <td className="border border-[#9A7B2C]/50 px-2.5 py-1 font-medium">
                                      <EditableText
                                        value={normalizeVNText(d.name)}
                                        editMode={editMode && isAdmin}
                                        onCommit={(val) =>
                                          updateBeverage(false, d.id, { name: val })
                                        }
                                      />
                                    </td>
                                    <td className="border border-[#9A7B2C]/50 px-2.5 py-1 w-40 text-right font-bold whitespace-nowrap tabular-nums">
                                      <EditableText
                                        value={normalizeVNText(d.priceLabel)}
                                        editMode={editMode && isAdmin}
                                        onCommit={(val) =>
                                          updateBeverage(false, d.id, { priceLabel: val })
                                        }
                                      />
                                    </td>
                                    {editMode && isAdmin && (
                                      <td className="print:hidden border border-[#9A7B2C]/50 px-1 w-8 text-center">
                                        <button
                                          type="button"
                                          onClick={() => removeBeverageRow(false, d.id)}
                                          className="text-rose-600 font-bold cursor-pointer"
                                        >
                                          ×
                                        </button>
                                      </td>
                                    )}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                }

                if (blockName === 'corkage') {
                  return (
                    <div
                      key={blockName}
                      onClick={bWrap.onClick}
                      style={bStyle}
                      className={`space-y-2 ${bWrap.className}`}
                    >
                      {bWrap.badge}
                      <div
                        className="px-3 py-1.5 font-bold uppercase text-xs tracking-wider flex items-center justify-between"
                        style={{
                          border: `1.5px solid ${activeBorder}`,
                          backgroundColor: activeTint,
                          color: activeAccent,
                        }}
                      >
                        <EditableText
                          value={getText('drinksPart2Title')}
                          editMode={editMode && isAdmin}
                          onCommit={(val) => setText('drinksPart2Title', val)}
                        />
                        {editMode && isAdmin && (
                          <button
                            type="button"
                            onClick={() => addBeverageRow(true)}
                            className="print:hidden px-2 py-0.5 bg-emerald-600 text-white rounded text-[10px] font-bold cursor-pointer"
                          >
                            + Thêm dòng
                          </button>
                        )}
                      </div>
                      <table
                        className="w-full border-collapse text-left"
                        style={{
                          border: `1.5px solid ${activeBorder}`,
                          fontSize: `${studioConfig.typography.tableFontPt}pt`,
                        }}
                      >
                        <thead>
                          <tr
                            style={{
                              backgroundColor: activeTint,
                              borderBottom: `2px solid ${activeBorder}`,
                            }}
                          >
                            <th className="border border-[#9A7B2C]/60 p-1.5 w-9 text-center">
                              <EditableText
                                value={getText('drinksColStt')}
                                editMode={editMode && isAdmin}
                                onCommit={(val) => setText('drinksColStt', val)}
                              />
                            </th>
                            <th className="border border-[#9A7B2C]/60 p-1.5">
                              <EditableText
                                value={getText('drinksColName')}
                                editMode={editMode && isAdmin}
                                onCommit={(val) => setText('drinksColName', val)}
                              />
                            </th>
                            <th className="border border-[#9A7B2C]/60 p-1.5 w-44 text-right">
                              <EditableText
                                value={getText('drinksColFee')}
                                editMode={editMode && isAdmin}
                                onCommit={(val) => setText('drinksColFee', val)}
                              />
                            </th>
                            {editMode && isAdmin && (
                              <th className="print:hidden border border-[#9A7B2C]/60 p-1 w-8 text-center">
                                Xóa
                              </th>
                            )}
                          </tr>
                        </thead>
                        <tbody>
                          {corkageState.map((f, idx) => (
                            <tr key={f.id}>
                              <td className="border border-[#9A7B2C]/50 px-2.5 py-1 text-center font-semibold">
                                {idx + 1}
                              </td>
                              <td className="border border-[#9A7B2C]/50 px-2.5 py-1 font-medium">
                                <EditableText
                                  value={normalizeVNText(f.name)}
                                  editMode={editMode && isAdmin}
                                  onCommit={(val) =>
                                    updateBeverage(true, f.id, { name: val })
                                  }
                                />
                              </td>
                              <td className="border border-[#9A7B2C]/50 px-2.5 py-1 text-right font-bold whitespace-nowrap tabular-nums">
                                <EditableText
                                  value={normalizeVNText(f.priceLabel)}
                                  editMode={editMode && isAdmin}
                                  onCommit={(val) =>
                                    updateBeverage(true, f.id, { priceLabel: val })
                                  }
                                />
                              </td>
                              {editMode && isAdmin && (
                                <td className="print:hidden border border-[#9A7B2C]/50 px-1 text-center">
                                  <button
                                    type="button"
                                    onClick={() => removeBeverageRow(true, f.id)}
                                    className="text-rose-600 font-bold cursor-pointer"
                                  >
                                    ×
                                  </button>
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  );
                }

                return (
                  <div
                    key={blockName}
                    onClick={bWrap.onClick}
                    style={{
                      border: `2px solid ${activeBorder}`,
                      backgroundColor: activeTint,
                      fontSize: `${studioConfig.typography.bodyFontPt}pt`,
                      ...bStyle,
                    }}
                    className={`px-3 py-2 leading-snug ${bWrap.className}`}
                  >
                    {bWrap.badge}
                    <strong>
                      <EditableText
                        value={getText('drinksNoteLabel')}
                        editMode={editMode && isAdmin}
                        onCommit={(val) => setText('drinksNoteLabel', val)}
                      />
                    </strong>{' '}
                    <EditableText
                      value={drinksNoteState}
                      editMode={editMode && isAdmin}
                      onCommit={(val) => {
                        setDrinksNoteState(val);
                        setText('drinksNoteBody', val);
                      }}
                    />
                  </div>
                );
              })}

              {renderCustomBoxesForPage(11)}
            </div>

            <MasterFooter
              pageNum={11}
              releaseDate={releaseDate}
              onChangeReleaseDate={setReleaseDate}
              isBW={isBW}
              siteConfig={liveSiteConfig}
              onUpdateSiteField={handleUpdateSiteField}
              studioColors={{ accentColor: activeAccent }}
              editMode={editMode && isAdmin}
              getText={getText}
              setText={setText}
            />
          </section>
        </div>
      </div>

      {/* ═══ THÔNG BÁO TRẠNG THÁI NỔI (DỄ THẤY KỂ CẢ KHI CUỘN SIDEBAR) ═══ */}
      {syncMessage && (
        <div
          className={`print:hidden fixed top-4 left-1/2 -translate-x-1/2 z-50 max-w-md w-[90vw] px-4 py-2.5 rounded-xl shadow-xl border text-xs font-semibold flex items-start justify-between gap-3 ${
            syncMessage.type === 'success'
              ? 'bg-emerald-950/95 border-emerald-400 text-emerald-100'
              : syncMessage.type === 'error'
              ? 'bg-rose-950/95 border-rose-400 text-rose-100'
              : 'bg-stone-900/95 border-amber-400 text-amber-100'
          }`}
        >
          <span>{syncMessage.text}</span>
          <button
            type="button"
            onClick={() => setSyncMessage(null)}
            className="text-sm font-bold leading-none opacity-80 hover:opacity-100 cursor-pointer shrink-0"
            aria-label="Đóng thông báo"
          >
            ×
          </button>
        </div>
      )}

      {/* ═══ THANH DỌC BÊN PHẢI (260px, TỰ ẨN KHI IN) ═══ */}
      <aside className="print:hidden w-full lg:w-[260px] shrink-0 bg-stone-900 border-t lg:border-t-0 lg:border-l border-stone-800 text-white h-auto lg:h-full overflow-y-auto p-3 space-y-3">
        {/* Xuất PDF & Tải file HTML in ấn (Tự cập nhật ngày) */}
        <div className="grid grid-cols-2 gap-1.5 items-stretch">
          <button
            type="button"
            onClick={handlePrint}
            className="h-11 px-2 bg-gradient-to-r from-[#e3a638] to-[#a66a3a] text-white font-bold text-[11px] uppercase tracking-wider rounded-xl shadow-md hover:opacity-90 cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-base shrink-0">print</span>
            <span>Xuất PDF</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadStandaloneHtml}
            disabled={exportingHtml}
            title="Tải file HTML in ấn (Tự cập nhật ngày)"
            className="h-11 px-2 bg-gradient-to-r from-amber-500 to-amber-700 hover:opacity-95 disabled:opacity-60 text-stone-950 font-bold text-[10.5px] leading-tight rounded-xl shadow-md cursor-pointer flex items-center justify-center gap-1 text-left"
          >
            <span className="material-symbols-outlined text-base shrink-0">
              {exportingHtml ? 'hourglass_top' : 'download'}
            </span>
            <span className="flex flex-col leading-tight">
              <span>{exportingHtml ? 'Đang tạo...' : 'Tải file HTML in ấn'}</span>
              <span className="text-[9px] font-semibold opacity-90">
                (Tự cập nhật ngày)
              </span>
            </span>
          </button>
        </div>

        {/* Gạt Màu | Đen trắng & Mức thu phóng 75% | 90% | 100% */}
        <div className="space-y-2">
          <div className="grid grid-cols-2 bg-stone-950 p-1 rounded-xl border border-stone-800 text-[11px]">
            <button
              type="button"
              onClick={() => setColorMode('color')}
              className={`py-1.5 rounded-lg font-bold cursor-pointer whitespace-nowrap ${
                colorMode === 'color'
                  ? 'bg-amber-500 text-stone-950'
                  : 'text-stone-300 hover:text-white'
              }`}
            >
              Màu
            </button>
            <button
              type="button"
              onClick={() => setColorMode('bw')}
              className={`py-1.5 rounded-lg font-bold cursor-pointer whitespace-nowrap ${
                colorMode === 'bw'
                  ? 'bg-white text-black'
                  : 'text-stone-300 hover:text-white'
              }`}
            >
              Đen trắng
            </button>
          </div>

          <div className="grid grid-cols-3 bg-stone-950 p-1 rounded-xl border border-stone-800 text-[11px]">
            {[75, 90, 100].map((pct) => (
              <button
                key={pct}
                type="button"
                onClick={() => setZoomPercent(pct)}
                className={`py-1 rounded-lg font-bold cursor-pointer whitespace-nowrap ${
                  zoomPercent === pct
                    ? 'bg-stone-700 text-amber-300'
                    : 'text-stone-400 hover:text-white'
                }`}
              >
                {pct}%
              </button>
            ))}
          </div>
        </div>

        {/* Nút Chỉnh sửa + Lưu đồng bộ (ADMIN) */}
        {isAdmin && (
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setEditMode((p) => !p)}
              className={`h-9 px-2 rounded-xl font-bold text-xs flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                editMode
                  ? 'bg-emerald-500 text-stone-950 border border-emerald-300'
                  : 'bg-stone-800 text-amber-300 border border-amber-500/40 hover:bg-stone-700'
              }`}
            >
              <span className="material-symbols-outlined text-sm shrink-0">
                {editMode ? 'edit_off' : 'edit'}
              </span>
              <span>{editMode ? 'Đang sửa' : 'Chỉnh sửa'}</span>
            </button>

            <button
              type="button"
              onClick={handleSaveSync}
              disabled={savingSync}
              className="h-9 px-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-sm shrink-0">cloud_upload</span>
              <span>{savingSync ? 'Đang lưu...' : 'Lưu đồng bộ'}</span>
            </button>
          </div>
        )}

        {/* Copy link + Kiểm tra trang */}
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={handleCopyBrochureLink}
            className={`h-9 px-2 font-bold text-xs rounded-xl cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap ${
              copiedBrochureLink
                ? 'bg-emerald-600 text-white'
                : 'bg-[#0068FF] hover:bg-[#0055d4] text-white'
            }`}
          >
            <span className="material-symbols-outlined text-sm shrink-0">
              {copiedBrochureLink ? 'check' : 'content_copy'}
            </span>
            <span>{copiedBrochureLink ? 'Đã copy' : 'Copy link'}</span>
          </button>

          <button
            type="button"
            onClick={handleCheckOverflow}
            className="h-9 px-2 bg-stone-800 hover:bg-stone-700 text-amber-200 border border-stone-700 rounded-xl text-xs font-bold flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-sm shrink-0">fit_screen</span>
            <span>Kiểm tra trang</span>
          </button>
        </div>

        {/* Thông báo trạng thái / cảnh báo tràn A4 */}
        {syncMessage && (
          <div
            className={`p-2 rounded-xl text-[11px] leading-snug border ${
              syncMessage.type === 'success'
                ? 'bg-emerald-950/70 border-emerald-400 text-emerald-200'
                : syncMessage.type === 'error'
                ? 'bg-rose-950/70 border-rose-400 text-rose-200'
                : 'bg-stone-800 border-amber-400/50 text-amber-200'
            }`}
          >
            {syncMessage.text}
          </div>
        )}

        {checkedOverflow && (
          <div
            className={`p-2 rounded-xl text-[11px] leading-snug space-y-1.5 border ${
              overflowPages.length > 0
                ? 'bg-amber-950/80 border-amber-400 text-amber-200'
                : 'bg-emerald-950/70 border-emerald-400 text-emerald-200'
            }`}
          >
            {overflowPages.length > 0 ? (
              <>
                <div>
                  Tràn A4 tại:{' '}
                  {overflowPages
                    .map((p) => `${String(p.pageNum).padStart(2, '0')} (+${p.extraPx}px)`)
                    .join(', ')}
                </div>
                <button
                  type="button"
                  onClick={handleAutoFitOverflow}
                  className="w-full py-1 bg-amber-500 text-stone-950 font-bold rounded-lg cursor-pointer"
                >
                  Thu gọn vừa A4
                </button>
              </>
            ) : (
              <div>11/11 trang vừa khít A4.</div>
            )}
          </div>
        )}

        {/* Dãy số nhảy trang nhanh 01 - 11 */}
        <div className="bg-stone-950/90 border border-stone-800 rounded-xl p-2.5 space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-stone-400">
            <span>Nhảy trang</span>
            <span className="text-amber-300">
              {String(activePageNum).padStart(2, '0')} / 11
            </span>
          </div>
          <div className="grid grid-cols-6 gap-1">
            {Array.from({ length: 11 }, (_, i) => i + 1).map((p) => {
              const isOverflow = overflowPages.some((ov) => ov.pageNum === p);
              const isCur = activePageNum === p;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => jumpToPage(p)}
                  className={`h-7 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                    isOverflow
                      ? 'bg-rose-600 text-white'
                      : isCur
                      ? 'bg-amber-500 text-stone-950'
                      : 'bg-stone-800 text-stone-300 hover:bg-stone-700'
                  }`}
                >
                  {String(p).padStart(2, '0')}
                </button>
              );
            })}
          </div>
        </div>

        {/* Bảng Thuộc Tính Chỉnh Sửa (luôn hiện cho Admin, mặc định mở tab Chung) */}
        {isAdmin && (
          <div className="bg-stone-950/90 border border-amber-500/30 rounded-xl p-2.5 space-y-2.5 text-xs">
            <div className="grid grid-cols-3 bg-stone-900 p-0.5 rounded-lg border border-stone-800 text-[11px]">
              {[
                { id: 'common', label: 'Chung' },
                { id: 'layout', label: 'Bố cục' },
                { id: 'block', label: 'Khối' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setStudioTab(t.id)}
                  className={`py-1 rounded font-bold cursor-pointer whitespace-nowrap ${
                    studioTab === t.id
                      ? 'bg-amber-500 text-stone-950'
                      : 'text-stone-300 hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {studioTab === 'layout' && (
              <div className="space-y-2 text-[11px]">
                <div className="grid grid-cols-2 gap-1.5">
                  <div>
                    <label className="block text-[10px] text-stone-400 mb-0.5">
                      Cỡ chữ (pt)
                    </label>
                    <input
                      type="number"
                      min={8}
                      max={14}
                      step={0.5}
                      value={studioConfig.typography.bodyFontPt}
                      onChange={(e) =>
                        updateStudioGlobal(
                          'typography',
                          'bodyFontPt',
                          Number(e.target.value) || 10.5
                        )
                      }
                      className="w-full px-2 py-1 bg-stone-800 border border-stone-700 rounded text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-stone-400 mb-0.5">
                      Cỡ Menu (pt)
                    </label>
                    <input
                      type="number"
                      min={8}
                      max={13}
                      step={0.2}
                      value={studioConfig.typography.menuFontPt}
                      onChange={(e) =>
                        updateStudioGlobal(
                          'typography',
                          'menuFontPt',
                          Number(e.target.value) || 10.2
                        )
                      }
                      className="w-full px-2 py-1 bg-stone-800 border border-stone-700 rounded text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-stone-400 mb-0.5">
                      Giãn dòng
                    </label>
                    <input
                      type="number"
                      min={1.05}
                      max={1.7}
                      step={0.05}
                      value={studioConfig.typography.lineHeight}
                      onChange={(e) =>
                        updateStudioGlobal(
                          'typography',
                          'lineHeight',
                          Number(e.target.value) || 1.32
                        )
                      }
                      className="w-full px-2 py-1 bg-stone-800 border border-stone-700 rounded text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-stone-400 mb-0.5">
                      Lề trang (mm)
                    </label>
                    <input
                      type="number"
                      min={6}
                      max={16}
                      step={1}
                      value={studioConfig.spacing.pagePadYmm}
                      onChange={(e) =>
                        updateStudioGlobal(
                          'spacing',
                          'pagePadYmm',
                          Number(e.target.value) || 10
                        )
                      }
                      className="w-full px-2 py-1 bg-stone-800 border border-stone-700 rounded text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-stone-400 mb-0.5">
                      Ảnh bìa (mm)
                    </label>
                    <input
                      type="number"
                      min={40}
                      max={130}
                      step={2}
                      value={studioConfig.spacing.coverPhotoHeightMm}
                      onChange={(e) =>
                        updateStudioGlobal(
                          'spacing',
                          'coverPhotoHeightMm',
                          Number(e.target.value) || 53
                        )
                      }
                      className="w-full px-2 py-1 bg-stone-800 border border-stone-700 rounded text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-stone-400 mb-0.5">
                      Ảnh sảnh (mm)
                    </label>
                    <input
                      type="number"
                      min={30}
                      max={70}
                      step={2}
                      value={studioConfig.spacing.hallPhotoHeightMm}
                      onChange={(e) =>
                        updateStudioGlobal(
                          'spacing',
                          'hallPhotoHeightMm',
                          Number(e.target.value) || 46
                        )
                      }
                      className="w-full px-2 py-1 bg-stone-800 border border-stone-700 rounded text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-stone-400 mb-0.5">
                      Cách khối (px)
                    </label>
                    <input
                      type="number"
                      min={4}
                      max={24}
                      step={2}
                      value={studioConfig.spacing.sectionGapPx}
                      onChange={(e) =>
                        updateStudioGlobal(
                          'spacing',
                          'sectionGapPx',
                          Number(e.target.value) || 12
                        )
                      }
                      className="w-full px-2 py-1 bg-stone-800 border border-stone-700 rounded text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-stone-400 mb-0.5">
                      Màu nhấn / Chữ
                    </label>
                    <div className="flex gap-1">
                      <input
                        type="color"
                        value={studioConfig.colors.accentColor}
                        onChange={(e) => {
                          updateStudioGlobal('colors', 'accentColor', e.target.value);
                          updateStudioGlobal('colors', 'borderColor', e.target.value);
                        }}
                        className="w-full h-7 rounded bg-stone-800 border border-stone-700 cursor-pointer"
                      />
                      <input
                        type="color"
                        value={studioConfig.colors.textColor}
                        onChange={(e) =>
                          updateStudioGlobal('colors', 'textColor', e.target.value)
                        }
                        className="w-full h-7 rounded bg-stone-800 border border-stone-700 cursor-pointer"
                      />
                    </div>
                  </div>
                </div>

                {/* Thêm Hộp Ghi Chú */}
                <div className="pt-2 border-t border-stone-800 flex items-center gap-1.5">
                  <select
                    value={newBoxPageNum}
                    onChange={(e) => setNewBoxPageNum(Number(e.target.value))}
                    className="bg-stone-800 border border-stone-700 text-white rounded px-1.5 py-1 text-[11px] shrink-0"
                  >
                    {Array.from({ length: 11 }, (_, i) => i + 1).map((p) => (
                      <option key={p} value={p}>
                        Tr.{String(p).padStart(2, '0')}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={addCustomBox}
                    className="flex-1 py-1.5 px-2 bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold rounded cursor-pointer whitespace-nowrap"
                  >
                    + Ghi chú
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleResetDefault}
                  className="w-full py-1.5 bg-stone-800 hover:bg-stone-700 text-stone-300 rounded-lg border border-stone-700 cursor-pointer"
                >
                  Khôi phục gốc
                </button>
              </div>
            )}

            {studioTab === 'block' && (
              <div className="space-y-2 text-[11px]">
                {selectedBlockId ? (
                  <>
                    <div className="font-bold text-blue-300 truncate">
                      {BLOCK_LABELS[selectedBlockId] || selectedBlockId}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <div>
                        <label className="block text-[10px] text-stone-400 mb-0.5">
                          Cỡ chữ (pt)
                        </label>
                        <input
                          type="number"
                          min={8}
                          max={28}
                          step={0.5}
                          value={selectedBlockStyle.fontSizePt || ''}
                          placeholder="Mặc định"
                          onChange={(e) =>
                            updateSelectedBlockStyle({
                              fontSizePt: e.target.value ? Number(e.target.value) : undefined,
                            })
                          }
                          className="w-full px-2 py-1 bg-stone-800 border border-stone-700 rounded text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-stone-400 mb-0.5">
                          Đệm (px)
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={30}
                          value={selectedBlockStyle.paddingPx ?? ''}
                          placeholder="Auto"
                          onChange={(e) =>
                            updateSelectedBlockStyle({
                              paddingPx:
                                e.target.value === '' ? undefined : Number(e.target.value),
                            })
                          }
                          className="w-full px-2 py-1 bg-stone-800 border border-stone-700 rounded text-white"
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          updateSelectedBlockStyle({
                            fontWeight: selectedBlockStyle.fontWeight === '700' ? '400' : '700',
                          })
                        }
                        className={`flex-1 py-1 rounded font-bold border cursor-pointer ${
                          selectedBlockStyle.fontWeight === '700'
                            ? 'bg-blue-500 text-white border-blue-300'
                            : 'bg-stone-800 text-stone-200 border-stone-700'
                        }`}
                      >
                        B
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateSelectedBlockStyle({
                            fontStyle:
                              selectedBlockStyle.fontStyle === 'italic' ? 'normal' : 'italic',
                          })
                        }
                        className={`flex-1 py-1 rounded italic border cursor-pointer ${
                          selectedBlockStyle.fontStyle === 'italic'
                            ? 'bg-blue-500 text-white border-blue-300'
                            : 'bg-stone-800 text-stone-200 border-stone-700'
                        }`}
                      >
                        I
                      </button>
                      <input
                        type="color"
                        value={selectedBlockStyle.color || studioConfig.colors.textColor}
                        onChange={(e) => updateSelectedBlockStyle({ color: e.target.value })}
                        className="w-9 h-7 rounded bg-stone-800 border border-stone-700 cursor-pointer"
                        title="Màu chữ khối"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={resetSelectedBlockStyle}
                      className="w-full py-1 bg-stone-800 hover:bg-stone-700 text-stone-300 rounded border border-stone-700 cursor-pointer"
                    >
                      Đặt lại khối
                    </button>
                  </>
                ) : (
                  <p className="text-stone-400 leading-relaxed">
                    Click vào bất kỳ khung/bảng nào trên tờ giấy A4 để chỉnh cỡ chữ, màu sắc, đệm và đẩy thứ tự khối (↑/↓).
                  </p>
                )}
              </div>
            )}

            {studioTab === 'common' && (
              <div className="space-y-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => setProcessModalOpen(true)}
                  className="w-full py-2 px-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-stone-950 font-bold text-[11px] rounded-lg shadow cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <span>✏️ Sửa Quy trình 3 Giai đoạn</span>
                </button>
                <div>
                  <label className="block text-[10px] text-amber-200 mb-0.5">
                    Thời gian áp dụng
                  </label>
                  <input
                    type="text"
                    value={promoPeriod}
                    onChange={(e) => setPromoPeriod(e.target.value)}
                    className="w-full px-2 py-1 bg-stone-800 border border-stone-700 rounded text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-amber-200 mb-0.5">
                    Địa chỉ hệ thống
                  </label>
                  <input
                    type="text"
                    value={addressState}
                    onChange={(e) => setAddressState(e.target.value)}
                    className="w-full px-2 py-1 bg-stone-800 border border-stone-700 rounded text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-amber-200 mb-0.5">
                    Hotline
                  </label>
                  <input
                    type="text"
                    value={hotlineState}
                    onChange={(e) => setHotlineState(e.target.value)}
                    className="w-full px-2 py-1 bg-stone-800 border border-stone-700 rounded text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-amber-200 mb-0.5">
                    Giờ mở cửa đón khách
                  </label>
                  <input
                    type="text"
                    value={openHoursState}
                    onChange={(e) => setOpenHoursState(e.target.value)}
                    className="w-full px-2 py-1 bg-stone-800 border border-stone-700 rounded text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-amber-200 mb-0.5">
                    Ghi chú VAT (tự động đồng bộ sang Trang 01, 10, Catalogue, Thực đơn &amp; Dự toán)
                  </label>
                  <textarea
                    rows={3}
                    value={vatNoteState}
                    onChange={(e) => {
                      const nextVat = e.target.value;
                      setVatNoteState(nextVat);
                      setCoverNotes((prev) =>
                        prev.map((n) => (/vat|thuế/i.test(String(n || '')) ? nextVat : n))
                      );
                      setMenuStandardNotes((prev) =>
                        prev.map((n) =>
                          /thuế giá trị gia tăng|\bvat\b/i.test(String(n || ''))
                            ? `Thuế giá trị gia tăng (VAT): ${nextVat}`
                            : n
                        )
                      );
                    }}
                    className="w-full px-2 py-1 bg-stone-800 border border-stone-700 rounded text-white resize-none"
                  />
                </div>

                <div className="pt-2 border-t border-stone-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                      Quy trình 3 Giai đoạn (Catalogue, Dự toán &amp; AI)
                    </span>
                  </div>
                  {bookingStepsState.map((st, sIdx) => (
                    <div
                      key={st.step || sIdx}
                      className="p-2 rounded bg-stone-800/80 border border-stone-700 space-y-1.5"
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold text-[10px]">
                          {st.step || String(sIdx + 1).padStart(2, '0')}
                        </span>
                        <input
                          type="text"
                          value={st.timing || ''}
                          placeholder="Mốc thời gian..."
                          onChange={(e) => {
                            const val = e.target.value;
                            setBookingStepsState((prev) =>
                              prev.map((item, idx) => (idx === sIdx ? { ...item, timing: val } : item))
                            );
                          }}
                          className="flex-1 px-1.5 py-0.5 bg-stone-900 border border-stone-700 rounded text-white text-[10.5px]"
                        />
                      </div>
                      <input
                        type="text"
                        value={st.title || ''}
                        placeholder="Tiêu đề giai đoạn..."
                        onChange={(e) => {
                          const val = e.target.value;
                          setBookingStepsState((prev) =>
                            prev.map((item, idx) => (idx === sIdx ? { ...item, title: val } : item))
                          );
                        }}
                        className="w-full px-1.5 py-1 bg-stone-900 border border-stone-700 rounded text-amber-100 font-semibold text-[10.5px]"
                      />
                      <textarea
                        rows={3}
                        value={(st.items || []).join('\n')}
                        placeholder="Mỗi dòng là một gạch đầu dòng..."
                        onChange={(e) => {
                          const lines = e.target.value.split('\n');
                          setBookingStepsState((prev) =>
                            prev.map((item, idx) => (idx === sIdx ? { ...item, items: lines } : item))
                          );
                        }}
                        className="w-full px-1.5 py-1 bg-stone-900 border border-stone-700 rounded text-stone-200 text-[10px] leading-snug resize-y"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </aside>

      {/* ═══ PPT PHOTO EDITOR & CROP MODAL (ADMIN EDIT MODE ONLY) ═══ */}
      {photoModal && editMode && isAdmin && (
        <div className="print:hidden fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-stone-900 border border-amber-500/40 text-white rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="p-4 border-b border-stone-800 flex items-center justify-between">
              <h3 className="font-playfair font-bold text-lg text-amber-300">
                Studio Ảnh (Chọn / Upload / Cắt &amp; Zoom)
              </h3>
              <button
                type="button"
                onClick={() => setPhotoModal(null)}
                className="w-8 h-8 rounded-full bg-stone-800 hover:bg-stone-700 flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-4">
              {/* Live Crop Preview + Sliders */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-stone-950 p-3.5 rounded-xl border border-stone-800">
                <div className="aspect-[16/10] rounded-xl overflow-hidden border border-amber-500/40 bg-black">
                  <img
                    src={photoModal.currentUrl}
                    alt="Xem trước cắt ảnh"
                    style={{
                      objectPosition: `${photoModal.posX}% ${photoModal.posY}%`,
                      transform:
                        Number(photoModal.zoom) > 1
                          ? `scale(${photoModal.zoom})`
                          : undefined,
                      transformOrigin: `${photoModal.posX}% ${photoModal.posY}%`,
                    }}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="space-y-2.5 text-xs flex flex-col justify-between">
                  <div className="space-y-2">
                    <div>
                      <label className="flex justify-between text-stone-300 font-semibold">
                        <span>Căn ngang (X)</span>
                        <span>{photoModal.posX}%</span>
                      </label>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={photoModal.posX}
                        onChange={(e) =>
                          setPhotoModal((p) => ({ ...p, posX: Number(e.target.value) }))
                        }
                        className="w-full accent-amber-500"
                      />
                    </div>
                    <div>
                      <label className="flex justify-between text-stone-300 font-semibold">
                        <span>Căn dọc (Y)</span>
                        <span>{photoModal.posY}%</span>
                      </label>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={photoModal.posY}
                        onChange={(e) =>
                          setPhotoModal((p) => ({ ...p, posY: Number(e.target.value) }))
                        }
                        className="w-full accent-amber-500"
                      />
                    </div>
                    <div>
                      <label className="flex justify-between text-stone-300 font-semibold">
                        <span>Mức thu phóng (Zoom)</span>
                        <span>{Number(photoModal.zoom).toFixed(1)}x</span>
                      </label>
                      <input
                        type="range"
                        min={1}
                        max={2.2}
                        step={0.1}
                        value={photoModal.zoom}
                        onChange={(e) =>
                          setPhotoModal((p) => ({ ...p, zoom: Number(e.target.value) }))
                        }
                        className="w-full accent-amber-500"
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => applyPhotoChoice(photoModal.currentUrl)}
                    className="w-full py-2 bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold rounded-lg cursor-pointer"
                  >
                    Áp dụng Vị trí &amp; Ảnh hiện tại
                  </button>
                </div>
              </div>

              {/* URL / File Upload */}
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={customPhotoInput}
                  onChange={(e) => setCustomPhotoInput(e.target.value)}
                  placeholder="Dán URL ảnh mới (/images/... hoặc https://...)"
                  className="flex-1 px-3 py-2 bg-stone-800 border border-stone-700 rounded-lg text-xs text-white"
                />
                <button
                  type="button"
                  onClick={() =>
                    setPhotoModal((p) => ({
                      ...p,
                      currentUrl: customPhotoInput.trim() || p.currentUrl,
                    }))
                  }
                  className="px-4 py-2 bg-amber-500 text-stone-950 font-bold text-xs rounded-lg cursor-pointer shrink-0"
                >
                  Nạp URL
                </button>
                <label
                  htmlFor="print-brochure-photo-upload"
                  className={`px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-lg cursor-pointer text-center shrink-0 ${
                    uploadingPhotoModal ? 'opacity-60 pointer-events-none' : ''
                  }`}
                >
                  {uploadingPhotoModal ? 'Đang tải lên Storage...' : 'Tải ảnh lên Supabase'}
                </label>
                <input
                  id="print-brochure-photo-upload"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file) return;
                    setUploadingPhotoModal(true);
                    try {
                      const jpegDataUrl = await compressImageToJpeg(file, 1600, 0.84);
                      const folder =
                        photoModal?.type === 'venue'
                          ? venuesState.find((v) => v.id === photoModal.venueId)?.slug || 'venues'
                          : 'cover';
                      const res = await fetch('/api/admin/upload-image', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ dataUrl: jpegDataUrl, folder }),
                      });
                      const data = await res.json();
                      if (!res.ok || !data?.url) {
                        throw new Error(data?.error || 'Lỗi tải ảnh lên Supabase Storage');
                      }
                      setPhotoModal((p) => (p ? { ...p, currentUrl: data.url } : null));
                    } catch (err) {
                      alert(err.message || 'Không thể tải ảnh lên Supabase Storage');
                    } finally {
                      setUploadingPhotoModal(false);
                    }
                  }}
                />
              </div>

              {/* Gallery Picker */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {(photoModal.gallery || []).map((gUrl, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setPhotoModal((p) => ({ ...p, currentUrl: gUrl }))}
                    className={`aspect-[4/3] rounded-xl overflow-hidden border-2 cursor-pointer transition-all ${
                      gUrl === photoModal.currentUrl
                        ? 'border-amber-400 ring-2 ring-amber-400/50'
                        : 'border-stone-700 hover:border-amber-400'
                    }`}
                  >
                    <img
                      src={gUrl}
                      alt={`Thư viện ảnh ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══ MODAL SỬA QUY TRÌNH ĐẶT TIỆC CƯỚI 3 GIAI ĐOẠN (RỘNG 3 CỘT) ═══ */}
      {processModalOpen && isAdmin && (
        <div className="print:hidden fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-stone-900 border border-amber-500/40 text-white rounded-2xl max-w-5xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="p-4 border-b border-stone-800 flex items-center justify-between gap-4">
              <div>
                <h3 className="font-playfair font-bold text-lg text-amber-300">
                  Quy Trình Đặt Tiệc Cưới 3 Giai Đoạn
                </h3>
                <p className="text-[11px] text-stone-400 mt-0.5">
                  Đồng bộ trực tiếp sang Trang 07 Catalogue Online, Bước 1 Dự toán Chi phí &amp; Chatbot AI
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProcessModalOpen(false)}
                className="text-stone-400 hover:text-white text-xl font-bold px-2 cursor-pointer"
              >
                ×
              </button>
            </div>

            <div className="p-4 sm:p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-3 gap-4">
              {bookingStepsState.map((st, sIdx) => (
                <div
                  key={st.step || sIdx}
                  className="p-4 rounded-xl bg-stone-950 border border-stone-800 space-y-3 flex flex-col"
                >
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 font-bold text-xs">
                      Giai đoạn {st.step || String(sIdx + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <div>
                    <label className="block text-[11px] text-amber-200 mb-1 font-medium">
                      Mốc thời gian
                    </label>
                    <input
                      type="text"
                      value={st.timing || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setBookingStepsState((prev) =>
                          prev.map((item, idx) => (idx === sIdx ? { ...item, timing: val } : item))
                        );
                      }}
                      className="w-full px-3 py-2 bg-stone-800 border border-stone-700 rounded-lg text-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-amber-200 mb-1 font-medium">
                      Tiêu đề giai đoạn
                    </label>
                    <input
                      type="text"
                      value={st.title || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setBookingStepsState((prev) =>
                          prev.map((item, idx) => (idx === sIdx ? { ...item, title: val } : item))
                        );
                      }}
                      className="w-full px-3 py-2 bg-stone-800 border border-stone-700 rounded-lg text-amber-100 font-semibold text-xs"
                    />
                  </div>
                  <div className="flex-1 flex flex-col">
                    <label className="block text-[11px] text-amber-200 mb-1 font-medium">
                      Nội dung chi tiết (mỗi dòng 1 ý)
                    </label>
                    <textarea
                      rows={5}
                      value={(st.items || []).join('\n')}
                      onChange={(e) => {
                        const lines = e.target.value.split('\n');
                        setBookingStepsState((prev) =>
                          prev.map((item, idx) => (idx === sIdx ? { ...item, items: lines } : item))
                        );
                      }}
                      className="w-full flex-1 px-3 py-2 bg-stone-800 border border-stone-700 rounded-lg text-stone-200 text-xs leading-relaxed resize-y"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="p-4 border-t border-stone-800 flex items-center justify-end gap-2.5 bg-stone-950/60">
              <button
                type="button"
                onClick={() => setProcessModalOpen(false)}
                className="px-4 py-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-semibold cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="button"
                disabled={savingSync}
                onClick={async () => {
                  await handleSaveSync();
                  setProcessModalOpen(false);
                }}
                className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold cursor-pointer flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-sm">cloud_upload</span>
                <span>{savingSync ? 'Đang lưu...' : 'Lưu đồng bộ ngay'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
