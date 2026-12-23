/**
 * DANDY COSMETICS — HOMEPAGE & ADMIN STUDIO SYNCHRONIZATION ENGINE
 * Pure, deterministic data resolvers shared between SSR (`index.astro`)
 * and live Admin Studio iframe preview (`homepage-studio-client.ts`).
 *
 * Strictly reuses existing Firebase RTDB contracts from `src/pages/dashboard-index.astro`.
 */

import { getAllCategories, CATEGORY_TAXONOMY } from '../utils/categories';
import type { Product } from '../utils/products';
import { selectFeaturedProducts, isProductSoldOut } from './product-card';
import type { DandyIconName } from './icons';
import type { HomepageStudioLocalizedOverlay, Locale } from '../i18n/types';
import { buildLocalizedPath } from '../i18n/routes';
import { EN_CATEGORY_CONTENT } from '../i18n/content/en/categories';
import {
  sanitizeSiteBrandingLogo,
  type SiteBrandingLogoConfig,
} from '../utils/site-branding';

export type HeroTemplateId =
  | 'editorial-split'
  | 'full-bleed'
  | 'centered-spotlight'
  | 'reverse-editorial'
  | 'asymmetric-magazine'
  | 'floating-card'
  | 'stacked-showcase'
  | 'cinematic-bottom-caption'
  | 'product-stage'
  | 'editorial-collage'
  | 'typography-first'
  | 'brand-frame'
  | 'botanical-product-editorial'
  | 'premium-bento-campaign';

export type HeroTextAlign = 'start' | 'center' | 'end';
export type HeroCopyPosition = 'start' | 'center' | 'end';
export type HeroVerticalPos = 'top' | 'center' | 'bottom';
export type HeroImageFocalPoint = 'center' | 'top' | 'bottom' | 'left' | 'right';
export type HeroOverlayIntensity = 'light' | 'medium' | 'strong';
export type HeroOverlayPos = 'bottom' | 'top' | 'center' | 'full' | 'side';
export type HeroContentWidth = 'narrow' | 'standard' | 'wide';
export type HeroGapPreset = 'compact' | 'normal' | 'spacious';
export type HeroPaddingPreset = 'compact' | 'normal' | 'spacious';
export type HeroDirectionPreset = 'normal' | 'reverse';
export type HeroVisualRatio = 'balanced' | 'visual-heavy' | 'copy-heavy';
export type HeroObjectFit = 'cover' | 'contain';
export type HeroZoomPreset = 'none' | 'subtle' | 'medium';
export type HeroHeadingSize = 'sm' | 'md' | 'lg' | 'xl';
export type HeroSubtitleSize = 'sm' | 'md' | 'lg';
export type HeroHeadingWeight = '600' | '700' | '800';
export type HeroBgPreset = 'editorial' | 'pure-white' | 'soft-blush' | 'deep-rose' | 'neutral-sand';
export type HeroGradientPreset = 'none' | 'soft-rose' | 'warm-linen' | 'dark-plum';
export type HeroTextColorPreset = 'auto' | 'ink' | 'light' | 'rose';
export type HeroRadiusPreset = 'none' | 'sm' | 'md' | 'lg';
export type HeroShadowPreset = 'none' | 'subtle' | 'elevated' | 'framed';
export type HeroStackOrder = 'default' | 'image-first' | 'copy-first';
export type HeroCarouselTransition = 'fade' | 'slide';
export type HeroCtaVariant = 'filled' | 'outline' | 'text';
export type HeroCtaColor = 'deep-rose' | 'signature-pink' | 'dark-berry' | 'warm-ivory';

export const HERO_CTA_VARIANTS: readonly HeroCtaVariant[] = ['filled', 'outline', 'text'] as const;
export const HERO_CTA_COLORS: readonly HeroCtaColor[] = [
  'deep-rose',
  'signature-pink',
  'dark-berry',
  'warm-ivory',
] as const;

export type HeroMobileTemplateId =
  | 'auto'
  | 'mobile-cinematic-cover'
  | 'mobile-product-spotlight'
  | 'mobile-editorial-image-first'
  | 'mobile-minimal-campaign';

export type HeroMobileDensity = 'minimal' | 'balanced';
export type HeroMobileImageHeight = 'compact' | 'standard' | 'tall' | 'cinematic';
export type HeroMobileImagePosition = 'top' | 'center' | 'bottom';
export type HeroMobileCtaLayout = 'inline' | 'stack';

export interface HeroMobilePresentationConfig {
  density?: HeroMobileDensity;
  objectFit?: HeroObjectFit;
  imageZoom?: HeroZoomPreset;
  imageHeight?: HeroMobileImageHeight;
  imagePosition?: HeroMobileImagePosition;
  showDescription?: boolean;
  showBadge?: boolean;
  showDecorations?: boolean;
  showPrimaryCta?: boolean;
  showSecondaryCta?: boolean;
  ctaLayout?: HeroMobileCtaLayout;
  ctaAlign?: HeroTextAlign;
  showCarouselArrows?: boolean;
  showCarouselDots?: boolean;
}

export interface HeroMobileTemplateDefinition {
  id: HeroMobileTemplateId;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  defaultDensity: HeroMobileDensity;
  defaultFit: HeroObjectFit;
  defaultHeight: HeroMobileImageHeight;
  defaultShowDescription: boolean;
  defaultShowBadge: boolean;
  defaultShowDecorations: boolean;
  defaultCtaAlign: HeroTextAlign;
  defaultCtaLayout: HeroMobileCtaLayout;
  defaultShowArrows: boolean;
  defaultShowDots: boolean;
  wireframe: 'auto' | 'cover' | 'spotlight' | 'editorial' | 'minimal';
}

export const DEFAULT_HERO_MOBILE_TEMPLATE: HeroMobileTemplateId = 'auto';

export const HERO_MOBILE_TEMPLATE_IDS: readonly HeroMobileTemplateId[] = [
  'auto',
  'mobile-cinematic-cover',
  'mobile-product-spotlight',
  'mobile-editorial-image-first',
  'mobile-minimal-campaign',
] as const;

export const HERO_MOBILE_TEMPLATES: readonly HeroMobileTemplateDefinition[] = [
  {
    id: 'auto',
    nameAr: 'تلقائي (التجاوب الحالي)',
    nameEn: 'Automatic Responsive',
    descAr: 'يستخدم سلوك التجاوب الحالي لقالب الديسكتوب دون تغيير.',
    descEn: 'Uses the existing responsive behavior of the selected desktop template.',
    defaultDensity: 'balanced',
    defaultFit: 'cover',
    defaultHeight: 'standard',
    defaultShowDescription: true,
    defaultShowBadge: true,
    defaultShowDecorations: true,
    defaultCtaAlign: 'start',
    defaultCtaLayout: 'stack',
    defaultShowArrows: true,
    defaultShowDots: true,
    wireframe: 'auto',
  },
  {
    id: 'mobile-cinematic-cover',
    nameAr: 'غلاف سينمائي ممتد',
    nameEn: 'Mobile Cinematic Cover',
    descAr: 'صورة كبيرة شبه ممتدة مع تدرج سفلي ناعم وعنوان مختصر وزر أساسي اختياري.',
    descEn: 'Dominant near full-bleed campaign photo with soft bottom scrim, crisp title, and optional primary CTA.',
    defaultDensity: 'minimal',
    defaultFit: 'cover',
    defaultHeight: 'cinematic',
    defaultShowDescription: false,
    defaultShowBadge: false,
    defaultShowDecorations: false,
    defaultCtaAlign: 'start',
    defaultCtaLayout: 'inline',
    defaultShowArrows: false,
    defaultShowDots: true,
    wireframe: 'cover',
  },
  {
    id: 'mobile-product-spotlight',
    nameAr: 'إضاءة على المنتج',
    nameEn: 'Mobile Product Spotlight',
    descAr: 'منصة هادئة بألوان Dandy Rose تُبرز العبوة كاملة (Contain) دون قص.',
    descEn: 'Calm Dandy Rose product stage showing full packaging (Contain) without cropping.',
    defaultDensity: 'minimal',
    defaultFit: 'contain',
    defaultHeight: 'standard',
    defaultShowDescription: true,
    defaultShowBadge: false,
    defaultShowDecorations: true,
    defaultCtaAlign: 'center',
    defaultCtaLayout: 'inline',
    defaultShowArrows: false,
    defaultShowDots: true,
    wireframe: 'spotlight',
  },
  {
    id: 'mobile-editorial-image-first',
    nameAr: 'صورة أولاً (تحريري نظيف)',
    nameEn: 'Mobile Editorial Image First',
    descAr: 'صورة رأسية كبيرة أولاً يليها محتوى نظيف في مساحة منفصلة بمساحات بيضاء أنيقة.',
    descEn: 'Large vertical image first, followed by clean separated copy and generous negative space.',
    defaultDensity: 'minimal',
    defaultFit: 'cover',
    defaultHeight: 'tall',
    defaultShowDescription: true,
    defaultShowBadge: false,
    defaultShowDecorations: false,
    defaultCtaAlign: 'start',
    defaultCtaLayout: 'inline',
    defaultShowArrows: false,
    defaultShowDots: true,
    wireframe: 'editorial',
  },
  {
    id: 'mobile-minimal-campaign',
    nameAr: 'حملة بسيطة جداً',
    nameEn: 'Mobile Minimal Campaign',
    descAr: 'أقل تفاصيل ممكنة: صورة مسيطرة وعنوان قصير وزر واحد اختياري دون شارات أو وصف.',
    descEn: 'Ultra-quiet beauty poster: dominant photo, brief headline, and one optional CTA.',
    defaultDensity: 'minimal',
    defaultFit: 'cover',
    defaultHeight: 'tall',
    defaultShowDescription: false,
    defaultShowBadge: false,
    defaultShowDecorations: false,
    defaultCtaAlign: 'center',
    defaultCtaLayout: 'inline',
    defaultShowArrows: false,
    defaultShowDots: true,
    wireframe: 'minimal',
  },
] as const;

const HERO_MOBILE_TEMPLATE_SET = new Set<string>(HERO_MOBILE_TEMPLATE_IDS);
const VALID_MOBILE_DENSITY = new Set<HeroMobileDensity>(['minimal', 'balanced']);
const VALID_MOBILE_HEIGHT = new Set<HeroMobileImageHeight>(['compact', 'standard', 'tall', 'cinematic']);
const VALID_MOBILE_IMG_POS = new Set<HeroMobileImagePosition>(['top', 'center', 'bottom']);
const VALID_MOBILE_CTA_LAYOUT = new Set<HeroMobileCtaLayout>(['inline', 'stack']);

export type HeroControlKey =
  | 'textAlign'
  | 'copyPosition'
  | 'verticalPos'
  | 'imageFocalPoint'
  | 'overlayIntensity'
  | 'overlayPos'
  | 'contentWidth'
  | 'gapPreset'
  | 'paddingPreset'
  | 'direction'
  | 'visualRatio'
  | 'objectFit'
  | 'imageZoom'
  | 'headingSize'
  | 'subtitleSize'
  | 'headingWeight'
  | 'bgPreset'
  | 'bgGradient'
  | 'textColor'
  | 'radiusPreset'
  | 'shadowPreset'
  | 'collage';

export interface HeroResponsiveOverride {
  copyPosition?: HeroCopyPosition;
  textAlign?: HeroTextAlign;
  headingSize?: HeroHeadingSize;
  contentWidth?: HeroContentWidth;
  imageFocalPoint?: HeroImageFocalPoint;
  stackOrder?: HeroStackOrder;
  paddingPreset?: HeroPaddingPreset;
}

export interface HeroResponsiveConfig {
  mobile?: HeroResponsiveOverride;
  tablet?: HeroResponsiveOverride;
  desktop?: HeroResponsiveOverride;
}

export type HeroBotanicalBackdropShape = 'circle' | 'organic' | 'oval';
export type HeroBotanicalBackdropColor = 'soft-blush' | 'dusty-rose' | 'signature-pink' | 'botanical-sage';
export type HeroBotanicalDensity = 'none' | 'subtle' | 'rich';
export type HeroBotanicalShadowIntensity = 'soft' | 'medium' | 'deep';

export interface HeroBotanicalConfig {
  backdropShape?: HeroBotanicalBackdropShape;
  backdropColor?: HeroBotanicalBackdropColor;
  density?: HeroBotanicalDensity;
  showDecorations?: boolean;
  showDewAccents?: boolean;
  showShadow?: boolean;
  shadowIntensity?: HeroBotanicalShadowIntensity;
  productScale?: number;
  showInfoRail?: boolean;
}

export type HeroBentoLayout = 'portrait-led' | 'balanced-mosaic' | 'product-led';
export type HeroBentoImageShape = 'arch' | 'capsule' | 'rounded';
export type HeroBentoShapeStyle = 'capsules' | 'organic' | 'mixed';
export type HeroBentoShapeColor =
  | 'soft-blush'
  | 'dusty-rose'
  | 'signature-pink'
  | 'deep-rose'
  | 'botanical-sage'
  | 'dark-berry'
  | 'warm-ivory';
export type HeroBentoSpacing = 'tight' | 'balanced' | 'spacious';
export type HeroBentoOverlap = 'subtle' | 'medium';
export type HeroBentoMobileOrder = 'main-first' | 'secondary-first' | 'compact-grid';

export interface HeroBentoConfig {
  layout?: HeroBentoLayout;
  imageShape?: HeroBentoImageShape;
  showShapes?: boolean;
  shapeStyle?: HeroBentoShapeStyle;
  shapeColor?: HeroBentoShapeColor;
  spacing?: HeroBentoSpacing;
  overlap?: HeroBentoOverlap;
  mobileOrder?: HeroBentoMobileOrder;
  copyWidth?: HeroContentWidth;
  showHighlights?: boolean;
}

