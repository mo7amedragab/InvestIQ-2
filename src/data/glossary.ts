import type { Language, PageId } from '../types';

export interface PlainTerm {
  id: string;
  term: { ar: string; en: string };
  plain: { ar: string; en: string };
  example?: { ar: string; en: string };
}

/**
 * One-line explanations for every term a first-time visitor would not know.
 * Written the way you would explain it to a friend, with no jargon inside.
 */
export const GLOSSARY: PlainTerm[] = [
  {
    id: 'zone',
    term: { ar: 'المنطقة الاقتصادية / المنطقة الحرة', en: 'Economic Zone / Free Zone' },
    plain: {
      ar: 'مساحة محددة من الأرض بتعمل فيها الحكومة قواعد مختلفة عن باقي البلد، عادةً مزايا في الضرايب والجمارك، عشان تجذب شركات تستثمر فيها.',
      en: 'A defined area where the government applies different rules from the rest of the country, usually tax and customs advantages, to attract companies.',
    },
  },
  {
    id: 'sczone',
    term: { ar: 'المنطقة الاقتصادية لقناة السويس (SCZone)', en: 'Suez Canal Economic Zone (SCZone)' },
    plain: {
      ar: 'منطقة كبيرة حوالين قناة السويس في مصر، فيها موانئ ومصانع ومناطق صناعية، ومصر بتديها مزايا ضريبية وجمركية عشان تجذب المستثمرين.',
      en: 'A large zone around the Suez Canal in Egypt with ports and industrial areas, where Egypt offers tax and customs advantages to attract investors.',
    },
  },
  {
    id: 'jafza',
    term: { ar: 'المنطقة الحرة بجبل علي (JAFZA)', en: 'Jebel Ali Free Zone (JAFZA)' },
    plain: {
      ar: 'منطقة حرة كبيرة في دبي حوالين ميناء جبل علي. البضاعة تدخلها وتخرج منها من غير جمارك، والشركات فيها بتدفع ضريبة قليلة أو صفر على الدخل المؤهل.',
      en: 'A large free zone in Dubai around Jebel Ali Port. Goods move in and out without customs duty, and companies pay little or no tax on qualifying income.',
    },
  },
  {
    id: 'incentive',
    term: { ar: 'الحافز الاستثماري', en: 'Investment Incentive' },
    plain: {
      ar: 'أي ميزة بتقدمها المنطقة عشان تشجعك تستثمر فيها: إعفاء من ضريبة، أو من جمارك، أو أرض بسعر أقل، أو تراخيص أسرع. المهم تعرف إن الحافز غالبًا له شروط، مش لكل حد.',
      en: 'Any advantage a zone offers to encourage you to invest: a tax break, a customs exemption, cheaper land, or faster licensing. Most incentives come with conditions, so not every investor qualifies.',
    },
  },
  {
    id: 'customs',
    term: { ar: 'الإعفاء الجمركي', en: 'Customs Exemption' },
    plain: {
      ar: 'إنك تدخل معداتك أو المواد الخام من غير ما تدفع الجمرك اللي بيتدفع عادةً عند الحدود.',
      en: 'Bringing in your machinery or raw materials without paying the duty normally charged at the border.',
    },
  },
  {
    id: 'corporate_tax',
    term: { ar: 'ضريبة الشركات', en: 'Corporate Tax' },
    plain: {
      ar: 'نسبة من أرباح الشركة السنوية بتدفعها للدولة. مش على الإيراد، على الربح الصافي بعد المصاريف.',
      en: 'A share of a company’s annual profit paid to the state. It applies to net profit after costs, not to revenue.',
    },
  },
  {
    id: 'usufruct',
    term: { ar: 'حق الانتفاع', en: 'Usufruct' },
    plain: {
      ar: 'حقك تستخدم الأرض لمدة طويلة (مثلًا 50 سنة) من غير ما تتملكها. زي إيجار طويل جدًا.',
      en: 'Your right to use land for a long period (say 50 years) without owning it. Effectively a very long lease.',
    },
  },
  {
    id: 'golden_license',
    term: { ar: 'الرخصة الذهبية', en: 'Golden License' },
    plain: {
      ar: 'رخصة واحدة بتجمع كل الموافقات لمشروع معين بدل ما تدور على جهة جهة.',
      en: 'A single licence that bundles all the approvals a project needs instead of going body by body.',
    },
  },
  {
    id: 'capex',
    term: { ar: 'رأس المال (CAPEX)', en: 'Capital (CAPEX)' },
    plain: {
      ar: 'الفلوس اللي بتدفعها مرة واحدة في الأول: أرض، مبنى، ماكينات، تجهيزات.',
      en: 'Money you spend once at the start: land, building, machines, fit-out.',
    },
  },
  {
    id: 'opex',
    term: { ar: 'التكاليف التشغيلية (OPEX)', en: 'Operating Costs (OPEX)' },
    plain: {
      ar: 'المصاريف الشهرية والسنوية لتشغيل المشروع: أجور، كهرباء، إيجار، صيانة.',
      en: 'The recurring monthly and yearly costs of running the project: wages, power, rent, maintenance.',
    },
  },
  {
    id: 'npv',
    term: { ar: 'صافي القيمة الحالية (NPV)', en: 'Net Present Value (NPV)' },
    plain: {
      ar: 'طريقة تقارن بيها فلوس هتدخلها في المستقبل بقيمتها النهارده. لو الناتج موجب، المشروع بيضيف قيمة؛ ولو سالب، بيخسر.',
      en: 'A way to compare future money with its value today. A positive result means the project adds value; a negative one means it loses.',
    },
  },
  {
    id: 'irr',
    term: { ar: 'معدل العائد الداخلي (IRR)', en: 'Internal Rate of Return (IRR)' },
    plain: {
      ar: 'نسبة الربح السنوي اللي المشروع بيحققها فعليًا. بتقارنها بمعدل فايدة البنك أو تكلفة القرض: لو أعلى، المشروع يستاهل.',
      en: 'The yearly return the project actually earns. Compare it with a bank rate or loan cost: higher means it is worth doing.',
    },
  },
  {
    id: 'payback',
    term: { ar: 'فترة الاسترداد', en: 'Payback Period' },
    plain: {
      ar: 'عدد السنين اللي محتاجها المشروع يرجّعلك الفلوس اللي دفعتها في الأول.',
      en: 'How many years the project needs to return the money you put in at the start.',
    },
  },
  {
    id: 'reexport',
    term: { ar: 'إعادة التصدير', en: 'Re-export' },
    plain: {
      ar: 'إنك تجيب بضاعة وتطلعها لبلد تانية من غير ما تبيعها في البلد اللي انت فيها.',
      en: 'Bringing goods in and shipping them on to another country without selling them locally.',
    },
  },
  {
    id: 'substance',
    term: { ar: 'الجوهر الاقتصادي', en: 'Economic Substance' },
    plain: {
      ar: 'إن يكون ليك وجود حقيقي في المنطقة: مكتب، موظفين، ومصاريف فعلية. من غيره ممكن تفقد ميزة ضريبية.',
      en: 'Having a real presence in the zone: an office, staff and actual spending. Without it you can lose a tax advantage.',
    },
  },
  {
    id: 'fdi',
    term: { ar: 'الاستثمار الأجنبي المباشر (FDI)', en: 'Foreign Direct Investment (FDI)' },
    plain: {
      ar: 'فلوس مستثمرين من برّه البلد بيدخلوها عشان يملكوا أو يبنوا مشروع، مش مجرد شراء أسهم في البورصة.',
      en: 'Money from investors outside the country to own or build a project, not just to buy shares on an exchange.',
    },
  },
];

