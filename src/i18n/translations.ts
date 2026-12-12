import {
  InfrastructureNeedId,
  IncentiveCategory,
  IncentiveStatus,
  InvestorPriorityKey,
  Language,
  PageId,
  ProjectScaleId,
  VerificationBadge,
} from '../types';

export const UI_TEXT = {
  brand: {
    name: 'ZERRONM Invest',
    subtitle: {
      ar: 'منصة ذكية لدعم القرار الاستثماري',
      en: 'AI-Powered Smart Investment Decision Support Platform',
    },
    slogan: {
      ar: 'استثمار ذكي. قرارات أذكى.',
      en: 'Smart Investment. Smarter Decisions.',
    },
  },
  nav: {
    landing: { ar: 'الرئيسية', en: 'Home' },
    dashboard: { ar: 'لوحة التحكم', en: 'Dashboard' },
    advisor: { ar: 'ابدأ مشروعك', en: 'Start Guide' },
    compare: { ar: 'مقارنة سريعة', en: 'Compare' },
    simulator: { ar: 'محاكي القرار', en: 'Simulator' },
    incentives: { ar: 'المزايا والحوافز', en: 'Incentives' },
    assistant: { ar: 'المساعد الذكي', en: 'AI Assistant' },
    glossary: { ar: 'دليل المبتدئ', en: 'Beginner Guide' },
    reports: { ar: 'تقرير القرار', en: 'Reports' },
    zones: { ar: 'المنطقتين', en: 'Zones' },
    indicators: { ar: 'المؤشرات', en: 'Indicators' },
    calculator: { ar: 'حاسبة الأرباح', en: 'Calculator' },
    account: { ar: 'حسابي', en: 'Account' },
    settings: { ar: 'الإعدادات', en: 'Settings' },
    admin: { ar: 'لوحة الإدارة', en: 'Admin Panel' },
  } as Record<PageId, { ar: string; en: string }>,
  navFull: {
    landing: { ar: 'واجهة البداية — ZERRONM Invest', en: 'ZERRONM Invest — Smart Investment Platform' },
    dashboard: { ar: 'لوحة التحكم التنفيذية', en: 'Executive Investment Dashboard' },
    advisor: {
      ar: 'ملف المستثمر وأولويات المشروع',
      en: 'Investor Profile & Priority Weighting',
    },
    compare: { ar: 'المقارنة الاستثمارية الذكية', en: 'Smart Investment Comparison' },
    simulator: { ar: 'محاكي قرار الاستثمار (What-If)', en: 'Investment Decision Simulator' },
    incentives: { ar: 'مكتشف الحوافز الذكي', en: 'Smart Incentive Finder' },
    assistant: { ar: 'المساعد الاستثماري بالذكاء الاصطناعي', en: 'AI Investment Assistant' },
    glossary: { ar: 'دليل المستثمر المبتدئ والمصطلحات', en: 'Beginner Investor Guide & Glossary' },
    reports: { ar: 'تقارير القرار الاستثماري الشاملة', en: 'Investment Decision Reports' },
    zones: { ar: 'نطاق المقارنة: SCZone وJAFZA', en: 'Investment Zones: SCZone & JAFZA' },
    indicators: { ar: 'المؤشرات الاقتصادية وجودة البيانات', en: 'Economic Indicators & Data Audit' },
    calculator: { ar: 'الحاسبة المالية ودراسة العائد', en: 'Financial Feasibility Calculator' },
    account: { ar: 'المشاريع المحفوظة وإدارة الحساب', en: 'Saved Projects & Account Management' },
    settings: { ar: 'إعدادات اللغة والعملة والنسخ الاحتياطي', en: 'Language, Currency & Workspace Settings' },
    admin: { ar: 'لوحة تحكم المدير (إدارة البيانات والأوزان)', en: 'Admin Control Panel & Data Governance' },
  } as Record<PageId, { ar: string; en: string }>,
  common: {
    switchLang: { ar: 'English', en: 'العربية' },
    startAnalysis: { ar: 'ابدأ الآن', en: 'Get Started' },
    exploreZones: { ar: 'استكشف المنطقتين', en: 'Explore Zones' },
    compareZones: { ar: 'المقارنة الذكية', en: 'Smart Comparison' },
    openDashboard: { ar: 'لوحة التحكم', en: 'Open Dashboard' },
    signIn: { ar: 'تسجيل الدخول', en: 'Login' },
    createAccount: { ar: 'إنشاء حساب', en: 'Create Account' },
    signInGoogle: { ar: 'المتابعة بحساب Google', en: 'Continue with Google' },
    signOut: { ar: 'تسجيل الخروج', en: 'Sign Out' },
    demoBadge: { ar: 'بيانات نموذجية', en: 'Demo Data' },
    insufficientData: { ar: 'لا تتوفر بيانات كافية', en: 'Insufficient Data' },
    infoUnavailable: { ar: 'المعلومة غير متاحة حاليًا.', en: 'Information currently unavailable.' },
    noVerifiedData: {
      ar: 'لا تتوفر بيانات منشورة حاليًا',
      en: 'No published data currently available',
    },
    partial2026Note: {
      ar: 'تنبيه: تعكس أرقام عام 2026 البيانات الرسمية المعلنة حتى تاريخه لكون العام لا يزال جاريًا.',
      en: 'Note: 2026 figures reflect official statements announced year-to-date as the year is ongoing.',
    },
    sourceLabel: { ar: 'المصدر الرسمي', en: 'Official Source' },
    lastVerified: { ar: 'تاريخ آخر مراجعة', en: 'Last Verified' },
    platformDisclaimer: {
      ar: 'هذه المنصة أداة تحليل استثماري ودعم قرار أولي ولا تغني عن الاستشارة القانونية أو دراسة الجدوى المعتمدة أو الموافقات الحكومية الرسمية.',
      en: 'This platform supports preliminary investment screening and decision analysis and does not replace formal legal counsel, audited feasibility studies, or statutory approvals.',
    },
    moreTools: { ar: 'المزيد', en: 'More' },
    allToolsTitle: { ar: 'أقسام وأدوات ZERRONM Invest', en: 'ZERRONM Invest Modules' },
    all: { ar: 'الكل', en: 'All' },
    searchPlaceholder: { ar: 'ابحث في الحوافز، القوانين، أو المصادر...', en: 'Search incentives, laws, or sources...' },
    resetFilters: { ar: 'إعادة ضبط', en: 'Reset Filters' },
    sczoneShort: { ar: 'قناة السويس (SCZone)', en: 'SCZone (Egypt)' },
    jafzaShort: { ar: 'جبل علي (JAFZA)', en: 'JAFZA (UAE)' },
    saveChanges: { ar: 'حفظ التغييرات', en: 'Save Changes' },
    cancel: { ar: 'إلغاء', en: 'Cancel' },
    deleteAction: { ar: 'حذف', en: 'Delete' },
    viewDetails: { ar: 'عرض التفاصيل', en: 'View Details' },
  },
  verificationBadges: {
    Verified: { ar: 'موثق رسميًا', en: 'Verified' },
    'Needs Review': { ar: 'بحاجة لمراجعة', en: 'Needs Review' },
    'Demo Data': { ar: 'بيانات نموذجية', en: 'Demo Data' },
    Unavailable: { ar: 'غير متاح', en: 'Unavailable' },
  } as Record<VerificationBadge, { ar: string; en: string }>,
  categories: {
    tax: { ar: 'الحوافز الضريبية', en: 'Tax Incentives' },
    customs: { ar: 'الحوافز الجمركية', en: 'Customs Incentives' },
    financial: { ar: 'الحوافز المالية', en: 'Financial Incentives' },
    legislative: { ar: 'التشريعات والضمانات', en: 'Legal Regulations' },
    administrative: { ar: 'التسهيلات الإدارية', en: 'Administrative Facilitation' },
  } as Record<IncentiveCategory, { ar: string; en: string }>,
  statuses: {
    verified_active: { ar: 'ساري وموثق', en: 'Verified Active' },
    historical: { ar: 'حكم تاريخي', en: 'Historical' },
    needs_verification: { ar: 'قيد التحقق الدوري', en: 'Needs Review' },
    unknown: { ar: 'غير معلوم', en: 'Unknown' },
  } as Record<IncentiveStatus, { ar: string; en: string }>,
  priorities: {
    tax: { ar: 'الحوافز الضريبية', en: 'Tax Incentives' },
    customs: { ar: 'الإعفاءات الجمركية', en: 'Customs Exemptions' },
    financial: { ar: 'الحوافز المالية المباشرة', en: 'Financial Incentives' },
    legislative_admin: { ar: 'التسهيلات القانونية والإدارية', en: 'Legal & Administrative Facilities' },
    operating_costs: { ar: 'تكاليف التشغيل والتأسيس', en: 'Operating Costs' },
    geography: { ar: 'الموقع الجغرافي والملاحي', en: 'Geographic Location' },
    infrastructure: { ar: 'البنية التحتية والمرافق', en: 'Infrastructure' },
    logistics: { ar: 'الخدمات اللوجستية وسرعة الإفراج', en: 'Logistics Services' },
    market_access: { ar: 'النفاذ للأسواق واتفاقيات التجارة', en: 'Market Accessibility' },
  } as Record<InvestorPriorityKey, { ar: string; en: string }>,
  // Band names only: no figure here, so a band can never be read as a claim
  // about the investor's own capital. The thresholds live in deriveProjectScale.
  projectScales: {
    small_medium: { ar: 'مشروع صغير إلى متوسط', en: 'Small to medium project' },
    large: { ar: 'مشروع كبير', en: 'Large project' },
    mega_strategic: { ar: 'مشروع ضخم استراتيجي', en: 'Mega strategic project' },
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