export interface HeroInfoItem {
  label: string;
  value: string;
}

export interface HeroHighlightItem {
  label: string;
  value: string;
  description?: string;
}

export interface HeroPresentationConfig {
  textAlign?: HeroTextAlign;
  copyPosition?: HeroCopyPosition;
  verticalPos?: HeroVerticalPos;
  imageFocalPoint?: HeroImageFocalPoint;
  overlayIntensity?: HeroOverlayIntensity;
  overlayPos?: HeroOverlayPos;
  contentWidth?: HeroContentWidth;
  gapPreset?: HeroGapPreset;
  paddingPreset?: HeroPaddingPreset;
  direction?: HeroDirectionPreset;
  visualRatio?: HeroVisualRatio;
  objectFit?: HeroObjectFit;
  imageZoom?: HeroZoomPreset;
  headingSize?: HeroHeadingSize;
  subtitleSize?: HeroSubtitleSize;
  headingWeight?: HeroHeadingWeight;
  bgPreset?: HeroBgPreset;
  bgGradient?: HeroGradientPreset;
  textColor?: HeroTextColorPreset;
  radiusPreset?: HeroRadiusPreset;
  shadowPreset?: HeroShadowPreset;
  responsive?: HeroResponsiveConfig;
  botanical?: HeroBotanicalConfig;
  bento?: HeroBentoConfig;
}

export interface HeroCarouselConfig {
  transition: HeroCarouselTransition;
  autoplay: boolean;
  showArrows: boolean;
  showDots: boolean;
  pauseOnHover: boolean;
  pauseOnFocus: boolean;
  keyboardNav: boolean;
  defaultDuration: number;
}

export interface HeroTemplateDefinition {
  id: HeroTemplateId;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  controls: readonly HeroControlKey[];
  supportsCollage?: boolean;
  prefersContain?: boolean;
  premium?: boolean;
}

export const DEFAULT_HERO_TEMPLATE: HeroTemplateId = 'editorial-split';

export const HERO_TEMPLATE_IDS: readonly HeroTemplateId[] = [
  'editorial-split',
  'full-bleed',
  'centered-spotlight',
  'reverse-editorial',
  'asymmetric-magazine',
  'floating-card',
  'stacked-showcase',
  'cinematic-bottom-caption',
  'product-stage',
  'editorial-collage',
  'typography-first',
  'brand-frame',
  'botanical-product-editorial',
  'premium-bento-campaign',
] as const;

export const HERO_TEMPLATES: readonly HeroTemplateDefinition[] = [
  {
    id: 'editorial-split',
    nameAr: 'انقسام تحريري متوازن',
    nameEn: 'Editorial Split',
    descAr: 'التصميم الافتراضي: نص تحريري متوازن بجانب الصورة الرئيسية.',
    descEn: 'Default balanced split with editorial copy alongside the hero visual.',
    controls: ['textAlign', 'verticalPos', 'direction', 'visualRatio', 'gapPreset', 'paddingPreset', 'imageFocalPoint', 'objectFit', 'imageZoom', 'headingSize', 'subtitleSize', 'headingWeight', 'bgPreset', 'bgGradient', 'textColor', 'radiusPreset', 'shadowPreset'],
    prefersContain: true,
  },
  {
    id: 'full-bleed',
    nameAr: 'بانر سينمائي ممتد',
    nameEn: 'Full-Bleed Cinematic',
    descAr: 'صورة ممتدة بكامل العرض مع تدرج لوني يحمي وضوح النصوص والأزرار.',
    descEn: 'Edge-to-edge hero visual with an adaptive scrim for crisp text legibility.',
    controls: ['overlayIntensity', 'overlayPos', 'copyPosition', 'verticalPos', 'textAlign', 'contentWidth', 'paddingPreset', 'imageFocalPoint', 'imageZoom', 'headingSize', 'subtitleSize', 'headingWeight', 'bgGradient', 'textColor'],
  },
  {
    id: 'centered-spotlight',
    nameAr: 'تركيز مركزي متماثل',
    nameEn: 'Centered Spotlight',
    descAr: 'هرمية متماثلة تتوسط الشاشة مع إطار عرض بارز للصورة أسفل العنوان.',
    descEn: 'Symmetrical centered hierarchy crowning a framed showcase image.',
    controls: ['contentWidth', 'textAlign', 'gapPreset', 'paddingPreset', 'imageFocalPoint', 'objectFit', 'imageZoom', 'headingSize', 'subtitleSize', 'headingWeight', 'bgPreset', 'bgGradient', 'textColor', 'radiusPreset', 'shadowPreset'],
  },
  {
    id: 'reverse-editorial',
    nameAr: 'انقسام تحريري معكوس',
    nameEn: 'Reverse Editorial Split',
    descAr: 'تبديل موضعي منطقي (RTL/LTR) يضع الصورة في البداية والنص في المقابل.',
    descEn: 'Logically flipped RTL/LTR split placing the visual first.',
    controls: ['textAlign', 'verticalPos', 'direction', 'visualRatio', 'gapPreset', 'paddingPreset', 'imageFocalPoint', 'objectFit', 'imageZoom', 'headingSize', 'subtitleSize', 'headingWeight', 'bgPreset', 'bgGradient', 'textColor', 'radiusPreset', 'shadowPreset'],
    prefersContain: true,
  },
  {
    id: 'asymmetric-magazine',
    nameAr: 'تكوين مجلة غير متماثل',
    nameEn: 'Asymmetric Magazine',
    descAr: 'صورة مهيمنة بنسبة 65% مع عمود نصي تحريري أنيق وأكثر تركيزاً.',
    descEn: 'Dominant 65% visual paired with a narrower magazine copy column.',
    controls: ['textAlign', 'verticalPos', 'direction', 'visualRatio', 'gapPreset', 'paddingPreset', 'imageFocalPoint', 'imageZoom', 'headingSize', 'subtitleSize', 'headingWeight', 'bgPreset', 'bgGradient', 'textColor', 'radiusPreset', 'shadowPreset'],
  },
  {
    id: 'floating-card',
    nameAr: 'بطاقة عائمة على الصورة',
    nameEn: 'Floating Editorial Card',
    descAr: 'مشهد بصري بارز تعلوه بطاقة معلومات واضحة بلمسة تحريرية فاخرة.',
    descEn: 'Prominent hero frame paired with a crisp offset editorial info card.',
    controls: ['copyPosition', 'verticalPos', 'textAlign', 'contentWidth', 'overlayIntensity', 'paddingPreset', 'imageFocalPoint', 'imageZoom', 'headingSize', 'subtitleSize', 'headingWeight', 'radiusPreset', 'shadowPreset'],
  },
  {
    id: 'stacked-showcase',
    nameAr: 'عرض عمودي مكدس',
    nameEn: 'Stacked Showcase',
    descAr: 'الصورة أولاً ثم المحتوى التحريري المنظم بتوازن ممتاز على كل الشاشات.',
    descEn: 'Image-first vertical composition tailored for mobile and desktop clarity.',
    controls: ['textAlign', 'contentWidth', 'gapPreset', 'paddingPreset', 'imageFocalPoint', 'objectFit', 'imageZoom', 'headingSize', 'subtitleSize', 'headingWeight', 'bgPreset', 'bgGradient', 'textColor', 'radiusPreset', 'shadowPreset'],
  },
  {
    id: 'cinematic-bottom-caption',
    nameAr: 'تعليق سينمائي سفلي',
    nameEn: 'Cinematic Bottom Caption',
    descAr: 'الصورة هي البطلة بكامل الإطار مع شريط نصي وأزرار سفلية فوق تدرج داكن.',
    descEn: 'Image-first frame with grounded caption and CTAs over a smooth bottom gradient.',
    controls: ['overlayIntensity', 'overlayPos', 'copyPosition', 'textAlign', 'contentWidth', 'paddingPreset', 'imageFocalPoint', 'imageZoom', 'headingSize', 'subtitleSize', 'headingWeight', 'textColor'],
  },
  {
    id: 'product-stage',
    nameAr: 'منصة عرض المنتج',
    nameEn: 'Product Stage',
    descAr: 'مساحة عرض هادئة مناسبة لصور المنتجات (Contain) مع نص جانبي متوازن.',
    descEn: 'Dedicated calm Dandy Rose product stage ideal for contain-fitted product shots.',
    controls: ['textAlign', 'verticalPos', 'direction', 'visualRatio', 'gapPreset', 'paddingPreset', 'imageFocalPoint', 'objectFit', 'imageZoom', 'headingSize', 'subtitleSize', 'headingWeight', 'bgPreset', 'bgGradient', 'textColor', 'radiusPreset', 'shadowPreset'],
    prefersContain: true,
  },
  {
    id: 'editorial-collage',
    nameAr: 'كولاج تحريري متعدد الصور',
    nameEn: 'Editorial Collage',
    descAr: 'صورة رئيسية مع 1–2 صورة ثانوية اختيارية بتوزيع فني غير متماثل.',
    descEn: 'Primary hero visual paired with 1–2 optional secondary photos in an asymmetric collage.',
    controls: ['textAlign', 'verticalPos', 'direction', 'visualRatio', 'gapPreset', 'paddingPreset', 'imageFocalPoint', 'imageZoom', 'headingSize', 'subtitleSize', 'headingWeight', 'bgPreset', 'bgGradient', 'textColor', 'radiusPreset', 'shadowPreset', 'collage'],
    supportsCollage: true,
  },
  {
    id: 'typography-first',
    nameAr: 'العنوان أولاً (Typography)',
    nameEn: 'Typography First',
    descAr: 'العنوان هو العنصر البصري الرئيسي مع مساحة بيضاء واسعة وصورة مرافقة هادئة.',
    descEn: 'Bold headline-led layout with generous whitespace and a refined supporting image.',
    controls: ['textAlign', 'copyPosition', 'contentWidth', 'gapPreset', 'paddingPreset', 'direction', 'imageFocalPoint', 'objectFit', 'imageZoom', 'headingSize', 'subtitleSize', 'headingWeight', 'bgPreset', 'bgGradient', 'textColor', 'radiusPreset', 'shadowPreset'],
  },
  {
    id: 'brand-frame',
    nameAr: 'إطار العلامة التجارية',
    nameEn: 'Brand Frame',
    descAr: 'محتوى متوازن بجانب صورة داخل إطار ناعم محايد قابل للتخصيص بروح داندي.',
    descEn: 'Balanced copy beside a softly framed visual with calm neutral Dandy Rose accents.',
    controls: ['textAlign', 'verticalPos', 'direction', 'visualRatio', 'gapPreset', 'paddingPreset', 'imageFocalPoint', 'objectFit', 'imageZoom', 'headingSize', 'subtitleSize', 'headingWeight', 'bgPreset', 'bgGradient', 'textColor', 'radiusPreset', 'shadowPreset'],
    prefersContain: true,
  },
  {
    id: 'botanical-product-editorial',
    nameAr: 'Botanical Atelier — التحرير النباتي الفاخر',
    nameEn: 'Botanical Atelier',
    descAr: 'إخراج فني فاخر لعرض المنتج مع خلفية عضوية وطبقات نباتية وظل واقعي وشريط مواصفات اختياري.',
    descEn: 'Art-directed product showcase with organic backdrop, layered botanicals, grounded shadow, and optional spec rail.',
    controls: ['textAlign', 'verticalPos', 'direction', 'visualRatio', 'gapPreset', 'paddingPreset', 'imageFocalPoint', 'objectFit', 'headingSize', 'subtitleSize', 'headingWeight', 'bgPreset', 'bgGradient', 'textColor'],
    prefersContain: true,
    premium: true,
  },
  {
    id: 'premium-bento-campaign',
    nameAr: 'Rose Mosaic — الحملة البصرية الفاخرة',
    nameEn: 'Rose Mosaic Campaign',
    descAr: 'كولاج حملة حديث بأقنعة Arch وCapsule وأشكال هندسية هادئة ووحدات Highlight اختيارية.',
    descEn: 'Modern beauty campaign bento collage with arch/capsule masks, calm Dandy Rose shapes, and optional highlights.',
    controls: ['textAlign', 'contentWidth', 'direction', 'gapPreset', 'paddingPreset', 'imageFocalPoint', 'objectFit', 'headingSize', 'subtitleSize', 'headingWeight', 'bgPreset', 'bgGradient', 'textColor', 'collage'],
    supportsCollage: true,
    premium: true,
  },
] as const;

const HERO_TEMPLATE_SET = new Set<string>(HERO_TEMPLATE_IDS);

export const DEFAULT_HERO_CAROUSEL: HeroCarouselConfig = {
  transition: 'fade',
  autoplay: true,
  showArrows: true,
  showDots: true,
  pauseOnHover: true,
  pauseOnFocus: true,
  keyboardNav: true,
  defaultDuration: 5,
};

