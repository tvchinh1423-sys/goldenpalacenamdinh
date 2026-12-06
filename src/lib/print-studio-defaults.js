export const DEFAULT_PRINT_STUDIO_CONFIG = {
  typography: {
    headingScale: 1,
    bodyFontPt: 10.5,
    tableFontPt: 10.5,
    menuFontPt: 10.2,
    lineHeight: 1.32,
    boldHeadings: true,
    italicSubtitles: false,
  },
  colors: {
    accentColor: '#8B6914',
    borderColor: '#8B6914',
    textColor: '#111111',
    tintBg: '#FBF8F1',
  },
  spacing: {
    pagePadYmm: 10,
    pagePadXmm: 12,
    sectionGapPx: 12,
    tableCellPadY: 5,
    coverPhotoHeightMm: 102,
    hallPhotoHeightMm: 46,
  },
  blockStyles: {},
  pageBlockOrder: {
    cover: ['header', 'title', 'hero', 'notes', 'contact'],
    hall: ['header', 'photos', 'table', 'summary'],
    addons: ['header', 'entertainment', 'accessory', 'policy'],
    drinks: ['header', 'drinks', 'corkage', 'note'],
  },
  imageCrops: {},
  customBoxes: [],
};

export function mergeStudioConfig(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    typography: {
      ...DEFAULT_PRINT_STUDIO_CONFIG.typography,
      ...(src.typography && typeof src.typography === 'object' ? src.typography : {}),
    },
    colors: {
      ...DEFAULT_PRINT_STUDIO_CONFIG.colors,
      ...(src.colors && typeof src.colors === 'object' ? src.colors : {}),
    },
    spacing: {
      ...DEFAULT_PRINT_STUDIO_CONFIG.spacing,
      ...(src.spacing && typeof src.spacing === 'object' ? src.spacing : {}),
    },
    blockStyles:
      src.blockStyles && typeof src.blockStyles === 'object' ? src.blockStyles : {},
    pageBlockOrder: {
      ...DEFAULT_PRINT_STUDIO_CONFIG.pageBlockOrder,
      ...(src.pageBlockOrder && typeof src.pageBlockOrder === 'object'
        ? src.pageBlockOrder
        : {}),
    },
    imageCrops:
      src.imageCrops && typeof src.imageCrops === 'object' ? src.imageCrops : {},
    customBoxes: Array.isArray(src.customBoxes) ? src.customBoxes : [],
  };
}
