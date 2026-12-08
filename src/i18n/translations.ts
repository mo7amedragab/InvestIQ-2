import {
  InfrastructureNeedId,
  IncentiveCategory,
  IncentiveStatus,
  InvestorPriorityKey,
  Language,
  PageId,
  ProjectScaleId,
} from '../types';

export const UI_TEXT = {
  brand: {
    name: 'InvestIQ',
    subtitle: {
      ar: 'منصة الذكاء الاستثماري',
      en: 'Investment Intelligence Platform',
    },
  },
  nav: {
    landing: { ar: 'الرئيسية', en: 'Home' },
    advisor: { ar: 'تحليل المشروع', en: 'Project Fit' },
    dashboard: { ar: 'لوحة التحكم', en: 'Dashboard' },
    zones: { ar: 'المناطق', en: 'Zones' },
    incentives: { ar: 'الحوافز', en: 'Incentives' },
    compare: { ar: 'المقارنة', en: 'Compare' },
    indicators: { ar: 'المؤشرات', en: 'Indicators' },
    calculator: { ar: 'الحاسبة', en: 'Calculator' },
    assistant: { ar: 'الذكاء AI', en: 'InvestIQ AI' },
    account: { ar: 'حسابي', en: 'Account' },
  } as Record<PageId, { ar: string; en: string }>,
  navFull: {
    landing: { ar: 'الواجهة الرئيسية', en: 'Home Overview' },
    advisor: { ar: 'محلل المشروع والمحاكي والتقرير', en: 'Investor Profile, Simulator & Report' },
    dashboard: { ar: 'لوحة التحكم الاستثمارية', en: 'Executive Dashboard' },
    zones: { ar: 'دليل المناطق الاستثمارية', en: 'Investment Zones Directory' },
    incentives: { ar: 'دليل الحوافز والتشريعات الذكي', en: 'Smart Incentive Finder' },
    compare: { ar: 'المقارنة الاستثمارية الذكية', en: 'Smart Investment Comparison' },
    indicators: { ar: 'المؤشرات الاقتصادية (2014–2026)', en: 'Economic Indicators (2014–2026)' },
    calculator: { ar: 'الحاسبة المالية والجدوى', en: 'Financial Feasibility Calculator' },
    assistant: { ar: 'المساعد الذكي InvestIQ AI', en: 'InvestIQ AI Assistant' },
    account: { ar: 'تسجيل الدخول ومحفظة المستثمر', en: 'Sign In & Investor Portfolio' },
  } as Record<PageId, { ar: string; en: string }>,
  common: {
    switchLang: { ar: 'English', en: 'العربية' },
    startAnalysis: { ar: 'ابدأ التحليل', en: 'Start Analysis' },
    exploreZones: { ar: 'استكشف المناطق', en: 'Explore Zones' },
    compareZones: { ar: 'قارن بين المناطق', en: 'Compare Zones' },
    openDashboard: { ar: 'فتح لوحة التحكم', en: 'Open Dashboard' },
    signIn: { ar: 'تسجيل الدخول', en: 'Sign In' },
    signInGoogle: { ar: 'تسجيل الدخول بحساب Google', en: 'Continue with Google' },
    signOut: { ar: 'تسجيل الخروج', en: 'Sign Out' },
    demoBadge: { ar: 'نموذج افتراضي', en: 'Sample Model' },
    noVerifiedData: {
      ar: 'لا تتوفر بيانات منشورة حاليًا',
      en: 'No published data currently available',
    },
    partial2026Note: {
      ar: 'تنبيه: تعكس أرقام عام 2026 البيانات الرسمية المعلنة حتى تاريخه لكون العام لا يزال جاريًا.',
      en: 'Note: 2026 figures reflect official statements announced year-to-date as the year is ongoing.',
    },
    sourceLabel: { ar: 'المصدر المرجعي', en: 'Reference Source' },
    lastVerified: { ar: 'آخر مراجعة', en: 'Last Verified' },
    platformDisclaimer: {
      ar: 'منصة معلومات وتحليل استثماري مساندة للقرار، وليست جهة حكومية ولا تقدم ضمانًا للأرباح.',
      en: 'An investment intelligence and decision-support platform — not a government entity and provides no profit guarantee.',
    },
    moreTools: { ar: 'المزيد', en: 'More' },
    allToolsTitle: { ar: 'أدوات وصفحات المنصة', en: 'Platform Modules & Tools' },
    all: { ar: 'الكل', en: 'All' },
    searchPlaceholder: { ar: 'ابحث في الحوافز، القوانين، أو المصادر...', en: 'Search incentives, laws, or sources...' },
    resetFilters: { ar: 'إعادة ضبط', en: 'Reset Filters' },
    sczoneShort: { ar: 'قناة السويس (SCZone)', en: 'SCZone (Egypt)' },
    jafzaShort: { ar: 'جبل علي (JAFZA)', en: 'JAFZA (UAE)' },
  },
  categories: {
    tax: { ar: 'الحوافز الضريبية', en: 'Tax Incentives' },
    customs: { ar: 'الحوافز الجمركية', en: 'Customs Incentives' },
    financial: { ar: 'الحوافز المالية', en: 'Financial Incentives' },
    legislative: { ar: 'التسهيلات التشريعية', en: 'Legislative Facilitation' },
    administrative: { ar: 'التسهيلات الإدارية', en: 'Administrative Facilitation' },
  } as Record<IncentiveCategory, { ar: string; en: string }>,
  statuses: {
    verified_active: { ar: 'ساري وموثق', en: 'Verified Active' },
    historical: { ar: 'حكم تاريخي', en: 'Historical' },
    needs_verification: { ar: 'قيد التحقق الدوري', en: 'Periodic Review' },
    unknown: { ar: 'غير معلوم', en: 'Unknown' },
  } as Record<IncentiveStatus, { ar: string; en: string }>,
  priorities: {
    tax: { ar: 'الحوافز الضريبية', en: 'Tax Incentives' },
    customs: { ar: 'الحوافز الجمركية', en: 'Customs Exemptions' },
    financial: { ar: 'الحوافز المالية المباشرة', en: 'Direct Financial Support' },
    legislative_admin: { ar: 'التسهيلات التشريعية والإدارية', en: 'Legislative & Admin Ease' },
    operating_costs: { ar: 'انخفاض التكاليف التشغيلية والأرض', en: 'Lower Operating & Land Costs' },
    geography: { ar: 'الموقع الجغرافي والملاحي', en: 'Strategic Geographic Location' },
    infrastructure: { ar: 'البنية التحتية والمرافق', en: 'Infrastructure & Utilities' },
    logistics: { ar: 'الخدمات اللوجستية وسرعة الإفراج', en: 'Logistics & Clearance Speed' },
    market_access: { ar: 'النفاذ للأسواق واتفاقيات التجارة', en: 'Market Access & FTAs' },
  } as Record<InvestorPriorityKey, { ar: string; en: string }>,
  projectScales: {
    small_medium: { ar: 'مشروع صغير إلى متوسط (< 5 ملايين دولار)', en: 'Small / Medium (< $5M)' },
    large: { ar: 'مشروع صناعي/تجاري كبير (5–25 مليون دولار)', en: 'Large Project ($5M–$25M)' },
    mega_strategic: { ar: 'مشروع استراتيجي / قومي ضخم (> 25 مليون دولار)', en: 'Mega Strategic (> $25M)' },
  } as Record<ProjectScaleId, { ar: string; en: string }>,
  infrastructureNeeds: {
    industrial_land_port: {
      ar: 'أرض صناعية مرفّقة وحق انتفاع طويل الأجل وميناء',
      en: 'Serviced Industrial Land, Long-Term Usufruct & Port',
    },
    sea_air_multimodal: {
      ar: 'ممر بحري-جوي فوري (Sea-Air Corridor) وتكامل مطار/ميناء',
      en: 'Immediate Sea-Air Multimodal Corridor (Port + Cargo Airport)',
    },
    bonded_warehouse_logistics: {
      ar: 'مستودعات جاهزة ومنطقة جمركية مغلقة للتوزيع',
      en: 'Turnkey Bonded Warehouses & Closed Customs Distribution',
    },
    utilities_special_approvals: {
      ar: 'طاقة كثيفة، مرافق ثقيلة، وموافقات/تراخيص استراتيجية',
      en: 'High-Capacity Utilities & Strategic/Golden Approvals',
    },
  } as Record<InfrastructureNeedId, { ar: string; en: string }>,
};

export function t(obj: { ar: string; en: string }, lang: Language): string {
  return obj[lang];
}