const VALID_TEXT_ALIGN = new Set<HeroTextAlign>(['start', 'center', 'end']);
const VALID_COPY_POS = new Set<HeroCopyPosition>(['start', 'center', 'end']);
const VALID_VERTICAL_POS = new Set<HeroVerticalPos>(['top', 'center', 'bottom']);
const VALID_FOCAL = new Set<HeroImageFocalPoint>(['center', 'top', 'bottom', 'left', 'right']);
const VALID_OVERLAY = new Set<HeroOverlayIntensity>(['light', 'medium', 'strong']);
const VALID_OVERLAY_POS = new Set<HeroOverlayPos>(['bottom', 'top', 'center', 'full', 'side']);
const VALID_WIDTH = new Set<HeroContentWidth>(['narrow', 'standard', 'wide']);
const VALID_GAP = new Set<HeroGapPreset>(['compact', 'normal', 'spacious']);
const VALID_PADDING = new Set<HeroPaddingPreset>(['compact', 'normal', 'spacious']);
const VALID_DIR = new Set<HeroDirectionPreset>(['normal', 'reverse']);
const VALID_RATIO = new Set<HeroVisualRatio>(['balanced', 'visual-heavy', 'copy-heavy']);
const VALID_FIT = new Set<HeroObjectFit>(['cover', 'contain']);
const VALID_ZOOM = new Set<HeroZoomPreset>(['none', 'subtle', 'medium']);
const VALID_H_SIZE = new Set<HeroHeadingSize>(['sm', 'md', 'lg', 'xl']);
const VALID_S_SIZE = new Set<HeroSubtitleSize>(['sm', 'md', 'lg']);
const VALID_H_WEIGHT = new Set<HeroHeadingWeight>(['600', '700', '800']);
const VALID_BG = new Set<HeroBgPreset>(['editorial', 'pure-white', 'soft-blush', 'deep-rose', 'neutral-sand']);
const VALID_GRAD = new Set<HeroGradientPreset>(['none', 'soft-rose', 'warm-linen', 'dark-plum']);
const VALID_COLOR = new Set<HeroTextColorPreset>(['auto', 'ink', 'light', 'rose']);
const VALID_RADIUS = new Set<HeroRadiusPreset>(['none', 'sm', 'md', 'lg']);
const VALID_SHADOW = new Set<HeroShadowPreset>(['none', 'subtle', 'elevated', 'framed']);
const VALID_STACK_ORDER = new Set<HeroStackOrder>(['default', 'image-first', 'copy-first']);
const VALID_CTA_VARIANT = new Set<HeroCtaVariant>(HERO_CTA_VARIANTS);
const VALID_CTA_COLOR = new Set<HeroCtaColor>(HERO_CTA_COLORS);

const VALID_BOTANICAL_SHAPE = new Set<HeroBotanicalBackdropShape>(['circle', 'organic', 'oval']);
const VALID_BOTANICAL_COLOR = new Set<HeroBotanicalBackdropColor>(['soft-blush', 'dusty-rose', 'signature-pink', 'botanical-sage']);
const VALID_BOTANICAL_DENSITY = new Set<HeroBotanicalDensity>(['none', 'subtle', 'rich']);
const VALID_BOTANICAL_SHADOW = new Set<HeroBotanicalShadowIntensity>(['soft', 'medium', 'deep']);

const VALID_BENTO_LAYOUT = new Set<HeroBentoLayout>(['portrait-led', 'balanced-mosaic', 'product-led']);
const VALID_BENTO_IMAGE_SHAPE = new Set<HeroBentoImageShape>(['arch', 'capsule', 'rounded']);
const VALID_BENTO_SHAPE_STYLE = new Set<HeroBentoShapeStyle>(['capsules', 'organic', 'mixed']);
const VALID_BENTO_SHAPE_COLOR = new Set<HeroBentoShapeColor>([
  'soft-blush',
  'dusty-rose',
  'signature-pink',
  'deep-rose',
  'botanical-sage',
  'dark-berry',
  'warm-ivory',
]);
const VALID_BENTO_SPACING = new Set<HeroBentoSpacing>(['tight', 'balanced', 'spacious']);
const VALID_BENTO_OVERLAP = new Set<HeroBentoOverlap>(['subtle', 'medium']);
const VALID_BENTO_MOBILE_ORDER = new Set<HeroBentoMobileOrder>(['main-first', 'secondary-first', 'compact-grid']);

export const DEFAULT_HERO_BOTANICAL: Required<HeroBotanicalConfig> = {
  backdropShape: 'circle',
  backdropColor: 'soft-blush',
  density: 'subtle',
  showDecorations: true,
  showDewAccents: true,
  showShadow: true,
  shadowIntensity: 'medium',
  productScale: 100,
  showInfoRail: true,
};

export const DEFAULT_HERO_BENTO: Required<HeroBentoConfig> = {
  layout: 'portrait-led',
  imageShape: 'arch',
  showShapes: true,
  shapeStyle: 'mixed',
  shapeColor: 'dusty-rose',
  spacing: 'balanced',
  overlap: 'medium',
  mobileOrder: 'main-first',
  copyWidth: 'standard',
  showHighlights: true,
};

function clampScalePercent(raw: unknown, min: number, max: number, fallback: number): number {
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

function cleanPlainText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

export function resolveBotanicalConfig(raw: unknown): Required<HeroBotanicalConfig> {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return {
    backdropShape: pickAllowed(obj.backdropShape, VALID_BOTANICAL_SHAPE, DEFAULT_HERO_BOTANICAL.backdropShape),
    backdropColor: pickAllowed(obj.backdropColor, VALID_BOTANICAL_COLOR, DEFAULT_HERO_BOTANICAL.backdropColor),
    density: pickAllowed(obj.density, VALID_BOTANICAL_DENSITY, DEFAULT_HERO_BOTANICAL.density),
    showDecorations: typeof obj.showDecorations === 'boolean' ? obj.showDecorations : DEFAULT_HERO_BOTANICAL.showDecorations,
    showDewAccents: typeof obj.showDewAccents === 'boolean' ? obj.showDewAccents : DEFAULT_HERO_BOTANICAL.showDewAccents,
    showShadow: typeof obj.showShadow === 'boolean' ? obj.showShadow : DEFAULT_HERO_BOTANICAL.showShadow,
    shadowIntensity: pickAllowed(obj.shadowIntensity, VALID_BOTANICAL_SHADOW, DEFAULT_HERO_BOTANICAL.shadowIntensity),
    productScale: clampScalePercent(obj.productScale, 75, 125, DEFAULT_HERO_BOTANICAL.productScale),
    showInfoRail: typeof obj.showInfoRail === 'boolean' ? obj.showInfoRail : DEFAULT_HERO_BOTANICAL.showInfoRail,
  };
}

export function resolveBentoConfig(raw: unknown): Required<HeroBentoConfig> {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return {
    layout: pickAllowed(obj.layout, VALID_BENTO_LAYOUT, DEFAULT_HERO_BENTO.layout),
    imageShape: pickAllowed(obj.imageShape, VALID_BENTO_IMAGE_SHAPE, DEFAULT_HERO_BENTO.imageShape),
    showShapes: typeof obj.showShapes === 'boolean' ? obj.showShapes : DEFAULT_HERO_BENTO.showShapes,
    shapeStyle: pickAllowed(obj.shapeStyle, VALID_BENTO_SHAPE_STYLE, DEFAULT_HERO_BENTO.shapeStyle),
    shapeColor: pickAllowed(obj.shapeColor, VALID_BENTO_SHAPE_COLOR, DEFAULT_HERO_BENTO.shapeColor),
    spacing: pickAllowed(obj.spacing, VALID_BENTO_SPACING, DEFAULT_HERO_BENTO.spacing),
    overlap: pickAllowed(obj.overlap, VALID_BENTO_OVERLAP, DEFAULT_HERO_BENTO.overlap),
    mobileOrder: pickAllowed(obj.mobileOrder, VALID_BENTO_MOBILE_ORDER, DEFAULT_HERO_BENTO.mobileOrder),
    copyWidth: pickAllowed(obj.copyWidth, VALID_WIDTH, DEFAULT_HERO_BENTO.copyWidth),
    showHighlights: typeof obj.showHighlights === 'boolean' ? obj.showHighlights : DEFAULT_HERO_BENTO.showHighlights,
  };
}

export function sanitizeHeroInfoItems(raw: unknown): HeroInfoItem[] {
  const list = Array.isArray(raw) ? raw : raw && typeof raw === 'object' ? Object.values(raw) : [];
  const out: HeroInfoItem[] = [];
  for (const entry of list) {
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as Record<string, unknown>;
    const label = cleanPlainText(obj.label, 40);
    const value = cleanPlainText(obj.value, 64);
    if (!label || !value) continue;
    out.push({ label, value });
    if (out.length >= 3) break;
  }
  return out;
}

export function sanitizeHeroHighlights(raw: unknown): HeroHighlightItem[] {
  const list = Array.isArray(raw) ? raw : raw && typeof raw === 'object' ? Object.values(raw) : [];
  const out: HeroHighlightItem[] = [];
  for (const entry of list) {
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as Record<string, unknown>;
    const label = cleanPlainText(obj.label, 36);
    const value = cleanPlainText(obj.value, 48);
    const description = cleanPlainText(obj.description, 80);
    if (!label && !value) continue;
    out.push({
      label,
      value,
      ...(description ? { description } : {}),
    });
    if (out.length >= 3) break;
  }
  return out;
}

function pickAllowed<T extends string>(val: unknown, set: Set<T>, fallback: T): T {
  return typeof val === 'string' && set.has(val as T) ? (val as T) : fallback;
}

function pickOptionalAllowed<T extends string>(val: unknown, set: Set<T>): T | undefined {
  return typeof val === 'string' && set.has(val as T) ? (val as T) : undefined;
}

export function resolveHeroCtaVariant(
  raw: unknown,
  fallback: HeroCtaVariant = 'filled'
): HeroCtaVariant {
  return pickAllowed(raw, VALID_CTA_VARIANT, fallback);
}

export function resolveHeroCtaColor(
  raw: unknown,
  fallback: HeroCtaColor = 'deep-rose'
): HeroCtaColor {
  return pickAllowed(raw, VALID_CTA_COLOR, fallback);
}

export function isValidHeroCtaHref(rawHref: unknown): boolean {
  if (rawHref === undefined || rawHref === null) return true;
  if (typeof rawHref !== 'string') return false;
  const trimmed = rawHref.trim();
  if (!trimmed) return true;
  if (/[<>'"`]/.test(trimmed) || /[\u0000-\u001f\u007f]/.test(trimmed)) return false;
  if (trimmed.startsWith('//')) return false;
  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('file:')
  ) {
    return false;
  }
  if (trimmed.startsWith('/') || trimmed.startsWith('#')) return true;
  if (lower.startsWith('https://') || lower.startsWith('http://')) {
    try {
      const parsed = new URL(trimmed);
      return (parsed.protocol === 'https:' || parsed.protocol === 'http:') && Boolean(parsed.hostname);
    } catch {
      return false;
    }
  }
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) return false;
  return true;
}

export function resolveHeroTemplate(raw: unknown): HeroTemplateId {
  if (typeof raw === 'string' && HERO_TEMPLATE_SET.has(raw.trim())) {
    return raw.trim() as HeroTemplateId;
  }
  return DEFAULT_HERO_TEMPLATE;
}

export function resolveOptionalHeroTemplate(raw: unknown): HeroTemplateId | undefined {
  if (typeof raw === 'string' && HERO_TEMPLATE_SET.has(raw.trim())) {
    return raw.trim() as HeroTemplateId;
  }
  return undefined;
}

export function resolveEffectiveSlideTemplate(
  slide: Pick<HeroSlide, 'customTemplate'> | null | undefined,
  globalTemplate: unknown
): HeroTemplateId {
  const override = slide?.customTemplate ? resolveOptionalHeroTemplate(slide.customTemplate) : undefined;
  return override || resolveHeroTemplate(globalTemplate);
}

export function getHeroTemplateDefinition(raw: unknown): HeroTemplateDefinition {
  const id = resolveHeroTemplate(raw);
  return HERO_TEMPLATES.find((tpl) => tpl.id === id) || HERO_TEMPLATES[0];
}

export function resolveHeroMobileTemplate(raw: unknown): HeroMobileTemplateId {
  if (typeof raw === 'string' && HERO_MOBILE_TEMPLATE_SET.has(raw.trim())) {
    return raw.trim() as HeroMobileTemplateId;
  }
  return DEFAULT_HERO_MOBILE_TEMPLATE;
}

export function resolveOptionalHeroMobileTemplate(raw: unknown): HeroMobileTemplateId | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed || trimmed === 'auto') return undefined;
  return HERO_MOBILE_TEMPLATE_SET.has(trimmed) ? (trimmed as HeroMobileTemplateId) : undefined;
}

export function getHeroMobileTemplateDefinition(raw: unknown): HeroMobileTemplateDefinition {
  const id = resolveHeroMobileTemplate(raw);
  return HERO_MOBILE_TEMPLATES.find((tpl) => tpl.id === id) || HERO_MOBILE_TEMPLATES[0];
}

export function resolveEffectiveMobileTemplate(
  slide: Pick<HeroSlide, 'customMobileTemplate'> | null | undefined,
  globalMobileTemplate: unknown
): HeroMobileTemplateId {
  const override = slide?.customMobileTemplate
    ? resolveOptionalHeroMobileTemplate(slide.customMobileTemplate)
    : undefined;
  return override || resolveHeroMobileTemplate(globalMobileTemplate);
}