export const TERMS_BY_ID: Record<string, PlainTerm> = Object.fromEntries(
  GLOSSARY.map((term) => [term.id, term])
);

/** Short plain-language introduction shown at the top of each working screen. */
export const PAGE_PLAIN_INTROS: Partial<
  Record<
    PageId,
    { title: { ar: string; en: string }; body: { ar: string; en: string }; first: { ar: string; en: string } }
  >
> = {
  landing: {
    title: { ar: 'ابدأ من هنا', en: 'Start here' },
    body: {
      ar: 'المنصة بتساعدك تختار المكان الأنسب لمشروعك بين منطقتين: قناة السويس في مصر وجبل علي في دبي.',
      en: 'The platform helps you choose the right place for your project between two zones: Suez Canal in Egypt and Jebel Ali in Dubai.',
    },
    first: { ar: 'احكي عن مشروعك', en: 'Describe your project' },
  },
  advisor: {
    title: { ar: 'الملف الاستثماري والتوصية', en: 'Investor Profile & Recommendation' },
    body: {
      ar: 'هنا بتحكي عن مشروعك بالعربي العادي، والمنصة تقارن وتحسب المنطقة الأنسب ليك. مش لازم تكون خبير استثمار: جاوب على اللي تعرفه وسيب الباقي.',
      en: 'Here you describe your project in plain words and the platform compares both zones and works out which fits you. You do not need an investment background: answer what you know and leave the rest.',
    },
    first: { ar: 'ابدأ باسم المشروع والنشاط', en: 'Start with the project name and activity' },
  },
  dashboard: {
    title: { ar: 'لوحة التحكم', en: 'Dashboard' },
    body: {
      ar: 'دي نظرة سريعة على حالتك: آخر توصية، مشاريعك المحفوظة، وأرقام المنطقتين. لو أول مرة، ابدأ من «تحليل المشروع».',
      en: 'A quick view of where you stand: your latest recommendation, saved projects and the two zones’ headline figures. First time here? Start with Project Fit.',
    },
    first: { ar: 'افتح تحليل المشروع', en: 'Open Project Fit' },
  },
  zones: {
    title: { ar: 'المنطقتان', en: 'The Two Zones' },
    body: {
      ar: 'تعريف بالمنطقتين: فين بالظبط، فيها إيه من موانئ ومصانع، وأهم القطاعات اللي بتشتغل فيها.',
      en: 'What each zone is: where it sits, which ports and industrial areas it holds, and the sectors that work there.',
    },
    first: { ar: 'اقرأ ملخص كل منطقة', en: 'Read each zone summary' },
  },
  incentives: {
    title: { ar: 'دليل الحوافز', en: 'Incentive Finder' },
    body: {
      ar: 'كل حافز ومعاه: إيه هو بالظبط، مين يقدر يستفيد منه، شروطه، استثناءاته، أساسه القانوني، ومصدره. حافز موجود مش معناه إنك مؤهل له.',
      en: 'Every incentive with what it is, who qualifies, its conditions, exceptions, legal basis and source. An incentive existing does not mean you qualify for it.',
    },
    first: { ar: 'افلتر بالمنطقة أو نوع الحافز', en: 'Filter by zone or incentive type' },
  },
  compare: {
    title: { ar: 'المقارنة بين المنطقتين', en: 'Compare the Two Zones' },
    body: {
      ar: 'مقارنة معيار بمعيار: ضرائب، جمارك، تشريعات، بنية تحتية، لوجستيات، قطاعات، وتكاليف. حرّك وزن أي معيار لو مهم أكتر بالنسبالك، والترتيب بيتغير.',
      en: 'Criterion by criterion: tax, customs, legislation, infrastructure, logistics, sectors and costs. Move any weight that matters more to you and the ranking changes.',
    },
    first: { ar: 'اضبط الأوزان على أولوياتك', en: 'Set the weights to your priorities' },
  },
  indicators: {
    title: { ar: 'المؤشرات الاقتصادية', en: 'Economic Indicators' },
    body: {
      ar: 'أرقام رسمية من 2014 لـ 2026 عن المنطقتين، وكل رقم بتعريفه ومصدره. لو الرقم مش منشور رسميًا، المنصة بتقولك كده بدل ما تخمّن.',
      en: 'Official figures from 2014 to 2026 for both zones, each with its definition and source. When a figure is not officially published, the platform says so instead of estimating.',
    },
    first: { ar: 'اختار المؤشر اللي يهمك', en: 'Pick the indicator you care about' },
  },
  calculator: {
    title: { ar: 'الحاسبة المالية', en: 'Financial Calculator' },
    body: {
      ar: 'بتدخل أرقام مشروعك (رأس المال، الإيراد المتوقع، المصاريف) وتشوف هل المشروع مربح ولا لأ، وامتى ترجّع فلوسك. دي تقديرات مبنية على أرقامك، مش وعد بأرباح.',
      en: 'Enter your project numbers (capital, expected revenue, costs) and see whether it pays off and when you get your money back. These are estimates from your inputs, not a promise of profit.',
    },
    first: { ar: 'ابدأ برأس المال والإيراد المتوقع', en: 'Start with capital and expected revenue' },
  },
  assistant: {
    title: { ar: 'المساعد الذكي', en: 'AI Assistant' },
    body: {
      ar: 'اسأل أي حاجة بالعربي العادي، زي ما بتسأل صاحبك. المساعد بيرد من بيانات المنصة الموثقة بس، وبيقولك «البيانات غير كافية» لو المعلومة مش موجودة، بدل ما يخترع.',
      en: 'Ask anything in plain language, the way you would ask a friend. The assistant answers only from the app’s verified data and says the data is insufficient when it does not know, instead of inventing.',
    },
    first: { ar: 'اكتب سؤالك أو اختار سؤال جاهز', en: 'Type a question or pick a starter' },
  },
  account: {
    title: { ar: 'حسابي', en: 'Account' },
    body: {
      ar: 'بياناتك ومشاريعك المحفوظة ومقارناتك، عشان ترجع لأي تحليل عملته قبل كده.',
      en: 'Your details, saved projects and comparisons, so you can return to any analysis you did before.',
    },
    first: { ar: 'سجّل الدخول لحفظ شغلك', en: 'Sign in to save your work' },
  },
};