export function resolveMobilePresentation(
  raw: unknown,
  mobileTemplate?: HeroMobileTemplateId
): Required<Omit<HeroMobilePresentationConfig, 'showPrimaryCta' | 'showSecondaryCta'>> & {
  showPrimaryCta?: boolean;
  showSecondaryCta?: boolean;
} {
  const def = getHeroMobileTemplateDefinition(mobileTemplate);
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const showPrimaryCta =
    typeof obj.showPrimaryCta === 'boolean' ? obj.showPrimaryCta : undefined;
  const showSecondaryCta =
    typeof obj.showSecondaryCta === 'boolean' ? obj.showSecondaryCta : undefined;

  return {
    density: pickAllowed(obj.density, VALID_MOBILE_DENSITY, def.defaultDensity),
    objectFit: pickAllowed(obj.objectFit, VALID_FIT, def.defaultFit),
    imageZoom: pickAllowed(obj.imageZoom, VALID_ZOOM, 'none'),
    imageHeight: pickAllowed(obj.imageHeight, VALID_MOBILE_HEIGHT, def.defaultHeight),
    imagePosition: pickAllowed(obj.imagePosition, VALID_MOBILE_IMG_POS, 'center'),
    showDescription:
      typeof obj.showDescription === 'boolean' ? obj.showDescription : def.defaultShowDescription,
    showBadge: typeof obj.showBadge === 'boolean' ? obj.showBadge : def.defaultShowBadge,
    showDecorations:
      typeof obj.showDecorations === 'boolean' ? obj.showDecorations : def.defaultShowDecorations,
    ...(showPrimaryCta !== undefined ? { showPrimaryCta } : {}),
    ...(showSecondaryCta !== undefined ? { showSecondaryCta } : {}),
    ctaLayout: pickAllowed(obj.ctaLayout, VALID_MOBILE_CTA_LAYOUT, def.defaultCtaLayout),
    ctaAlign: pickAllowed(obj.ctaAlign, VALID_TEXT_ALIGN, def.defaultCtaAlign),
    showCarouselArrows:
      typeof obj.showCarouselArrows === 'boolean' ? obj.showCarouselArrows : def.defaultShowArrows,
    showCarouselDots:
      typeof obj.showCarouselDots === 'boolean' ? obj.showCarouselDots : def.defaultShowDots,
  };
}

function resolveResponsiveOverride(raw: unknown): HeroResponsiveOverride | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  const out: HeroResponsiveOverride = {};
  const copyPosition = pickOptionalAllowed(obj.copyPosition, VALID_COPY_POS);
  const textAlign = pickOptionalAllowed(obj.textAlign, VALID_TEXT_ALIGN);
  const headingSize = pickOptionalAllowed(obj.headingSize, VALID_H_SIZE);
  const contentWidth = pickOptionalAllowed(obj.contentWidth, VALID_WIDTH);
  const imageFocalPoint = pickOptionalAllowed(obj.imageFocalPoint, VALID_FOCAL);
  const stackOrder = pickOptionalAllowed(obj.stackOrder, VALID_STACK_ORDER);
  const paddingPreset = pickOptionalAllowed(obj.paddingPreset, VALID_PADDING);
  if (copyPosition) out.copyPosition = copyPosition;
  if (textAlign) out.textAlign = textAlign;
  if (headingSize) out.headingSize = headingSize;
  if (contentWidth) out.contentWidth = contentWidth;
  if (imageFocalPoint) out.imageFocalPoint = imageFocalPoint;
  if (stackOrder) out.stackOrder = stackOrder;
  if (paddingPreset) out.paddingPreset = paddingPreset;
  return Object.keys(out).length > 0 ? out : undefined;
}

export function resolveHeroPresentation(
  raw: unknown,
  template?: HeroTemplateId
): Omit<Required<HeroPresentationConfig>, 'responsive' | 'botanical' | 'bento'> & {
  responsive?: HeroResponsiveConfig;
  botanical?: HeroBotanicalConfig;
  bento?: HeroBentoConfig;
} {
  const tpl = resolveHeroTemplate(template);
  const def = getHeroTemplateDefinition(tpl);
  const defaultAlign: HeroTextAlign = tpl === 'centered-spotlight' ? 'center' : 'start';
  const defaultCopyPos: HeroCopyPosition = tpl === 'full-bleed' ? 'end' : 'start';
  const defaultVerticalPos: HeroVerticalPos =
    tpl === 'full-bleed' || tpl === 'cinematic-bottom-caption' || tpl === 'floating-card'
      ? 'bottom'
      : 'center';
  const defaultWidth: HeroContentWidth =
    tpl === 'centered-spotlight' || tpl === 'typography-first' ? 'wide' : 'standard';
  const defaultFit: HeroObjectFit = def.prefersContain ? 'contain' : 'cover';
  const defaultRatio: HeroVisualRatio = tpl === 'asymmetric-magazine' ? 'visual-heavy' : 'balanced';
  const defaultTextColor: HeroTextColorPreset =
    tpl === 'full-bleed' || tpl === 'cinematic-bottom-caption' ? 'light' : 'auto';
  const defaultRadius: HeroRadiusPreset =
    tpl === 'full-bleed' || tpl === 'cinematic-bottom-caption' ? 'none' : 'md';
  const defaultShadow: HeroShadowPreset =
    tpl === 'brand-frame' ? 'framed' : tpl === 'centered-spotlight' ? 'elevated' : 'none';
  const defaultOverlayPos: HeroOverlayPos = tpl === 'cinematic-bottom-caption' ? 'bottom' : 'full';
  const defaultBg: HeroBgPreset =
    tpl === 'product-stage'
      ? 'soft-blush'
      : tpl === 'brand-frame' || tpl === 'premium-bento-campaign'
        ? 'pure-white'
        : 'editorial';

  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const rawResp = obj.responsive && typeof obj.responsive === 'object' ? (obj.responsive as Record<string, unknown>) : null;
  const mobileOv = rawResp ? resolveResponsiveOverride(rawResp.mobile) : undefined;
  const tabletOv = rawResp ? resolveResponsiveOverride(rawResp.tablet) : undefined;
  const desktopOv = rawResp ? resolveResponsiveOverride(rawResp.desktop) : undefined;
  const responsive: HeroResponsiveConfig | undefined =
    mobileOv || tabletOv || desktopOv
      ? {
          ...(mobileOv ? { mobile: mobileOv } : {}),
          ...(tabletOv ? { tablet: tabletOv } : {}),
          ...(desktopOv ? { desktop: desktopOv } : {}),
        }
      : undefined;

  const botanical: HeroBotanicalConfig | undefined =
    obj.botanical && typeof obj.botanical === 'object'
      ? resolveBotanicalConfig(obj.botanical)
      : tpl === 'botanical-product-editorial'
        ? resolveBotanicalConfig(undefined)
        : undefined;
  const bento: HeroBentoConfig | undefined =
    obj.bento && typeof obj.bento === 'object'
      ? resolveBentoConfig(obj.bento)
      : tpl === 'premium-bento-campaign'
        ? resolveBentoConfig(undefined)
        : undefined;

  return {
    textAlign: pickAllowed(obj.textAlign, VALID_TEXT_ALIGN, defaultAlign),
    copyPosition: pickAllowed(obj.copyPosition, VALID_COPY_POS, defaultCopyPos),
    verticalPos: pickAllowed(obj.verticalPos, VALID_VERTICAL_POS, defaultVerticalPos),
    imageFocalPoint: pickAllowed(obj.imageFocalPoint, VALID_FOCAL, 'center'),
    overlayIntensity: pickAllowed(obj.overlayIntensity, VALID_OVERLAY, 'medium'),
    overlayPos: pickAllowed(obj.overlayPos, VALID_OVERLAY_POS, defaultOverlayPos),
    contentWidth: pickAllowed(obj.contentWidth, VALID_WIDTH, defaultWidth),
    gapPreset: pickAllowed(obj.gapPreset, VALID_GAP, 'normal'),
    paddingPreset: pickAllowed(obj.paddingPreset, VALID_PADDING, 'normal'),
    direction: pickAllowed(obj.direction, VALID_DIR, 'normal'),
    visualRatio: pickAllowed(obj.visualRatio, VALID_RATIO, defaultRatio),
    objectFit: pickAllowed(obj.objectFit, VALID_FIT, defaultFit),
    imageZoom: pickAllowed(obj.imageZoom, VALID_ZOOM, 'none'),
    headingSize: pickAllowed(obj.headingSize, VALID_H_SIZE, tpl === 'typography-first' || tpl === 'botanical-product-editorial' ? 'xl' : 'md'),
    subtitleSize: pickAllowed(obj.subtitleSize, VALID_S_SIZE, 'md'),
    headingWeight: pickAllowed(obj.headingWeight, VALID_H_WEIGHT, tpl === 'premium-bento-campaign' ? '800' : '700'),
    bgPreset: pickAllowed(obj.bgPreset, VALID_BG, defaultBg),
    bgGradient: pickAllowed(obj.bgGradient, VALID_GRAD, 'none'),
    textColor: pickAllowed(obj.textColor, VALID_COLOR, defaultTextColor),
    radiusPreset: pickAllowed(obj.radiusPreset, VALID_RADIUS, defaultRadius),
    shadowPreset: pickAllowed(obj.shadowPreset, VALID_SHADOW, defaultShadow),
    ...(responsive ? { responsive } : {}),
    ...(botanical ? { botanical } : {}),
    ...(bento ? { bento } : {}),
  };
}

export function resolveHeroCarousel(raw: unknown): HeroCarouselConfig {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_HERO_CAROUSEL };
  }
  const obj = raw as Record<string, unknown>;
  const rawDur = Number(obj.defaultDuration);
  const defaultDuration =
    Number.isFinite(rawDur) && rawDur >= 2 && rawDur <= 60
      ? Math.round(rawDur)
      : DEFAULT_HERO_CAROUSEL.defaultDuration;

  return {
    transition: obj.transition === 'slide' ? 'slide' : 'fade',
    autoplay: typeof obj.autoplay === 'boolean' ? obj.autoplay : DEFAULT_HERO_CAROUSEL.autoplay,
    showArrows: typeof obj.showArrows === 'boolean' ? obj.showArrows : DEFAULT_HERO_CAROUSEL.showArrows,
    showDots: typeof obj.showDots === 'boolean' ? obj.showDots : DEFAULT_HERO_CAROUSEL.showDots,
    pauseOnHover:
      typeof obj.pauseOnHover === 'boolean' ? obj.pauseOnHover : DEFAULT_HERO_CAROUSEL.pauseOnHover,
    pauseOnFocus:
      typeof obj.pauseOnFocus === 'boolean' ? obj.pauseOnFocus : DEFAULT_HERO_CAROUSEL.pauseOnFocus,
    keyboardNav:
      typeof obj.keyboardNav === 'boolean' ? obj.keyboardNav : DEFAULT_HERO_CAROUSEL.keyboardNav,
    defaultDuration,
  };
}

export function getHeroFocalPointCss(focalPoint: HeroImageFocalPoint = 'center'): string {
  switch (focalPoint) {
    case 'top':
      return '50% 18%';
    case 'bottom':
      return '50% 82%';
    case 'left':
      return '22% 50%';
    case 'right':
      return '78% 50%';
    default:
      return '50% 50%';
  }
}

export function getHeroOverlayCss(intensity: HeroOverlayIntensity = 'medium'): string {
  switch (intensity) {
    case 'light':
      return '0.42';
    case 'strong':
      return '0.78';
    default:
      return '0.62';
  }
}

export function getHeroContentWidthCss(width: HeroContentWidth = 'standard'): string {
  switch (width) {
    case 'narrow':
      return '480px';
    case 'wide':
      return '820px';
    default:
      return '640px';
  }
}

export function getHeroZoomScaleCss(zoom: HeroZoomPreset = 'none'): string {
  switch (zoom) {
    case 'subtle':
      return '1.05';
    case 'medium':
      return '1.12';
    default:
      return '1';
  }
}

export function clampFocalPercent(raw: unknown): number | undefined {
  if (raw === '' || raw === null || raw === undefined) return undefined;
  const num = Number(raw);
  if (!Number.isFinite(num)) return undefined;
  return Math.max(0, Math.min(100, Math.round(num)));
}

export function buildHeroStyleVars(
  pres: ReturnType<typeof resolveHeroPresentation>,
  firstSlide?: Partial<ResolvedHeroSlide>
): string {
  const baseFocal =
    typeof firstSlide?.focalPointX === 'number' && typeof firstSlide?.focalPointY === 'number'
      ? `${firstSlide.focalPointX}% ${firstSlide.focalPointY}%`
      : getHeroFocalPointCss(pres.imageFocalPoint);
  const mobFocal =
    typeof firstSlide?.mobileFocalPointX === 'number' && typeof firstSlide?.mobileFocalPointY === 'number'
      ? `${firstSlide.mobileFocalPointX}% ${firstSlide.mobileFocalPointY}%`
      : pres.responsive?.mobile?.imageFocalPoint
        ? getHeroFocalPointCss(pres.responsive.mobile.imageFocalPoint)
        : baseFocal;
  const tabFocal = pres.responsive?.tablet?.imageFocalPoint
    ? getHeroFocalPointCss(pres.responsive.tablet.imageFocalPoint)
    : baseFocal;
  const deskFocal = pres.responsive?.desktop?.imageFocalPoint
    ? getHeroFocalPointCss(pres.responsive.desktop.imageFocalPoint)
    : baseFocal;

  const vars: string[] = [
    `--dandy-hero-focal:${baseFocal}`,
    `--dandy-hero-focal-m:${mobFocal}`,
    `--dandy-hero-focal-t:${tabFocal}`,
    `--dandy-hero-focal-d:${deskFocal}`,
    `--dandy-hero-overlay:${getHeroOverlayCss(pres.overlayIntensity)}`,
    `--dandy-hero-content-max-w:${getHeroContentWidthCss(pres.contentWidth)}`,
    `--dandy-hero-zoom:${getHeroZoomScaleCss(firstSlide?.zoom || pres.imageZoom)}`,
  ];
  if (pres.responsive?.mobile?.contentWidth) {
    vars.push(`--dandy-hero-content-max-w-m:${getHeroContentWidthCss(pres.responsive.mobile.contentWidth)}`);
  }
  if (pres.responsive?.tablet?.contentWidth) {
    vars.push(`--dandy-hero-content-max-w-t:${getHeroContentWidthCss(pres.responsive.tablet.contentWidth)}`);
  }
  if (pres.responsive?.desktop?.contentWidth) {
    vars.push(`--dandy-hero-content-max-w-d:${getHeroContentWidthCss(pres.responsive.desktop.contentWidth)}`);
  }
  const bot = resolveBotanicalConfig(pres.botanical);
  vars.push(`--dandy-botanical-scale:${(bot.productScale / 100).toFixed(2)}`);
  const ben = resolveBentoConfig(pres.bento);
  vars.push(`--dandy-bento-copy-w:${getHeroContentWidthCss(ben.copyWidth)}`);
  return `${vars.join(';')};`;
}

export interface HeroSlide {
  desktopImage?: string;
  mobileImage?: string;
  image?: string;
  duration?: number;
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  badge?: string;
  buttonText?: string;
  link?: string;
  showPrimaryCta?: boolean;
  primaryCtaVariant?: HeroCtaVariant;
  primaryCtaColor?: HeroCtaColor;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
  showSecondaryCta?: boolean;
  secondaryCtaVariant?: HeroCtaVariant;
  secondaryCtaColor?: HeroCtaColor;
  alt?: string;
  hidden?: boolean;
  customTemplate?: HeroTemplateId;
  customMobileTemplate?: HeroMobileTemplateId;
  mobileTitle?: string;
  mobileSubtitle?: string;
  mobileEyebrow?: string;
  collageImage2?: string;
  collageImage3?: string;
  collageImage2Alt?: string;
  collageImage3Alt?: string;
  collageImage2Fit?: HeroObjectFit;
  collageImage3Fit?: HeroObjectFit;
  collageImage2FocalX?: number;
  collageImage2FocalY?: number;
  collageImage3FocalX?: number;
  collageImage3FocalY?: number;
  collageImage2Scale?: number;
  collageImage3Scale?: number;
  infoItems?: HeroInfoItem[];
  highlights?: HeroHighlightItem[];
  focalPointX?: number;
  focalPointY?: number;
  mobileFocalPointX?: number;
  mobileFocalPointY?: number;
  zoom?: HeroZoomPreset;
  objectFit?: HeroObjectFit;
}

export interface HeroMetaConfig {
  kicker?: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
}

export interface SectionHeaderConfig {
  kicker?: string;
  title?: string;
  ctaLabel?: string;
  ctaHref?: string;
}

export interface BlogSectionConfig {
  kicker?: string;
  title?: string;
  viewAllLabel?: string;
  limit?: number;
}

export interface DynamicSection {
  id: string;
  order?: number;
  visible?: boolean;
  title?: string;
  subtitle?: string;
  type?: 'manual' | 'bestsellers' | 'offers' | 'newArrivals' | 'all' | string;
  manualProducts?: Record<string, boolean>;
  limit?: number;
  viewAllLabel?: string;
  viewAllHref?: string;
}

export interface TrustItem {
  icon?: string;
  title?: string;
  desc?: string;
}

export interface ReviewItem {
  author?: string;
  text?: string;
  image?: string;
}

export interface StudioCategoryItem {
  id?: string;
  name?: string;
  tagline?: string;
  description?: string;
  count?: string;
  visible?: boolean;
  order?: number;
  layoutVariant?: 'auto' | 'wide' | 'large' | 'tall' | 'small';
  desktopImage?: string;
  mobileImage?: string;
  image?: string;
}

export interface PromoBannerConfig {
  eyebrow?: string;
  title?: string;
  desc?: string;
  ctaText?: string;
  ctaLink?: string;
  image?: string;
}

export interface CustomSectionItem {
  id?: string;
  title?: string;
  desc?: string;
  q?: string;
  a?: string;
  image?: string;
  link?: string;
  icon?: string;
}

export interface CustomSection {
  id: string;
  type: 'products' | 'banner' | 'trust' | 'story' | 'faq' | 'video' | 'gallery';
  title?: string;
  subtitle?: string;
  content?: string;
  author?: string;
  videoUrl?: string;
  poster?: string;
  eyebrow?: string;
  desc?: string;
  ctaText?: string;
  ctaLink?: string;
  image?: string;
  productSource?: 'all' | 'offers' | 'bestsellers' | 'manual' | 'newArrivals';
  manualProducts?: Record<string, boolean>;
  limit?: number;
  linkText?: string;
  linkUrl?: string;
  items?: CustomSectionItem[];
}

export interface HomepageStudioState {
  hero: HeroSlide[];
  heroMeta?: HeroMetaConfig;
  heroTemplate?: HeroTemplateId;
  heroPresentation?: HeroPresentationConfig;
  heroCarousel?: HeroCarouselConfig;
  mobileHeroTemplate?: HeroMobileTemplateId;
  mobilePresentation?: HeroMobilePresentationConfig;
  previewSlideIndex?: number;
  sections: DynamicSection[];
  trust: {
    item1?: TrustItem;
    item2?: TrustItem;
    item3?: TrustItem;
    item4?: TrustItem;
  };
  trustSection?: SectionHeaderConfig;
  categoriesSection?: SectionHeaderConfig;
  blogSection?: BlogSectionConfig;
  reviewsSection?: SectionHeaderConfig;
  reviews: ReviewItem[];
  categories: Record<string, StudioCategoryItem>;
  promoBanner?: PromoBannerConfig;
  customSections?: CustomSection[];
  sectionOrder?: string[];
  sectionsVisibility?: Record<string, boolean>;
  enOverlay?: HomepageStudioLocalizedOverlay;
  siteBranding?: SiteBrandingLogoConfig;
}

export const DEFAULT_SECTION_ORDER: readonly string[] = [
  'hero',
  'trust',
  'offers',
  'categories',
  'promo',
  'newArrivals',
  'blog',
  'reviews',
];

export const DEFAULT_HERO_SLIDE = {
  title: 'عناية طبيعية متوازنة لبشرة أكثر إشراقاً وشعر أكثر قوة',
  subtitle:
    'تركيبات صيدلانية لطيفة محضّرة من الزيوت النباتية والزبدات المغذية والفيتامينات، مصممة بعناية لتمنحكِ روتين عناية يومياً موثوقاً وخالياً من الإضافات القاسية.',
  buttonText: 'تسوقي الآن',
  link: '/all-products',
  desktopImage: '/assets/images/hero/hero-1.jpg',
  mobileImage: '/assets/images/hero/hero-1.jpg',
  durationSeconds: 5,
};

export const DEFAULT_PROMO_BANNER = {
  eyebrow: 'قصتنا وفلسفة التصنيع',
  title: 'تركيبات صيدلانية متطورة تجمع بين نقاء الطبيعة والفاعلية العلمية',
  desc: 'تأسست DANDY برؤية صيدلانية متخصصة في علم تصنيع مستحضرات التجميل، لتقديم منتجات للعناية بالبشرة والشعر والجسم تعتمد على الاختيار الدقيق للزيوت النباتية والزبدات المغذية والفيتامينات، بتركيبات متوازنة خالية من الإضافات الكيميائية القاسية.',
  ctaText: 'اكتشفي المجموعة',
  ctaLink: '/all-products',
  image: '/assets/images/index-products/product-2.jpg',
};

export const DEFAULT_TRUST_ITEMS: readonly {
  iconName: DandyIconName;
  title: string;
  desc: string;
}[] = [
  {
    iconName: 'leaf',
    title: 'تركيبات نباتية لطيفة',
    desc: 'زيوت نباتية وزبدات مغذية مختارة بعناية للاستخدام اليومي.',
  },
  {
    iconName: 'truck',
    title: 'توصيل لجميع المحافظات',
    desc: 'شحن منظم وموثوق لباب المنزل في القاهرة والمحافظات.',
  },
  {
    iconName: 'shield-check',
    title: 'جودة صيدلانية موثوقة',
    desc: 'تركيبات متوازنة خالية من الإضافات القاسية ومجربة.',
  },
];

export const DEFAULT_HERO_SLIDE_EN = {
  title: 'Balanced Botanical Care for Radiant Skin & Stronger Hair',
  subtitle:
    'Gentle pharmacist-formulated botanical blends enriched with plant oils, nourishing butters, and vitamins for a trusted daily ritual free from harsh additives.',
  buttonText: 'Shop Now',
  link: '/en/all-products',
  desktopImage: '/assets/images/hero/hero-1.jpg',
  mobileImage: '/assets/images/hero/hero-1.jpg',
  durationSeconds: 5,
};

export const DEFAULT_PROMO_BANNER_EN = {
  eyebrow: 'Our Story & Formulation Philosophy',
  title: 'Pharmacist-Crafted Formulas Blending Botanical Purity with Proven Care',
  desc: 'Founded with specialized pharmaceutical formulation expertise, DANDY offers thoughtfully balanced skincare, haircare, body care, and fragrance essentials powered by pure plant oils, rich butters, and vitamins—free from harsh chemicals.',
  ctaText: 'Explore the Collection',
  ctaLink: '/en/all-products',
  image: '/assets/images/index-products/product-2.jpg',
};

export const DEFAULT_TRUST_ITEMS_EN: readonly {
  iconName: DandyIconName;
  title: string;
  desc: string;
}[] = [
  {
    iconName: 'leaf',
    title: 'Gentle Botanical Formulas',
    desc: 'Carefully selected plant oils and nourishing butters for daily care.',
  },
  {
    iconName: 'truck',
    title: 'Nationwide Delivery',
    desc: 'Organized door-to-door shipping across Cairo and all governorates.',
  },
  {
    iconName: 'shield-check',
    title: 'Trusted Pharmacist Quality',
    desc: 'Balanced formulas free from harsh additives and thoughtfully tested.',
  },
];

export interface ResolvedHeroSlide {
  index: number;
  desktopImage: string;
  mobileImage: string;
  title: string;
  subtitle: string;
  eyebrow?: string;
  badge?: string;
  buttonText: string;
  link: string;
  showPrimaryCta?: boolean;
  primaryCtaVariant?: HeroCtaVariant;
  primaryCtaColor?: HeroCtaColor;
  primaryCtaVisible?: boolean;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
  showSecondaryCta?: boolean;
  secondaryCtaVariant?: HeroCtaVariant;
  secondaryCtaColor?: HeroCtaColor;
  secondaryCtaVisible?: boolean;
  alt?: string;
  hidden?: boolean;
  customTemplate?: HeroTemplateId;
  customMobileTemplate?: HeroMobileTemplateId;
  mobileTitle?: string;
  mobileSubtitle?: string;
  mobileEyebrow?: string;
  collageImage2?: string;
  collageImage3?: string;
  collageImage2Alt?: string;
  collageImage3Alt?: string;
  collageImage2Fit?: HeroObjectFit;
  collageImage3Fit?: HeroObjectFit;
  collageImage2FocalX?: number;
  collageImage2FocalY?: number;
  collageImage3FocalX?: number;
  collageImage3FocalY?: number;
  collageImage2Scale?: number;
  collageImage3Scale?: number;
  infoItems?: HeroInfoItem[];
  highlights?: HeroHighlightItem[];
  focalPointX?: number;
  focalPointY?: number;
  mobileFocalPointX?: number;
  mobileFocalPointY?: number;
  zoom?: HeroZoomPreset;
  objectFit?: HeroObjectFit;
  durationSeconds: number;
  hasCustomCopy: boolean;
}

export interface ResolvedTrustItem {
  iconName: DandyIconName;
  title: string;
  desc: string;
}

export interface ResolvedCategoryCard {
  key: string;
  slug: string | null;
  href: string;
  name: string;
  englishName: string;
  tagline: string;
  count: string;
  description: string;
  layoutVariant: 'auto' | 'wide' | 'large' | 'tall' | 'small';
  desktopImage: string;
  mobileImage: string;
}

export interface ResolvedDynamicProductSection {
  sectionKey: 'offers' | 'newArrivals';
  id: string;
  type: 'offers' | 'bestsellers' | 'manual' | 'newArrivals' | 'all';
  title: string;
  subtitle: string;
  visible: boolean;
  manualProducts: Record<string, boolean>;
  limit: number;
  viewAllHref: string;
  viewAllLabel: string;
}

export interface OrderedHomepageEntry {
  id: string;
  kind: 'builtin' | 'custom' | 'pink-friday';
  visible: boolean;
  customSection?: CustomSection;
}

export type ResolvedVideoMedia =
  | { kind: 'youtube'; embedUrl: string; poster: string }
  | { kind: 'vimeo'; embedUrl: string; poster: string }
  | { kind: 'video'; src: string; poster: string }
  | { kind: 'invalid'; poster: string };

/**
 * Sanitizes external and relative asset URLs while eliminating fragile/unsafe URLs.
 */
export function sanitizeMediaUrl(rawUrl: unknown, fallback = ''): string {
  if (typeof rawUrl !== 'string') return fallback;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed === 'undefined' || trimmed === 'null') return fallback;
  if (trimmed.includes('images.unsplash.com')) return fallback;
  const lower = trimmed.toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('data:text/html')) {
    return fallback;
  }
  return trimmed;
}

/**
 * Sanitizes navigation target URLs for CTAs and gallery links.
 */
export function sanitizeNavHref(rawHref: unknown, fallback = '/all-products'): string {
  if (typeof rawHref !== 'string') return fallback;
  const trimmed = rawHref.trim();
  if (!trimmed) return fallback;
  const lower = trimmed.toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('data:') || lower.startsWith('vbscript:')) {
    return fallback;
  }
  if (
    trimmed.startsWith('/') ||
    trimmed.startsWith('#') ||
    lower.startsWith('https://') ||
    lower.startsWith('http://')
  ) {
    return trimmed;
  }
  return `/${trimmed.replace(/^\/+/, '')}`;
}