export interface JourneyStep {
  id: string;
  page: PageId;
  title: { ar: string; en: string };
  body: { ar: string; en: string };
  action: { ar: string; en: string };
}

/** The path a newcomer follows from "I have an idea" to "this zone fits you". */
export const JOURNEY_STEPS: JourneyStep[] = [
  {
    id: 'profile',
    page: 'advisor',
    title: { ar: '١. احكي عن مشروعك', en: '1. Describe your project' },
    body: {
      ar: 'النشاط، رأس المال، عدد العمالة، الأسواق اللي تستهدفها، وإيه الأهم بالنسبالك (ضرائب؟ جمارك؟ تكاليف؟ سرعة شحن؟).',
      en: 'Activity, capital, headcount, target markets, and what matters most to you (tax, customs, costs, shipping speed).',
    },
    action: { ar: 'افتح الملف الاستثماري', en: 'Open the profile' },
  },
  {
    id: 'compare',
    page: 'compare',
    title: { ar: '٢. شوف المقارنة', en: '2. See the comparison' },
    body: {
      ar: 'المنصة تقارن المنطقتين معيار بمعيار، وترجّح اللي يهمك، وتطلعلك المنطقة الأنسب مع أسبابها.',
      en: 'The platform compares both zones criterion by criterion, weights what matters to you, and shows the better fit with its reasons.',
    },
    action: { ar: 'شوف المقارنة', en: 'Open the comparison' },
  },
  {
    id: 'simulate',
    page: 'advisor',
    title: { ar: '٣. جرّب سيناريوهات', en: '3. Try scenarios' },
    body: {
      ar: 'غيّر رأس المال أو النشاط أو الأولويات وشوف التوصية بتتغير إزاي وليه. القرار بيبقى أوضح لما تشوف البدائل.',
      en: 'Change capital, activity or priorities and watch the recommendation move, and why. Seeing alternatives makes the decision clearer.',
    },
    action: { ar: 'افتح المحاكي', en: 'Open the simulator' },
  },
  {
    id: 'report',
    page: 'advisor',
    title: { ar: '٤. نزّل التقرير', en: '4. Take the report' },
    body: {
      ar: 'تقرير بمشروعك والنتيجة والأسباب والمصادر والبيانات غير المتاحة، تقدر تطبعه أو تحفظه وتاخده معاك.',
      en: 'A report with your project, the result, the reasons, the sources and the missing data that you can print or save.',
    },
    action: { ar: 'افتح التقرير', en: 'Open the report' },
  },
];

export function plainPageIntro(page: PageId, lang: Language) {
  const intro = PAGE_PLAIN_INTROS[page];
  if (!intro) return null;
  return { title: intro.title[lang], body: intro.body[lang], first: intro.first[lang] };
}