export function localizeInternalStoreHref(rawHref: string, locale: Locale): string {
  if (locale !== 'en') return rawHref;
  if (!rawHref.startsWith('/')) return rawHref;
  const lower = rawHref.toLowerCase();
  if (
    lower.startsWith('/en/') ||
    lower === '/en' ||
    lower.startsWith('/dashboard') ||
    lower.startsWith('/login') ||
    lower.startsWith('/api/')
  ) {
    return rawHref;
  }
  const [pathPart, hashPart] = rawHref.split('#');
  const [pathname, searchPart] = pathPart.split('?');
  const canonicalPath = pathname.toLowerCase() === '/offers' ? '/special-offers' : pathname;
  const localizedPath = buildLocalizedPath(canonicalPath || '/', 'en');
  return `${localizedPath}${searchPart ? `?${searchPart}` : ''}${hashPart ? `#${hashPart}` : ''}`;
}

/**
 * Maps legacy Studio FontAwesome tokens (e.g. `fas fa-seedling`, `fa-truck-fast`)
 * cleanly onto the unified Lucide SVG icon registry without FontAwesome dependencies.
 */
export function mapStudioIconToLucide(rawIcon?: string): DandyIconName {
  const token = (rawIcon || '').toLowerCase();
  if (!token) return 'sparkles';
  if (token.includes('leaf') || token.includes('seedling') || token.includes('spa')) return 'leaf';
  if (token.includes('truck') || token.includes('shipping')) return 'truck';
  if (token.includes('shield') || token.includes('award') || token.includes('medal') || token.includes('lock')) {
    return 'shield-check';
  }
  if (token.includes('heart') || token.includes('hand-holding')) return 'heart';
  if (token.includes('star') || token.includes('thumbs')) return 'star';
  if (token.includes('undo') || token.includes('rotate') || token.includes('sync')) return 'rotate-ccw';
  if (token.includes('tag') || token.includes('percent')) return 'tag';
  if (token.includes('gift')) return 'gift';
  if (token.includes('clock')) return 'clock';
  if (token.includes('box') || token.includes('package')) return 'package-check';
  if (token.includes('check')) return 'check-circle';
  if (token.includes('phone')) return 'phone';
  if (token.includes('comment') || token.includes('whatsapp') || token.includes('message')) {
    return 'message-circle';
  }
  return 'sparkles';
}

/**
 * Resolves Hero slides cleanly, falling back to grounded Botanical Editorial copy
 * when RTDB slides contain only imagery (empty strings) while applying custom text
 * immediately when set in the Admin Studio.
 */
export function resolveHeroSlides(
  rawHero?: HeroSlide[] | Record<string, HeroSlide>,
  locale: Locale = 'ar',
  options?: { includeHidden?: boolean }
): ResolvedHeroSlide[] {
  const defaultSlide = locale === 'en' ? DEFAULT_HERO_SLIDE_EN : DEFAULT_HERO_SLIDE;
  const list: HeroSlide[] = Array.isArray(rawHero)
    ? rawHero
    : rawHero && typeof rawHero === 'object'
      ? Object.values(rawHero)
      : [];

  if (list.length === 0) {
    return [{ index: 0, ...defaultSlide, hasCustomCopy: false }];
  }

  const includeHidden = Boolean(options?.includeHidden);
  const normalized: ResolvedHeroSlide[] = [];
  list.forEach((slide, idx) => {
    if (!slide || typeof slide !== 'object') return;
    const isHidden = slide.hidden === true;
    if (isHidden && !includeHidden) return;

    const desktop = sanitizeMediaUrl(
      slide.desktopImage || slide.image || slide.mobileImage,
      defaultSlide.desktopImage
    );
    const mobile = sanitizeMediaUrl(
      slide.mobileImage || slide.desktopImage || slide.image,
      desktop || defaultSlide.mobileImage
    );
    const titleTrimmed = typeof slide.title === 'string' ? slide.title.trim() : '';
    const subtitleTrimmed = typeof slide.subtitle === 'string' ? slide.subtitle.trim() : '';
    const eyebrowTrimmed = typeof slide.eyebrow === 'string' ? slide.eyebrow.trim() : '';
    const badgeTrimmed = typeof slide.badge === 'string' ? slide.badge.trim() : '';
    const btnTrimmed = typeof slide.buttonText === 'string' ? slide.buttonText.trim() : '';
    const linkTrimmed = typeof slide.link === 'string' ? slide.link.trim() : '';
    const secLabelTrimmed =
      typeof slide.secondaryCtaLabel === 'string' ? slide.secondaryCtaLabel.trim() : '';
    const secHrefTrimmed =
      typeof slide.secondaryCtaHref === 'string' ? slide.secondaryCtaHref.trim() : '';
    const altTrimmed = typeof slide.alt === 'string' ? slide.alt.replace(/[<>]/g, '').trim() : '';
    const collage2 = slide.collageImage2 ? sanitizeMediaUrl(slide.collageImage2, '') : '';
    const collage3 = slide.collageImage3 ? sanitizeMediaUrl(slide.collageImage3, '') : '';
    const collageImage2Alt = cleanPlainText(slide.collageImage2Alt, 120);
    const collageImage3Alt = cleanPlainText(slide.collageImage3Alt, 120);
    const collageImage2Fit = pickOptionalAllowed(slide.collageImage2Fit, VALID_FIT);
    const collageImage3Fit = pickOptionalAllowed(slide.collageImage3Fit, VALID_FIT);
    const collageImage2FocalX = clampFocalPercent(slide.collageImage2FocalX);
    const collageImage2FocalY = clampFocalPercent(slide.collageImage2FocalY);
    const collageImage3FocalX = clampFocalPercent(slide.collageImage3FocalX);
    const collageImage3FocalY = clampFocalPercent(slide.collageImage3FocalY);
    const collageImage2Scale =
      slide.collageImage2Scale !== undefined
        ? clampScalePercent(slide.collageImage2Scale, 80, 125, 100)
        : undefined;
    const collageImage3Scale =
      slide.collageImage3Scale !== undefined
        ? clampScalePercent(slide.collageImage3Scale, 80, 125, 100)
        : undefined;
    const infoItems = sanitizeHeroInfoItems(slide.infoItems);
    const highlights = sanitizeHeroHighlights(slide.highlights);
    const customTemplate = resolveOptionalHeroTemplate(slide.customTemplate);
    const customMobileTemplate = resolveOptionalHeroMobileTemplate(slide.customMobileTemplate);
    const mobileTitleTrimmed = typeof slide.mobileTitle === 'string' ? slide.mobileTitle.trim() : '';
    const mobileSubtitleTrimmed =
      typeof slide.mobileSubtitle === 'string' ? slide.mobileSubtitle.trim() : '';
    const mobileEyebrowTrimmed =
      typeof slide.mobileEyebrow === 'string' ? slide.mobileEyebrow.trim() : '';

    const rawDuration = Number(slide.duration);
    const durationSeconds =
      Number.isFinite(rawDuration) && rawDuration >= 1 && rawDuration <= 60
        ? rawDuration
        : defaultSlide.durationSeconds;

    const rawSanitizedLink =
      linkTrimmed && isValidHeroCtaHref(linkTrimmed)
        ? sanitizeNavHref(linkTrimmed, defaultSlide.link)
        : defaultSlide.link;
    const safeSecHref =
      secHrefTrimmed && isValidHeroCtaHref(secHrefTrimmed)
        ? localizeInternalStoreHref(sanitizeNavHref(secHrefTrimmed, '/about-us'), locale)
        : undefined;

    const showPrimaryCta =
      typeof slide.showPrimaryCta === 'boolean' ? slide.showPrimaryCta : undefined;
    const showSecondaryCta =
      typeof slide.showSecondaryCta === 'boolean' ? slide.showSecondaryCta : undefined;
    const primaryCtaVariant = resolveHeroCtaVariant(slide.primaryCtaVariant, 'filled');
    const primaryCtaColor = resolveHeroCtaColor(slide.primaryCtaColor, 'deep-rose');
    const secondaryCtaVariant = resolveHeroCtaVariant(slide.secondaryCtaVariant, 'outline');
    const secondaryCtaColor = resolveHeroCtaColor(slide.secondaryCtaColor, 'deep-rose');
    const resolvedButtonText = btnTrimmed || defaultSlide.buttonText;
    const primaryCtaVisible = showPrimaryCta !== false && Boolean(resolvedButtonText);
    const secondaryCtaVisible = showSecondaryCta !== false;

    const focalPointX = clampFocalPercent(slide.focalPointX);
    const focalPointY = clampFocalPercent(slide.focalPointY);
    const mobileFocalPointX = clampFocalPercent(slide.mobileFocalPointX);
    const mobileFocalPointY = clampFocalPercent(slide.mobileFocalPointY);
    const zoom = pickOptionalAllowed(slide.zoom, VALID_ZOOM);
    const objectFit = pickOptionalAllowed(slide.objectFit, VALID_FIT);

    normalized.push({
      index: idx,
      desktopImage: desktop,
      mobileImage: mobile,
      title: titleTrimmed || defaultSlide.title,
      subtitle: subtitleTrimmed || defaultSlide.subtitle,
      ...(eyebrowTrimmed ? { eyebrow: eyebrowTrimmed } : {}),
      ...(badgeTrimmed ? { badge: badgeTrimmed } : {}),
      buttonText: resolvedButtonText,
      link: localizeInternalStoreHref(rawSanitizedLink, locale),
      ...(showPrimaryCta !== undefined ? { showPrimaryCta } : {}),
      primaryCtaVariant,
      primaryCtaColor,
      primaryCtaVisible,
      ...(secLabelTrimmed ? { secondaryCtaLabel: secLabelTrimmed } : {}),
      ...(safeSecHref ? { secondaryCtaHref: safeSecHref } : {}),
      ...(showSecondaryCta !== undefined ? { showSecondaryCta } : {}),
      secondaryCtaVariant,
      secondaryCtaColor,
      secondaryCtaVisible,
      ...(altTrimmed ? { alt: altTrimmed } : {}),
      ...(isHidden ? { hidden: true } : {}),
      ...(customTemplate ? { customTemplate } : {}),
      ...(customMobileTemplate ? { customMobileTemplate } : {}),
      ...(mobileTitleTrimmed ? { mobileTitle: mobileTitleTrimmed } : {}),
      ...(mobileSubtitleTrimmed ? { mobileSubtitle: mobileSubtitleTrimmed } : {}),
      ...(mobileEyebrowTrimmed ? { mobileEyebrow: mobileEyebrowTrimmed } : {}),
      ...(collage2 ? { collageImage2: collage2 } : {}),
      ...(collage3 ? { collageImage3: collage3 } : {}),
      ...(collageImage2Alt ? { collageImage2Alt } : {}),
      ...(collageImage3Alt ? { collageImage3Alt } : {}),
      ...(collageImage2Fit ? { collageImage2Fit } : {}),
      ...(collageImage3Fit ? { collageImage3Fit } : {}),
      ...(collageImage2FocalX !== undefined ? { collageImage2FocalX } : {}),
      ...(collageImage2FocalY !== undefined ? { collageImage2FocalY } : {}),
      ...(collageImage3FocalX !== undefined ? { collageImage3FocalX } : {}),
      ...(collageImage3FocalY !== undefined ? { collageImage3FocalY } : {}),
      ...(collageImage2Scale !== undefined ? { collageImage2Scale } : {}),
      ...(collageImage3Scale !== undefined ? { collageImage3Scale } : {}),
      ...(infoItems.length > 0 ? { infoItems } : {}),
      ...(highlights.length > 0 ? { highlights } : {}),
      ...(focalPointX !== undefined ? { focalPointX } : {}),
      ...(focalPointY !== undefined ? { focalPointY } : {}),
      ...(mobileFocalPointX !== undefined ? { mobileFocalPointX } : {}),
      ...(mobileFocalPointY !== undefined ? { mobileFocalPointY } : {}),
      ...(zoom ? { zoom } : {}),
      ...(objectFit ? { objectFit } : {}),
      durationSeconds,
      hasCustomCopy: Boolean(titleTrimmed || subtitleTrimmed || btnTrimmed || eyebrowTrimmed || badgeTrimmed),
    });
  });

  if (normalized.length === 0) {
    return [{ index: 0, ...defaultSlide, hasCustomCopy: false }];
  }
  return normalized;
}

export function resolveHeroMeta(
  meta?: HeroMetaConfig,
  locale: Locale = 'ar'
): {
  kicker: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
} {
  const isEn = locale === 'en';
  const defaultKicker = isEn
    ? 'Dandy Cosmetics · Pharmacist-Formulated Botanical Care'
    : 'Dandy Cosmetics · عناية طبيعية برؤية صيدلانية';
  const defaultSecondaryLabel = isEn ? 'Our Philosophy' : 'فلسفة داندي';
  const defaultSecondaryHref = buildLocalizedPath('/about-us', locale);
  const rawHref = (meta?.secondaryCtaHref || '').trim();
  const safeHref = rawHref ? localizeInternalStoreHref(sanitizeNavHref(rawHref, '/about-us'), locale) : defaultSecondaryHref;

  return {
    kicker: (meta?.kicker || '').trim() || defaultKicker,
    secondaryCtaLabel: (meta?.secondaryCtaLabel || '').trim() || defaultSecondaryLabel,
    secondaryCtaHref: safeHref,
  };
}

export function resolveTrustSectionMeta(
  meta?: SectionHeaderConfig
): {
  title: string;
  subtitle: string;
} {
  return {
    subtitle: (meta?.kicker || '').trim(),
    title: (meta?.title || '').trim(),
  };
}

export function resolveCategoriesSectionMeta(
  meta?: SectionHeaderConfig,
  locale: Locale = 'ar'
): {
  kicker: string;
  title: string;
  ctaLabel: string;
  ctaHref: string;
} {
  const isEn = locale === 'en';
  const rawHref = (meta?.ctaHref || '').trim();
  const safeHref = rawHref
    ? localizeInternalStoreHref(sanitizeNavHref(rawHref, '/all-products'), locale)
    : buildLocalizedPath('/all-products', locale);

  return {
    kicker: (meta?.kicker || '').trim() || (isEn ? 'Primary Categories' : 'الأقسام الرئيسية'),
    title: (meta?.title || '').trim() || (isEn ? 'Shop by Routine' : 'تسوقي حسب الروتين'),
    ctaLabel: (meta?.ctaLabel || '').trim() || (isEn ? 'All Products' : 'كل المنتجات'),
    ctaHref: safeHref,
  };
}

export function resolveBlogSectionMeta(
  meta?: BlogSectionConfig,
  locale: Locale = 'ar'
): {
  kicker: string;
  title: string;
  viewAllLabel: string;
  limit: number;
} {
  const isEn = locale === 'en';
  const rawLimit = Number(meta?.limit);
  const limit = Number.isFinite(rawLimit) && rawLimit >= 1 && rawLimit <= 6 ? Math.round(rawLimit) : 3;
  return {
    kicker: (meta?.kicker || '').trim() || (isEn ? 'Beauty Journal' : 'مدونة العناية والجمال'),
    title:
      (meta?.title || '').trim() ||
      (isEn ? 'Skincare & Haircare Guides' : 'نصائح ومقالات روتين البشرة والشعر'),
    viewAllLabel: (meta?.viewAllLabel || '').trim() || (isEn ? 'All Articles' : 'كل المقالات'),
    limit,
  };
}

export function resolveReviewsSectionMeta(
  meta?: SectionHeaderConfig,
  locale: Locale = 'ar'
): {
  kicker: string;
  title: string;
} {
  const isEn = locale === 'en';
  return {
    kicker: (meta?.kicker || '').trim() || (isEn ? 'Verified Experiences' : 'تجارب موثقة'),
    title:
      (meta?.title || '').trim() ||
      (isEn ? 'DANDY Customer Reviews & Results' : 'آراء وتجارب عميلات داندي'),
  };
}

/**
 * Resolves standard `trust` strip (`{ item1, item2, item3, item4? }`) or custom `trust` items.
 */
export function resolveTrustItems(
  trustConfig?: HomepageStudioState['trust'],
  customItems?: CustomSectionItem[],
  locale: Locale = 'ar'
): ResolvedTrustItem[] {
  const defaultTrust = locale === 'en' ? DEFAULT_TRUST_ITEMS_EN : DEFAULT_TRUST_ITEMS;

  if (Array.isArray(customItems) && customItems.length > 0) {
    return customItems
      .filter((item) => item && (item.title || item.desc))
      .map((item, idx) => ({
        iconName: mapStudioIconToLucide(item.icon || (idx === 0 ? 'fa-leaf' : idx === 1 ? 'fa-truck' : 'fa-shield-alt')),
        title: (item.title || '').trim() || defaultTrust[idx % 3].title,
        desc: (item.desc || '').trim() || '',
      }));
  }

  const keys: Array<'item1' | 'item2' | 'item3' | 'item4'> = ['item1', 'item2', 'item3', 'item4'];
  const mapped: ResolvedTrustItem[] = [];
  const hasAnyTrustData = Boolean(
    trustConfig &&
      (trustConfig.item1?.title?.trim() ||
        trustConfig.item1?.desc?.trim() ||
        trustConfig.item2?.title?.trim() ||
        trustConfig.item2?.desc?.trim() ||
        trustConfig.item3?.title?.trim() ||
        trustConfig.item3?.desc?.trim() ||
        trustConfig.item4?.title?.trim() ||
        trustConfig.item4?.desc?.trim())
  );

  keys.forEach((key, idx) => {
    const raw = trustConfig?.[key];
    const fallback = defaultTrust[idx % 3];
    if (raw && (raw.title?.trim() || raw.desc?.trim())) {
      mapped.push({
        iconName: mapStudioIconToLucide(raw.icon),
        title: (raw.title || '').trim() || fallback.title,
        desc: (raw.desc || '').trim() || '',
      });
    } else if (idx < 3 && !hasAnyTrustData) {
      mapped.push({ ...fallback });
    }
  });

  return mapped.length > 0 ? mapped : defaultTrust.map((i) => ({ ...i }));
}

/**
 * Resolves the `offers` or `newArrivals` dynamic product section record from Studio state
 * preserving compatibility with both explicit section IDs and legacy `type` lookup.
 */
export function resolveDynamicProductSection(
  state: Pick<HomepageStudioState, 'sections' | 'sectionsVisibility'>,
  secKey: 'offers' | 'newArrivals',
  locale: Locale = 'ar'
): ResolvedDynamicProductSection {
  const list = Array.isArray(state.sections) ? state.sections : [];

  const offersCandidate =
    list.find((s) => s && (s.id === 'sec-special-offers' || s.id === 'sec-offers')) ||
    list.find((s) => s && s.type === 'offers');

  const newArrivalsCandidate =
    list.find((s) => s && (s.id === 'sec-new-arrivals' || s.id === 'sec-newArrivals')) ||
    list.find((s) => s && s.id !== offersCandidate?.id && s.type !== 'offers');

  const matched = secKey === 'offers' ? offersCandidate : newArrivalsCandidate;

  const defaultTitle =
    locale === 'en'
      ? secKey === 'offers'
        ? 'Special Offers'
        : 'Curated Everyday Essentials'
      : secKey === 'offers'
        ? 'العروض الخاصة'
        : 'مستحضرات مختارة لروتينكِ اليومي';
  const defaultSubtitle =
    locale === 'en'
      ? secKey === 'offers'
        ? 'Limited Deals'
        : 'DANDY Picks'
      : secKey === 'offers'
        ? 'مختارات العروض'
        : 'مختارات داندي';

  const rawType = matched?.type;
  const resolvedType: ResolvedDynamicProductSection['type'] =
    rawType === 'offers' ||
    rawType === 'bestsellers' ||
    rawType === 'manual' ||
    rawType === 'newArrivals' ||
    rawType === 'all'
      ? rawType
      : secKey === 'offers'
        ? 'offers'
        : 'newArrivals';

  const visMap = state.sectionsVisibility;
  let visible = true;
  if (visMap && visMap[secKey] !== undefined) {
    visible = visMap[secKey] !== false;
  } else if (matched && matched.visible !== undefined) {
    visible = matched.visible !== false;
  }

  const rawLimit = Number(matched?.limit);
  const limit = Number.isFinite(rawLimit) && rawLimit >= 2 && rawLimit <= 12 ? Math.round(rawLimit) : 8;
  const isOffers = secKey === 'offers' || resolvedType === 'offers';
  const defaultHref =
    locale === 'en'
      ? buildLocalizedPath(isOffers ? '/special-offers' : '/all-products', 'en')
      : isOffers
        ? '/offers'
        : '/all-products';
  const customHref = typeof matched?.viewAllHref === 'string' ? matched.viewAllHref.trim() : '';
  const resolvedHref = customHref
    ? localizeInternalStoreHref(sanitizeNavHref(customHref, defaultHref), locale)
    : defaultHref;
  const customLabel = typeof matched?.viewAllLabel === 'string' ? matched.viewAllLabel.trim() : '';

  return {
    sectionKey: secKey,
    id: matched?.id || `sec-${secKey}`,
    type: resolvedType,
    title: (matched?.title || '').trim() || defaultTitle,
    subtitle: (matched?.subtitle || '').trim() || defaultSubtitle,
    visible,
    manualProducts:
      matched?.manualProducts && typeof matched.manualProducts === 'object'
        ? { ...matched.manualProducts }
        : {},
    limit,
    viewAllHref: resolvedHref,
    viewAllLabel:
      customLabel ||
      (locale === 'en'
        ? isOffers
          ? 'Browse Offers'
          : 'Shop Full Catalog'
        : isOffers
          ? 'تصفحي العروض'
          : 'عرض المتجر بالكامل'),
  };
}

/**
 * Selects visible products for either built-in product sections (`offers`, `newArrivals`)
 * or custom `products` sections.
 */
export function selectProductsForStudioSection(
  allProducts: Product[],
  options: {
    source: 'all' | 'offers' | 'bestsellers' | 'manual' | 'newArrivals' | string;
    manualProducts?: Record<string, boolean>;
    limit?: number;
  }
): Product[] {
  const safeLimit =
    typeof options.limit === 'number' && Number.isFinite(options.limit)
      ? Math.max(1, Math.min(12, Math.round(options.limit)))
      : 8;

  const visible = (allProducts || []).filter((p) => p && !p.isHidden && Number(p.price) > 0);
  if (visible.length === 0) return [];

  const inStockFirst = (arr: Product[]) => {
    const inStock = arr.filter((p) => !isProductSoldOut(p));
    const soldOut = arr.filter((p) => isProductSoldOut(p));
    return [...inStock, ...soldOut];
  };

  if (options.source === 'manual') {
    const selectedIds = options.manualProducts || {};
    const manualMatches = visible.filter((p) => Boolean(selectedIds[p.id]));
    if (manualMatches.length > 0) {
      return inStockFirst(manualMatches).slice(0, safeLimit);
    }
    return selectFeaturedProducts(visible, safeLimit);
  }

  if (options.source === 'offers') {
    const offerMatches = visible.filter((p) => {
      const hasDiscount = Number(p.discount) > 0;
      const hasOriginalHigher = Number(p.originalPrice) > Number(p.price);
      return Boolean(p.onSale || hasDiscount || hasOriginalHigher);
    });
    if (offerMatches.length > 0) {
      return inStockFirst(offerMatches).slice(0, safeLimit);
    }
    return selectFeaturedProducts(visible, safeLimit);
  }

  if (options.source === 'bestsellers') {
    const bestMatches = [...visible].sort((a, b) => {
      const aScore = (a.bestSeller ? 10 : 0) + (Number(a.reviewCount) || 0) * 0.2 + (Number(a.avgRating) || 0);
      const bScore = (b.bestSeller ? 10 : 0) + (Number(b.reviewCount) || 0) * 0.2 + (Number(b.avgRating) || 0);
      return bScore - aScore;
    });
    return inStockFirst(bestMatches).slice(0, safeLimit);
  }

  if (options.source === 'newArrivals') {
    const getCreatedTs = (p: Product): number => {
      const raw = (p as any).createdAt ?? (p as any).updatedAt ?? 0;
      if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
      if (typeof raw === 'string' && raw.trim()) {
        const parsed = Date.parse(raw);
        return Number.isFinite(parsed) ? parsed : 0;
      }
      return 0;
    };
    const hasTimestamps = visible.some((p) => getCreatedTs(p) > 0);
    const newest = hasTimestamps
      ? [...visible].sort((a, b) => getCreatedTs(b) - getCreatedTs(a))
      : [...visible].reverse();
    return inStockFirst(newest).slice(0, safeLimit);
  }

  return selectFeaturedProducts(visible, safeLimit);
}

/**
 * Matches an RTDB/Studio category record name/key onto one of the 4 canonical SEO category slugs.
 */
export function matchCanonicalCategorySlug(rawName?: string, rawId?: string): string | null {
  const probe = `${rawName || ''} ${rawId || ''}`.toLowerCase().trim();
  if (!probe) return null;
  if (probe.includes('hair') || probe.includes('شعر')) return 'hair-care';
  if (probe.includes('body') || probe.includes('جسم')) return 'body-care';
  if (probe.includes('fragrance') || probe.includes('perfume') || probe.includes('عطور') || probe.includes('عطر')) {
    return 'fragrance';
  }
  if (probe.includes('skin') || probe.includes('بشرة') || probe.includes('وجه')) return 'skin-care';
  return null;
}

/**
 * Resolves Studio `/categories` entries synchronized with canonical SEO `/category/<slug>` routes.
 * Always keeps responsive images cleanly sanitized and preserves custom Studio categories safely.
 */
export function resolveCategoriesForShowcase(
  studioCategories?: Record<string, StudioCategoryItem>,
  locale: Locale = 'ar'
): ResolvedCategoryCard[] {
  const canonicalList = getAllCategories();
  const entries =
    studioCategories && typeof studioCategories === 'object' ? Object.entries(studioCategories) : [];

  if (entries.length === 0) {
    return canonicalList.map((cat) => {
      const enCat = EN_CATEGORY_CONTENT[cat.slug];
      return {
        key: cat.slug,
        slug: cat.slug,
        href: buildLocalizedPath(`/category/${cat.slug}`, locale),
        name: locale === 'en' ? enCat?.name || cat.name : cat.arabicName,
        englishName: cat.name,
        tagline: '',
        count: '',
        description: locale === 'en' ? enCat?.shortTagline || enCat?.introText || cat.introText : cat.introText,
        layoutVariant: 'auto',
        desktopImage: sanitizeMediaUrl(cat.image, '/assets/images/index-products/product-2.jpg'),
        mobileImage: sanitizeMediaUrl(cat.image, '/assets/images/index-products/product-2.jpg'),
      };
    });
  }

  const fallbackImg = '/assets/images/index-products/product-2.jpg';
  const resolved: Array<ResolvedCategoryCard & { _order: number }> = [];
  const usedCanonicalSlugs = new Set<string>();

  const orderedEntries = entries
    .map(([key, item], index) => ({
      key,
      item,
      sortOrder: typeof item?.order === 'number' && Number.isFinite(item.order) ? item.order : index,
    }))
    .sort((a, b) => a.sortOrder - b.sortOrder);

  for (const { key, item, sortOrder } of orderedEntries) {
    if (!item || typeof item !== 'object') continue;
    if (item.visible === false) continue;
    const rawName = (item.name || '').trim();
    if (!rawName) continue;

    const matchedSlug = matchCanonicalCategorySlug(rawName, item.id || key);
    const taxonomy = matchedSlug ? CATEGORY_TAXONOMY[matchedSlug] : null;
    if (matchedSlug) usedCanonicalSlugs.add(matchedSlug);

    const desktop = sanitizeMediaUrl(
      item.desktopImage || item.image || item.mobileImage || taxonomy?.image,
      fallbackImg
    );
    const mobile = sanitizeMediaUrl(
      item.mobileImage || item.desktopImage || item.image || taxonomy?.image,
      desktop || fallbackImg
    );

    const layoutVariant: ResolvedCategoryCard['layoutVariant'] =
      item.layoutVariant === 'wide' ||
      item.layoutVariant === 'large' ||
      item.layoutVariant === 'tall' ||
      item.layoutVariant === 'small'
        ? item.layoutVariant
        : 'auto';

    const enCat = taxonomy ? EN_CATEGORY_CONTENT[taxonomy.slug] : undefined;
    const isExactCanonicalEnglish =
      taxonomy &&
      (rawName.toLowerCase() === taxonomy.name.toLowerCase() ||
        (rawName.toLowerCase() === 'fragrances' && taxonomy.slug === 'fragrance'));

    const displayName =
      locale === 'en'
        ? (isExactCanonicalEnglish ? enCat?.name || taxonomy?.name : rawName) || enCat?.name || taxonomy?.name || rawName
        : taxonomy && isExactCanonicalEnglish
          ? taxonomy.arabicName
          : rawName;
    const englishName = enCat?.name || taxonomy?.name || rawName;
    const baseHref = taxonomy
      ? `/category/${taxonomy.slug}`
      : `/all-products?category=${encodeURIComponent(rawName)}`;

    const customDesc = typeof item.description === 'string' ? item.description.trim() : '';

    resolved.push({
      key,
      slug: taxonomy?.slug || null,
      href: locale === 'en' ? localizeInternalStoreHref(baseHref, 'en') : baseHref,
      name: displayName,
      englishName,
      tagline: (item.tagline || '').trim(),
      count: (item.count || '').trim(),
      description:
        locale === 'en'
          ? customDesc || enCat?.shortTagline || enCat?.introText || (item.tagline || '').trim() || 'Curated DANDY Essentials'
          : customDesc || taxonomy?.introText || (item.tagline || '').trim() || 'منتجات مختارة من داندي',
      layoutVariant,
      desktopImage: desktop,
      mobileImage: mobile,
      _order: sortOrder,
    });
  }

  return resolved.length > 0
    ? resolved.map(({ _order: _ignored, ...card }) => card)
    : resolveCategoriesForShowcase(undefined, locale);
}

/**
 * Resolves the editorial Promo Banner (`promo` section) with Botanical Editorial fallback.
 */
export function resolvePromoBanner(
  promo?: PromoBannerConfig,
  locale: Locale = 'ar'
): {
  eyebrow: string;
  title: string;
  desc: string;
  ctaText: string;
  ctaLink: string;
  image: string;
  isCustomized: boolean;
} {
  const defaultPromo = locale === 'en' ? DEFAULT_PROMO_BANNER_EN : DEFAULT_PROMO_BANNER;
  const eyebrow = (promo?.eyebrow || '').trim() || defaultPromo.eyebrow;
  const title = (promo?.title || '').trim() || defaultPromo.title;
  const desc = (promo?.desc || '').trim() || defaultPromo.desc;
  const ctaText = (promo?.ctaText || '').trim() || defaultPromo.ctaText;
  const ctaLink = localizeInternalStoreHref(sanitizeNavHref(promo?.ctaLink, defaultPromo.ctaLink), locale);
  const image = sanitizeMediaUrl(promo?.image, defaultPromo.image);

  const isCustomized = Boolean(
    promo && (promo.eyebrow?.trim() || promo.title?.trim() || promo.desc?.trim() || promo.image?.trim())
  );

  return { eyebrow, title, desc, ctaText, ctaLink, image, isCustomized };
}

/**
 * Checks whether a Studio section ID should be visible.
 */
export function resolveSectionVisibility(sectionId: string, state: HomepageStudioState): boolean {
  if (state.sectionsVisibility && state.sectionsVisibility[sectionId] !== undefined) {
    return state.sectionsVisibility[sectionId] !== false;
  }
  if (sectionId === 'offers' || sectionId === 'newArrivals') {
    return resolveDynamicProductSection(state, sectionId).visible;
  }
  return true;
}

/**
 * Produces the exact ordered section list honoring `sectionOrder`, `sectionsVisibility`,
 * `customSections`, and conditional `pink-friday` placement.
 */
export function resolveOrderedHomepageEntries(
  state: HomepageStudioState,
  includePinkFriday = false
): OrderedHomepageEntry[] {
  const customList = Array.isArray(state.customSections) ? state.customSections : [];
  const customMap = new Map<string, CustomSection>();
  customList.forEach((sec) => {
    if (sec && sec.id) {
      customMap.set(sec.id, sec);
    }
  });

  const baseOrder =
    Array.isArray(state.sectionOrder) && state.sectionOrder.length > 0
      ? [...state.sectionOrder]
      : [...DEFAULT_SECTION_ORDER];

  const entries: OrderedHomepageEntry[] = [];
  const seen = new Set<string>();

  const builtinSet = new Set(DEFAULT_SECTION_ORDER);

  for (const id of baseOrder) {
    if (!id || seen.has(id)) continue;

    if (builtinSet.has(id)) {
      seen.add(id);
      entries.push({
        id,
        kind: 'builtin',
        visible: resolveSectionVisibility(id, state),
      });
    } else if (customMap.has(id)) {
      seen.add(id);
      entries.push({
        id,
        kind: 'custom',
        visible: resolveSectionVisibility(id, state),
        customSection: customMap.get(id),
      });
    }
  }

  // Ensure all built-in Studio sections not explicitly dropped from order are appended safely
  for (const id of DEFAULT_SECTION_ORDER) {
    if (!seen.has(id)) {
      seen.add(id);
      entries.push({
        id,
        kind: 'builtin',
        visible: resolveSectionVisibility(id, state),
      });
    }
  }

  // Ensure any customSections not present in sectionOrder are appended
  for (const sec of customList) {
    if (sec?.id && !seen.has(sec.id)) {
      seen.add(sec.id);
      entries.push({
        id: sec.id,
        kind: 'custom',
        visible: resolveSectionVisibility(sec.id, state),
        customSection: sec,
      });
    }
  }

  // Insert conditional Pink Friday campaign showcase right after `offers` (or `categories` / `hero`)
  if (includePinkFriday && !seen.has('pink-friday')) {
    const anchorIds = ['offers', 'categories', 'hero'];
    let insertIdx = entries.length;
    for (const anchor of anchorIds) {
      const idx = entries.findIndex((e) => e.id === anchor);
      if (idx !== -1) {
        insertIdx = idx + 1;
        break;
      }
    }
    entries.splice(insertIdx, 0, {
      id: 'pink-friday',
      kind: 'pink-friday',
      visible: true,
    });
  }

  return entries;
}

/**
 * Safely parses YouTube, Vimeo, or direct MP4/WebM URLs for Studio custom `video` sections.
 */
export function resolveVideoMedia(rawVideoUrl?: string, rawPoster?: string): ResolvedVideoMedia {
  const poster = sanitizeMediaUrl(rawPoster, '/assets/images/hero/hero-1.jpg');
  const trimmed = typeof rawVideoUrl === 'string' ? rawVideoUrl.trim() : '';
  if (!trimmed) {
    return { kind: 'invalid', poster };
  }

  // Reject unsafe schemes immediately
  const lower = trimmed.toLowerCase();
  if (!lower.startsWith('https://') && !lower.startsWith('http://') && !trimmed.startsWith('/')) {
    return { kind: 'invalid', poster };
  }

  try {
    const parsed = new URL(trimmed, 'https://dandy-ebon.vercel.app');
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');

    if (host === 'youtu.be') {
      const id = parsed.pathname.replace(/^\/+/, '').split('/')[0];
      if (id && /^[\w-]{6,}$/.test(id)) {
        return {
          kind: 'youtube',
          embedUrl: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?rel=0`,
          poster,
        };
      }
    }

    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const v = parsed.searchParams.get('v');
      if (v && /^[\w-]{6,}$/.test(v)) {
        return {
          kind: 'youtube',
          embedUrl: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(v)}?rel=0`,
          poster,
        };
      }
      const segments = parsed.pathname.split('/').filter(Boolean);
      if (segments.length >= 2 && (segments[0] === 'embed' || segments[0] === 'shorts')) {
        const id = segments[1];
        if (id && /^[\w-]{6,}$/.test(id)) {
          return {
            kind: 'youtube',
            embedUrl: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?rel=0`,
            poster,
          };
        }
      }
    }

    if (host === 'vimeo.com') {
      const id = parsed.pathname.replace(/^\/+/, '').split('/')[0];
      if (id && /^\d+$/.test(id)) {
        return {
          kind: 'vimeo',
          embedUrl: `https://player.vimeo.com/video/${id}`,
          poster,
        };
      }
    }
  } catch {
    return { kind: 'invalid', poster };
  }

  return { kind: 'video', src: trimmed, poster };
}

/**
 * Merges incoming `STUDIO_UPDATE_STATE` payload cleanly with an existing HomepageStudioState.
 */
export function mergeStudioPreviewState(
  baseState: HomepageStudioState,
  incoming: Partial<HomepageStudioState> | null | undefined
): HomepageStudioState {
  if (!incoming || typeof incoming !== 'object') {
    return baseState;
  }

  const nextHeroTemplate =
    incoming.heroTemplate !== undefined
      ? resolveHeroTemplate(incoming.heroTemplate)
      : resolveHeroTemplate(baseState.heroTemplate);

  const nextHeroPresentation =
    incoming.heroPresentation && typeof incoming.heroPresentation === 'object'
      ? resolveHeroPresentation(incoming.heroPresentation, nextHeroTemplate)
      : baseState.heroPresentation
        ? resolveHeroPresentation(baseState.heroPresentation, nextHeroTemplate)
        : undefined;

  const nextHeroCarousel =
    incoming.heroCarousel && typeof incoming.heroCarousel === 'object'
      ? resolveHeroCarousel(incoming.heroCarousel)
      : baseState.heroCarousel
        ? resolveHeroCarousel(baseState.heroCarousel)
        : undefined;

  const nextMobileHeroTemplate =
    incoming.mobileHeroTemplate !== undefined
      ? resolveHeroMobileTemplate(incoming.mobileHeroTemplate)
      : resolveHeroMobileTemplate(baseState.mobileHeroTemplate);

  const nextMobilePresentation =
    incoming.mobilePresentation && typeof incoming.mobilePresentation === 'object'
      ? resolveMobilePresentation(incoming.mobilePresentation, nextMobileHeroTemplate)
      : baseState.mobilePresentation
        ? resolveMobilePresentation(baseState.mobilePresentation, nextMobileHeroTemplate)
        : undefined;

  const nextPreviewSlideIndex =
    typeof incoming.previewSlideIndex === 'number' && Number.isFinite(incoming.previewSlideIndex)
      ? Math.max(0, Math.floor(incoming.previewSlideIndex))
      : baseState.previewSlideIndex;

  return {
    hero: Array.isArray(incoming.hero) ? incoming.hero : baseState.hero,
    heroMeta:
      incoming.heroMeta && typeof incoming.heroMeta === 'object'
        ? incoming.heroMeta
        : baseState.heroMeta,
    heroTemplate: nextHeroTemplate,
    heroPresentation: nextHeroPresentation,
    ...(nextHeroCarousel ? { heroCarousel: nextHeroCarousel } : {}),
    mobileHeroTemplate: nextMobileHeroTemplate,
    ...(nextMobilePresentation ? { mobilePresentation: nextMobilePresentation } : {}),
    ...(nextPreviewSlideIndex !== undefined ? { previewSlideIndex: nextPreviewSlideIndex } : {}),
    sections: Array.isArray(incoming.sections) ? incoming.sections : baseState.sections,
    trust: incoming.trust && typeof incoming.trust === 'object' ? incoming.trust : baseState.trust,
    trustSection:
      incoming.trustSection && typeof incoming.trustSection === 'object'
        ? incoming.trustSection
        : baseState.trustSection,
    categoriesSection:
      incoming.categoriesSection && typeof incoming.categoriesSection === 'object'
        ? incoming.categoriesSection
        : baseState.categoriesSection,
    blogSection:
      incoming.blogSection && typeof incoming.blogSection === 'object'
        ? incoming.blogSection
        : baseState.blogSection,
    reviewsSection:
      incoming.reviewsSection && typeof incoming.reviewsSection === 'object'
        ? incoming.reviewsSection
        : baseState.reviewsSection,
    reviews: Array.isArray(incoming.reviews) ? incoming.reviews : baseState.reviews,
    categories:
      incoming.categories && typeof incoming.categories === 'object'
        ? incoming.categories
        : baseState.categories,
    promoBanner:
      incoming.promoBanner && typeof incoming.promoBanner === 'object'
        ? incoming.promoBanner
        : baseState.promoBanner,
    customSections: Array.isArray(incoming.customSections)
      ? incoming.customSections
      : baseState.customSections,
    sectionOrder: Array.isArray(incoming.sectionOrder)
      ? incoming.sectionOrder
      : baseState.sectionOrder,
    sectionsVisibility:
      incoming.sectionsVisibility && typeof incoming.sectionsVisibility === 'object'
        ? incoming.sectionsVisibility
        : baseState.sectionsVisibility,
    enOverlay:
      incoming.enOverlay && typeof incoming.enOverlay === 'object'
        ? incoming.enOverlay
        : baseState.enOverlay,
    siteBranding:
      incoming.siteBranding && typeof incoming.siteBranding === 'object'
        ? sanitizeSiteBrandingLogo(incoming.siteBranding)
        : baseState.siteBranding,
  };
}
