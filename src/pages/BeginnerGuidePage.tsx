import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  BotMessageSquare,
  Calculator,
  Compass,
  Lightbulb,
  Scale,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { Language, PageId } from '../types';
import { MotionButton } from '../components/MotionPrimitives';

interface BeginnerGuidePageProps {
  lang: Language;
  onNavigate: (page: PageId) => void;
  onAskAssistant?: (prompt: string) => void;
}

type TermCategory = 'all' | 'returns' | 'costs' | 'incentives' | 'zones';

interface GlossaryTerm {
  id: string;
  code: string;
  category: Exclude<TermCategory, 'all'>;
  title: { ar: string; en: string };
  categoryLabel: { ar: string; en: string };
  colloquial: { ar: string; en: string };
  standardArabic: { ar: string; en: string };
  example: { ar: string; en: string };
  ruleOfThumb: { ar: string; en: string };
  targetPage: PageId;
  targetLabel: { ar: string; en: string };
  assistantPrompt: { ar: string; en: string };
}

const CATEGORY_TABS: { id: TermCategory; label: { ar: string; en: string } }[] = [
  { id: 'all', label: { ar: 'كل المصطلحات', en: 'All Terms' } },
  { id: 'returns', label: { ar: 'الأرباح والعوائد', en: 'Profit & Returns' } },
  { id: 'costs', label: { ar: 'التكاليف والمصاريف', en: 'Costs & Expenses' } },
  { id: 'incentives', label: { ar: 'الضرائب والحوافز', en: 'Taxes & Incentives' } },
  { id: 'zones', label: { ar: 'المناطق والتراخيص', en: 'Zones & Licenses' } },
];

const GLOSSARY_TERMS: GlossaryTerm[] = [
  {
    id: 'roi',
    code: 'ROI',
    category: 'returns',
    title: {
      ar: 'العائد على الاستثمار (Return on Investment)',
      en: 'ROI — Return on Investment',
    },
    categoryLabel: { ar: 'الأرباح والعوائد', en: 'Profit & Returns' },
    colloquial: {
      ar: 'ببساطة: «دفعت كام وكسبت كام في المية فوق فلوسي؟». لو حطيت 100 ألف دولار في مشروع وطلّعلك صافي مكسب 30 ألف دولار في السنة، يبقى عائدك 30% في السنة — رقم مباشر وسهل تقارنه بأي مشروع تاني.',
      en: 'In plain words: how much net profit you make compared to the money you put in, shown as a simple percentage.',
    },
    standardArabic: {
      ar: 'نسبة مئوية تقيس صافي الربح المحقق مقارنة بإجمالي رأس المال المستثمر، وتُستخدم للمقارنة السريعة بين كفاءة الفرص الاستثمارية.',
      en: 'A simple percentage measuring net gain relative to total invested capital for quick side-by-side comparison.',
    },
    example: {
      ar: 'مثال: استثمرت 100,000$، وكسبت صافي ربح 25,000$ خلال السنة ← ROI السنوي = 25%.',
      en: 'Example: Invest $100,000 and earn $25,000 net profit in a year → Annual ROI = 25%.',
    },
    ruleOfThumb: {
      ar: 'قاعدة سريعة: كل ما يزيد عن فائدة البنك ومعدل التضخم يكون مشروعًا جذابًا.',
      en: 'Rule of thumb: Aim well above bank deposit rates and inflation to justify business risk.',
    },
    targetPage: 'calculator',
    targetLabel: { ar: 'احسب ROI لمشروعك', en: 'Calculate Your ROI' },
    assistantPrompt: {
      ar: 'اشرحلي ببساطة إيه هو ROI جيد لمشروع صناعي أو تجاري صغير في مصر أو دبي؟',
      en: 'Explain what a healthy ROI looks like for a small project in SCZone vs JAFZA.',
    },
  },
  {
    id: 'irr',
    code: 'IRR',
    category: 'returns',
    title: {
      ar: 'معدل العائد الداخلي (Internal Rate of Return)',
      en: 'IRR — Internal Rate of Return',
    },
    categoryLabel: { ar: 'الأرباح والعوائد', en: 'Profit & Returns' },
    colloquial: {
      ar: 'تخيّل إن مشروعك عبارة عن «حساب بنكي» بيديك نسبة فائدة سنوية مركّبة على مدار 5 أو 7 سنين. الـ IRR هو الفائدة السنوية الحقيقية اللي مشروعك بيطلّعها بعد حساب توقيت الفلوس — يعني الكاش اللي يجيلك السنة الجاية قيمته أعلى من اللي هيجيلك بعد 5 سنين.',
      en: 'Think of IRR as the true yearly compound interest rate your business earns over its full life, accounting for when cash arrives.',
    },
    standardArabic: {
      ar: 'معدل النمو السنوي المركب الفعلي للتدفقات النقدية الداخلة والخارجة للمشروع، وهو المعيار الأدق لمقارنة المشروع بتكلفة التمويل أو عوائد البنوك.',
      en: 'The annualized compound rate of return across multi-year cash flows, taking the time value of money into account.',
    },
    example: {
      ar: 'مثال: حطيت 1,000,000$، وجالك أرباح متزايدة على 5 سنين؛ لو طلع IRR = 22% بينما البنك بيدي 12%، فالمشروع أنجح بوضوح.',
      en: 'Example: $1M upfront returning growing cash over 5 years might yield 22% IRR vs. a 12% bank benchmark.',
    },
    ruleOfThumb: {
      ar: 'قاعدة سريعة: لازم IRR يكون أعلى من معدل الخصم (WACC) عشان المشروع يكسب فعليًا.',
      en: 'Rule of thumb: Your IRR must beat your discount rate (WACC) for the project to create real value.',
    },
    targetPage: 'calculator',
    targetLabel: { ar: 'شوف الـ IRR في الحاسبة', en: 'See IRR in Calculator' },
    assistantPrompt: {
      ar: 'إيه الفرق بين IRR و ROI بالعامية وامتى اعتمد على كل واحد فيهم؟',
      en: 'What is the practical difference between IRR and ROI in simple terms?',
    },
  },
  {
    id: 'capex',
    code: 'CAPEX',
    category: 'costs',
    title: {
      ar: 'التكلفة الاستثمارية التأسيسية (Capital Expenditure)',
      en: 'CAPEX — Capital Expenditure',
    },
    categoryLabel: { ar: 'التكاليف والمصاريف', en: 'Costs & Expenses' },
    colloquial: {
      ar: 'دي «فلوس البداية والتأسيس» اللي بتدفعها عشان المشروع يقف على رجله قبل ما تبيع أول قطعة: حق الأرض، بناء الهنجر أو المصنع، الماكينات، الأجهزة، والتجهيزات. بتدفعها غالبًا مرة واحدة في الأول.',
      en: 'This is your upfront setup bill to get the doors open: machinery, factory fit-out, warehouse racking, equipment, and vehicles.',
    },
    standardArabic: {
      ar: 'النفقات الرأسمالية التي تُدفع لمرة واحدة أو على مراحل تأسيسية لشراء أو تطوير الأصول طويلة الأجل (مثل المعدات والمباني والآلات).',
      en: 'Upfront long-term investments used to acquire, build, or upgrade physical assets such as machinery, buildings, and equipment.',
    },
    example: {
      ar: 'مثال: تجهيز مخزن بـ 120,000$ + شراء ماكينات بـ 180,000$ = CAPEX قيمته 300,000$.',
      en: 'Example: Warehouse fit-out ($120,000) + machinery ($180,000) = $300,000 total CAPEX.',
    },
    ruleOfThumb: {
      ar: 'قاعدة سريعة: في قانون 72 بمصر (القطاع أ)، نص الـ CAPEX ممكن يتخصم من ضرائب أرباحك لاحقًا!',
      en: 'Rule of thumb: In SCZone Sector A, up to 50% of CAPEX can shield future corporate tax.',
    },
    targetPage: 'advisor',
    targetLabel: { ar: 'حدد ميزانية CAPEX لمشروعك', en: 'Set Budget in Guide' },
    assistantPrompt: {
      ar: 'إزاي أحسب الـ CAPEX التقديري لمشروع صغير من غير ما أنسى مصاريف مخفية؟',
      en: 'How should a beginner estimate CAPEX accurately without missing hidden setup costs?',
    },
  },
  {
    id: 'opex',
    code: 'OpEx',
    category: 'costs',
    title: {
      ar: 'المصاريف التشغيلية اليومية (Operating Expenses)',
      en: 'OpEx — Operating Expenses',
    },
    categoryLabel: { ar: 'التكاليف والمصاريف', en: 'Costs & Expenses' },
    colloquial: {
      ar: 'دي «مصاريف المشي والشغل كل شهر وكل سنة» عشان الباب يفضل مفتوح: مرتبات الموظفين، الإيجار، الكهرباء والمياه، الخامات، الصيانة، والشحن. لو CAPEX هو ثمن العربية، فالـ OpEx هو البنزين والصيانة.',
      en: 'Your recurring monthly/yearly bills to keep the business running: salaries, rent, electricity, raw materials, shipping, and maintenance.',
    },
    standardArabic: {
      ar: 'التكاليف الجارية والمتكررة اللازمة لتشغيل المشروع يوميًا، وتُطرح سنويًا من الإيرادات للوصول إلى الربح التشغيلي.',
      en: 'Ongoing day-to-day costs required to run a business, subtracted annually from revenue to calculate operating profit.',
    },
    example: {
      ar: 'مثال: إيجار ومرافق وعمالة وشحن = 40,000$ شهريًا ← OpEx سنوي = 480,000$.',
      en: 'Example: Rent + payroll + utilities + shipping = $40,000/month → $480,000 annual OpEx.',
    },
    ruleOfThumb: {
      ar: 'قاعدة سريعة: ميزة مصر الكبرى هي انخفاض OpEx (العمالة والطاقة)، وميزة دبي هي سرعة اللوجستيات.',
      en: 'Rule of thumb: SCZone typically lowers labor/energy OpEx, while JAFZA excels in logistics speed.',
    },
    targetPage: 'compare',
    targetLabel: { ar: 'قارن التكاليف بين مصر ودبي', en: 'Compare Egypt vs. Dubai Costs' },
    assistantPrompt: {
      ar: 'قارنلي مصاريف التشغيل (OpEx) بين قناة السويس وجبل علي لمشروع تجميع أو تخزين.',
      en: 'Compare typical OpEx differences between SCZone and JAFZA for a small assembly or logistics project.',
    },
  },
  {
    id: 'payback',
    code: 'Payback',
    category: 'returns',
    title: {
      ar: 'فترة الاسترداد (Payback Period)',
      en: 'Payback Period',
    },
    categoryLabel: { ar: 'الأرباح والعوائد', en: 'Profit & Returns' },
    colloquial: {
      ar: 'سؤال كل مستثمر قبل ما ينام: «فلوسي اللي دفعتها في الأول هترجعلي في جيبي بعد كام سنة بالظبط؟». بعد ما تعدي الفترة دي، أي مكسب بيدخل جيبك بيبقى ربح صافي ومشروعك مبقاش خسران ولا مليم.',
      en: 'The simplest safety question: how many years until your accumulated profits pay back 100% of your initial cash outlay?',
    },
    standardArabic: {
      ar: 'المدة الزمنية اللازمة لتغطية التكلفة الاستثمارية الأولية (CAPEX) بالكامل من صافي التدفقات النقدية التراكمية للمشروع.',
      en: 'The time required for cumulative net cash inflows to recover the initial capital investment.',
    },
    example: {
      ar: 'مثال: صرفت 200,000$ وبيجيلك صافي كاش 50,000$ كل سنة ← فترة الاسترداد = 4 سنوات.',
      en: 'Example: Spend $200,000 upfront and generate $50,000/year net cash → Payback = 4 years.',
    },
    ruleOfThumb: {
      ar: 'قاعدة سريعة: كلما قصرت فترة الاسترداد (مثل 2 إلى 4 سنوات)، قلت مخاطرة المشروع.',
      en: 'Rule of thumb: Shorter payback periods (2–4 years) sharply reduce investor risk.',
    },
    targetPage: 'calculator',
    targetLabel: { ar: 'اعرف هترجع فلوسك امتى', en: 'Check Your Payback Years' },
    assistantPrompt: {
      ar: 'إيه مدة الاسترداد (Payback) الطبيعية للمشاريع الصناعية والتجارية؟',
      en: 'What is a realistic payback period for small industrial vs. trading projects?',
    },
  },
  {
    id: 'npv',
    code: 'NPV',
    category: 'returns',
    title: {
      ar: 'صافي القيمة الحالية (Net Present Value)',
      en: 'NPV — Net Present Value',
    },
    categoryLabel: { ar: 'الأرباح والعوائد', en: 'Profit & Returns' },
    colloquial: {
      ar: 'المليون جنيه أو دولار النهارده يشتروا أكتر من مليون بعد 5 سنين عشان التضخم والفرصة الضائعة. الـ NPV بيحسبلك كل أرباح الـ 7 سنين الجايين بقيمة «النهارده» ويطرح منها اللي دفعته؛ لو طلع رقم بالموجب (+): مبروك مشروعك بيكسب فعليًا!',
      en: 'Cash today is worth more than cash 5 years from now. NPV translates all future profits into today’s money and subtracts your startup cost—positive means real wealth created.',
    },
    standardArabic: {
      ar: 'الفرق بين القيمة الحالية للتدفقات النقدية المستقبلية (بعد خصمها بمعدل الخصم) وبين التكلفة الاستثمارية الأولية للمشروع.',
      en: 'Total present value of future net cash flows discounted at your required return rate, minus initial CAPEX.',
    },
    example: {
      ar: 'مثال: أرباح السنين الجاية بتساوي النهارده 650,000$، وإنت دفعت 500,000$ ← NPV = +150,000$ (مربح).',
      en: 'Example: Future cash flows worth $650,000 today minus $500,000 startup cost = +$150,000 NPV.',
    },
    ruleOfThumb: {
      ar: 'قاعدة سريعة: NPV موجب (+) = اقبل الدراسة؛ NPV سالب (−) = العائد أقل من المطلوب.',
      en: 'Rule of thumb: Positive NPV creates value above your hurdle rate; negative NPV destroys value.',
    },
    targetPage: 'calculator',
    targetLabel: { ar: 'احسب الـ NPV في الحاسبة المتقدمة', en: 'Calculate NPV' },
    assistantPrompt: {
      ar: 'يعني إيه لو الـ NPV طلع بالسالب في الحاسبة حتى لو الأرباح السنوية بالموجب؟',
      en: 'Why can NPV be negative even when annual cash profits look positive?',
    },
  },
  {
    id: 'ebitda',
    code: 'EBITDA',
    category: 'costs',
    title: {
      ar: 'الربح التشغيلي الأساسي (EBITDA)',
      en: 'EBITDA — Operating Cash Earnings',
    },
    categoryLabel: { ar: 'التكاليف والمصاريف', en: 'Costs & Expenses' },
    colloquial: {
      ar: 'ده «الربح الصافي من الشغل نفسه» قبل ما ندخل في حسابات الضرائب، الفوائد البنكية، أو الإهلاك الدفتري. يعني بعت بكام ناقص مصاريف التشغيل اليومية (OpEx)؛ وده أنقى رقم يورّيك شغلك بيكسب ولا لأ.',
      en: 'Your core business profit before taxes, loan interest, and accounting depreciation—simply Sales minus OpEx.',
    },
    standardArabic: {
      ar: 'الأرباح قبل خصم الفوائد والضرائب والإهلاك والاستهلاك، وتساوي إجمالي الإيرادات مطروحًا منها المصروفات التشغيلية المباشرة.',
      en: 'Earnings Before Interest, Taxes, Depreciation, and Amortization—measuring pure operating profitability.',
    },
    example: {
      ar: 'مثال: مبيعاتك 100,000$ ومصاريف التشغيل 65,000$ ← EBITDA = 35,000$.',
      en: 'Example: $100,000 annual revenue minus $65,000 OpEx = $35,000 EBITDA.',
    },
    ruleOfThumb: {
      ar: 'قاعدة سريعة: المستثمرون والبنوك يقيّمون صحة المشروع من هامش الـ EBITDA أولًا.',
      en: 'Rule of thumb: Investors look at EBITDA margin first to judge operational strength.',
    },
    targetPage: 'calculator',
    targetLabel: { ar: 'اعرف ربح التشغيل في الحاسبة', en: 'See EBITDA in Calculator' },
    assistantPrompt: {
      ar: 'إيه الفرق بين EBITDA وصافي الربح اللي في جيبي آخر السنة؟',
      en: 'What is the difference between EBITDA and final net cash profit?',
    },
  },
  {
    id: 'wacc',
    code: 'WACC / الخصم',
    category: 'costs',
    title: {
      ar: 'معدل الخصم / تكلفة رأس المال (Discount Rate / WACC)',
      en: 'Discount Rate / WACC',
    },
    categoryLabel: { ar: 'التكاليف والمصاريف', en: 'Costs & Expenses' },
    colloquial: {
      ar: 'ده «أقل نسبة مكسب إنت راضي بيها» عشان متقولش ياريتني سبت فلوسي في البنك أو في أذون خزانة بدون وجع دماغ! كل ما المخاطرة في السوق أو تكلفة القرض تزيد، بترفع الرقم ده.',
      en: 'Your minimum acceptable yearly return—the “hurdle rate” a project must beat compared to safer alternatives or loan costs.',
    },
    standardArabic: {
      ar: 'معدل العائد الأدنى المطلوب لتغطية تكلفة التمويل والمخاطر وفرصة الاستثمار البديل، ويُستخدم لخصم التدفقات النقدية المستقبلية.',
      en: 'Weighted Average Cost of Capital / hurdle rate used to discount future cash flows into present value.',
    },
    example: {
      ar: 'مثال: لو البديل الآمن بيديك 10% وتكلفة المخاطرة 2% ← معدل الخصم المطلوب = 12%.',
      en: 'Example: 10% financing cost + 2% risk buffer = 12% discount rate.',
    },
    ruleOfThumb: {
      ar: 'قاعدة سريعة: الافتراضي في المنصة 12% بالدولار، وتقدر تغيّره حسب تمويلك.',
      en: 'Rule of thumb: Default is 12% for USD models; adjust higher if borrowing at high rates.',
    },
    targetPage: 'calculator',
    targetLabel: { ar: 'جرّب تغيير معدل الخصم', en: 'Adjust Discount Rate' },
    assistantPrompt: {
      ar: 'أحط معدل الخصم (WACC) كام في الحاسبة لو بموّل مشروعي من فلوسي الشخصية؟',
      en: 'What discount rate should I use if my project is 100% self-funded?',
    },
  },
  {
    id: 'depreciation',
    code: 'D&A / الإهلاك',
    category: 'costs',
    title: {
      ar: 'الإهلاك السنوي للأصول (Depreciation)',
      en: 'Depreciation (D&A)',
    },
    categoryLabel: { ar: 'التكاليف والمصاريف', en: 'Costs & Expenses' },
    colloquial: {
      ar: 'الماكينات والمعدات اللي اشتريتها بتقدم مع الشغل، فالمحاسب بيقسّم ثمنها على كام سنة كمصروف «دفتري» (مبتطلعش فيه كاش من جيبك)، بس ميزته إنه بيقلل الوعاء الضريبي فيقلل الضريبة اللي بتدفعها.',
      en: 'An accounting deduction spreading the upfront cost of equipment over its useful years—it isn’t extra cash out, but it reduces taxable income.',
    },
    standardArabic: {
      ar: 'توزيع تكلفة الأصول الرأسمالية على عمرها الإنتاجي؛ وهو مصروف غير نقدي يخفض الربح الخاضع للضريبة وبالتالي يقلل الضريبة المستحقة.',
      en: 'Non-cash allocation of CAPEX over useful asset life that lowers taxable profit and reduces corporate tax liability.',
    },
    example: {
      ar: 'مثال: ماكينة بـ 100,000$ وعمرها 5 سنين ← إهلاك دفتري 20,000$ سنويًا يقلل ضرائبك.',
      en: 'Example: $100,000 machine depreciated over 5 years shields $20,000/yr of taxable profit.',
    },
    ruleOfThumb: {
      ar: 'قاعدة سريعة: في جبل علي (ضريبة 0% مؤهل) الإهلاك لا يغير الضريبة، عكس المناطق الخاضعة للضريبة.',
      en: 'Rule of thumb: Matters where corporate tax > 0% (like SCZone); neutral at 0% Qualifying tax.',
    },
    targetPage: 'calculator',
    targetLabel: { ar: 'جرّب الإهلاك في الحاسبة', en: 'Test Depreciation in Calculator' },
    assistantPrompt: {
      ar: 'ليه الإهلاك الدفتري بيزوّد صافي الكاش اللي بيفضل في المشروع؟',
      en: 'How does non-cash depreciation increase after-tax net cash flow?',
    },
  },
  {
    id: 'sector-a',
    code: 'قانون 72 (قطاع أ)',
    category: 'incentives',
    title: {
      ar: 'الخصم الضريبي 50% على الأصول — قانون 72 (SCZone)',
      en: 'Sector A 50% CAPEX Tax Shield (Law 72/2017)',
    },
    categoryLabel: { ar: 'الضرائب والحوافز', en: 'Taxes & Incentives' },
    colloquial: {
      ar: 'حافز قوي جدًا في المنطقة الاقتصادية لقناة السويس: الدولة بتقولك «خصم 50% من فلوس المصنع والتأسيس (CAPEX) من ضرائب أرباحك خلال أول 7 سنين» — بشرط السقف القانوني 80% من رأس المال المدفوع.',
      en: 'A flagship SCZone incentive: deduct 50% of your investment costs from corporate taxes over up to 7 years (capped at 80% of paid-up capital).',
    },
    standardArabic: {
      ar: 'خصم ضريبي استثماري يعادل 50% من التكاليف الاستثمارية للمشروعات في القطاع (أ) مثل قناة السويس، يُخصم من صافي الأرباح الخاضعة للضريبة حتى 7 سنوات وبحد أقصى 80% من رأس المال المدفوع.',
      en: 'Egypt Investment Law 72/2017 Article 11 incentive deducting 50% of CAPEX against taxable income for up to 7 years, capped at 80% of paid-up capital.',
    },
    example: {
      ar: 'مثال: أسست مصنعًا بـ 1,000,000$ في SCZone ← ليك رصيد خصم ضريبي يصل إلى 500,000$ يوفر عليك ضرائب سنوية.',
      en: 'Example: $1,000,000 factory CAPEX in SCZone generates up to $500,000 in deductible tax shield.',
    },
    ruleOfThumb: {
      ar: 'قاعدة سريعة: كل ما رأس مالك التأسيسي كبير، ميزة القطاع (أ) بتوفر لك كاش ضخم في أول 7 سنين.',
      en: 'Rule of thumb: Capital-intensive factories get the biggest cash boost from Law 72.',
    },
    targetPage: 'incentives',
    targetLabel: { ar: 'استكشف حوافز قانون 72', en: 'Explore Law 72 Incentives' },
    assistantPrompt: {
      ar: 'إيه شروط الحصول على خصم الـ 50% بتاع القطاع أ في قناة السويس لمشروع صغير؟',
      en: 'What are the exact eligibility conditions for SCZone Sector A 50% tax deduction?',
    },
  },
  {
    id: 'qfzp-0',
    code: '0% مؤهل (JAFZA)',
    category: 'incentives',
    title: {
      ar: 'إعفاء ضريبي 0% للدخل المؤهل (Qualifying Free Zone)',
      en: '0% Qualifying Free Zone Corporate Tax (JAFZA)',
    },
    categoryLabel: { ar: 'الضرائب والحوافز', en: 'Taxes & Incentives' },
    colloquial: {
      ar: 'في جبل علي بدبي، لو شغلك تصنيع أو تجارة دولية أو لوجستيات مع شركات أو تصدير بره الإمارات، ضريبة الشركات بتبقى 0% على الأرباح المؤهلة — بشرط وجود مكتب/مقر حقيقي وموظفين في المنطقة الحرة.',
      en: 'In JAFZA, qualifying income from manufacturing, distribution, logistics, or B2B international trade pays 0% UAE corporate tax when substance rules are met.',
    },
    standardArabic: {
      ar: 'معاملة ضريبية بنسبة 0% بموجب قانون ضريبة الشركات الإماراتي للشخص المؤهل في المنطقة الحرة (QFZP) عند استيفاء متطلبات الوجود الاقتصادي والأنشطة المؤهلة.',
      en: '0% UAE Corporate Tax rate for a Qualifying Free Zone Person (QFZP) conducting qualifying activities with adequate economic substance.',
    },
    example: {
      ar: 'مثال: حققت ربحًا مؤهلًا 200,000$ في JAFZA ← الضريبة المستحقة = 0$ على هذا النشاط.',
      en: 'Example: $200,000 qualifying profit in JAFZA → $0 corporate tax.',
    },
    ruleOfThumb: {
      ar: 'قاعدة سريعة: ممتاز لمراكز التصدير وإعادة التوزيع الإقليمية وشركات التجارة الدولية.',
      en: 'Rule of thumb: Best suited for regional distribution hubs and export-oriented companies.',
    },
    targetPage: 'incentives',
    targetLabel: { ar: 'شوف شروط الإعفاء في جافزا', en: 'Check JAFZA Tax Rules' },
    assistantPrompt: {
      ar: 'امتى شركتي في جبل علي تاخد ضريبة 0% وامتى تدفع 9%؟',
      en: 'When does a JAFZA company qualify for 0% corporate tax versus 9%?',
    },
  },
  {
    id: 'non-qualifying-9',
    code: '9% غير مؤهل',
    category: 'incentives',
    title: {
      ar: 'ضريبة 9% للأنشطة غير المؤهلة (UAE Corporate Tax)',
      en: '9% Non-Qualifying Tax Rate (UAE)',
    },
    categoryLabel: { ar: 'الضرائب والحوافز', en: 'Taxes & Incentives' },
    colloquial: {
      ar: 'لو شركتك في جبل علي وبتبيع مباشرة للأفراد جوه السوق الإماراتي أو نشاطها مش ضمن القائمة المؤهلة وتخطّت حد السماح، الجزء ده بيتحاسب بضريبة 9% — عشان كده ماينفعش تفترض دايمًا إن الضريبة 0% تلقائيًا.',
      en: 'Not every JAFZA activity gets 0%: direct retail sales to individuals or non-qualifying local income above thresholds face 9% UAE corporate tax.',
    },
    standardArabic: {
      ar: 'نسبة الضريبة القياسية في دولة الإمارات (9%) التي تُطبق على الدخل غير المؤهل أو عند عدم استيفاء شروط الشخص المؤهل في المنطقة الحرة.',
      en: 'Standard 9% UAE corporate tax rate applied to non-qualifying income or when de-minimis substance thresholds are breached.',
    },
    example: {
      ar: 'مثال: ربح غير مؤهل بقيمة 100,000$ ← يدفع ضريبة 9,000$ (بخلاف الإعفاءات التشريعية إن وجدت).',
      en: 'Example: $100,000 non-qualifying profit incurs $9,000 corporate tax.',
    },
    ruleOfThumb: {
      ar: 'قاعدة سريعة: تقدر تقارن الحالتين (0% و 9%) بضغطة زر داخل حاسبة المنصة.',
      en: 'Rule of thumb: Toggle 0% vs. 9% inside our calculator to stress-test your JAFZA model.',
    },
    targetPage: 'calculator',
    targetLabel: { ar: 'قارن بين 0% و 9% في الحاسبة', en: 'Test 0% vs 9% in Calculator' },
    assistantPrompt: {
      ar: 'إيه الأنشطة اللي تخلي شركتي في دبي تدفع 9% ضريبة بدل 0%؟',
      en: 'Which revenue streams trigger the 9% tax rate in Dubai free zones?',
    },
  },
  {
    id: 'usufruct',
    code: 'حق الانتفاع',
    category: 'zones',
    title: {
      ar: 'نظام حق الانتفاع بالأرض (Usufruct)',
      en: 'Land Usufruct Lease',
    },
    categoryLabel: { ar: 'المناطق والتراخيص', en: 'Zones & Licenses' },
    colloquial: {
      ar: 'بدل ما تجمد جزء كبير من فلوسك في شراء قطعة أرض في البداية، المنطقة بتديك الأرض «بحق انتفاع» طويل (مثلاً 25 إلى 50 سنة قابلة للتجديد) بإيجار سنوي — فتوفّر سيولتك للماكينات والشغل.',
      en: 'Instead of tying up huge cash buying land upfront, you lease industrial land long-term (25–50 years) and keep capital for machines and stock.',
    },
    standardArabic: {
      ar: 'عقد استغلال طويل الأجل للأراضي الصناعية واللوجستية مقابل قيمة إيجارية سنوية، دون الحاجة لتملّك الرقبة العقارية للأرض.',
      en: 'Long-term legal right to build on and operate industrial/logistics land for an annual fee without full freehold purchase.',
    },
    example: {
      ar: 'مثال: مصنع صغير يوفّر ثمن شراء الأرض ويستغل التمويل في خطوط الإنتاج مقابل حق انتفاع سنوي مرن.',
      en: 'Example: Conserves upfront CAPEX for machinery while securing 25–50 year site stability.',
    },
    ruleOfThumb: {
      ar: 'قاعدة سريعة: متوفر في كلٍ من SCZone (حتى 50 سنة) وJAFZA عبر عقود الإيجار الصناعي.',
      en: 'Rule of thumb: Standard across both SCZone (up to 50 yrs) and JAFZA industrial plots.',
    },
    targetPage: 'zones',
    targetLabel: { ar: 'استكشف خصائص المنطقتين', en: 'Explore Both Zones' },
    assistantPrompt: {
      ar: 'الفرق إيه بين حق الانتفاع في قناة السويس والإيجار طويل الأجل في جبل علي؟',
      en: 'Compare land lease terms in SCZone vs JAFZA.',
    },
  },
  {
    id: 'golden-license',
    code: 'الرخصة الذهبية',
    category: 'zones',
    title: {
      ar: 'الرخصة الذهبية للمستثمر (Golden License — مصر)',
      en: 'Egypt Golden License (Single Approval)',
    },
    categoryLabel: { ar: 'المناطق والتراخيص', en: 'Zones & Licenses' },
    colloquial: {
      ar: 'دي رخصة «تختصر كل الورق في موافقة واحدة» من مجلس الوزراء في مصر للمشروعات الاستراتيجية أو الخضراء أو الكبرى: بتاخد بها موافقة البناء والتشغيل والأرض من شباك واحد بدل ما تلف على عشرات الجهات.',
      en: 'A single cabinet-level approval in Egypt covering land allocation, building permits, and operation for strategic or green projects—skipping multi-agency queues.',
    },
    standardArabic: {
      ar: 'موافقة واحدة شاملة لإقامة وتشغيل المشروع وإدارته بموجب المادة 20 من قانون الاستثمار المصري، تشمل تراخيص البناء وتخصيص الأراضي.',
      en: 'Unified single-window approval under Egypt Investment Law Article 20 bundling land, construction, and operating licenses.',
    },
    example: {
      ar: 'مثال: مشروع هيدروجين أخضر أو تصنيع تصديري يختصر شهورًا من التراخيص في موافقة واحدة.',
      en: 'Example: Green energy or export manufacturing plants cut permitting timelines significantly.',
    },
    ruleOfThumb: {
      ar: 'قاعدة سريعة: متاحة للمشروعات الاستراتيجية في SCZone؛ للمشاريع الصغيرة يوجد الشباك الواحد العادي.',
      en: 'Rule of thumb: Targets strategic/industrial scale; SMEs still benefit from SCZone one-stop licensing.',
    },
    targetPage: 'zones',
    targetLabel: { ar: 'تعرف على مزايا SCZone', en: 'Explore SCZone Setup' },
    assistantPrompt: {
      ar: 'هل مشروعي الصغير يقدر ياخد الرخصة الذهبية ولا التأسيس بالشباك الواحد أسهل؟',
      en: 'Is the Golden License for SMEs or should small investors use SCZone single-window licensing?',
    },
  },
  {
    id: 'sea-air',
    code: 'الممر البحري-الجوي',
    category: 'zones',
    title: {
      ar: 'الممر البحري-الجوي والمتطلبات الجوهرية (JAFZA)',
      en: 'Sea–Air Corridor & Economic Substance',
    },
    categoryLabel: { ar: 'المناطق والتراخيص', en: 'Zones & Licenses' },
    colloquial: {
      ar: 'أكبر ميزة لوجستية في جبل علي: البضاعة توصل بالباخرة لميناء جبل علي، وفي أقل من ساعات تتشحن بالطيارة من مطار آل مكتوم الدولي! ومعاها «المتطلبات الجوهرية» يعني لازم يكون عندك مقر وموظفين حقيقيين في دبي مش مجرد ورق.',
      en: 'JAFZA’s signature logistics link moving sea freight from Jebel Ali Port to Al Maktoum Air Cargo within hours—paired with real local office/staff substance rules.',
    },
    standardArabic: {
      ar: 'الربط المباشر عالي السرعة بين الميناء البحري ومطار آل مكتوم في دبي، مع التزام الشركات بوجود فعلي (مقر وموظفون ونفقات تشغيلية حقيقية) داخل المنطقة الحرة للاستفادة من الإعفاء.',
      en: 'Integrated sea-to-air freight corridor in Dubai combined with UAE Economic Substance requirements for tax eligibility.',
    },
    example: {
      ar: 'مثال: استيراد إلكترونيات من آسيا بحرًا وإعادة شحنها جوًا لأوروبا وأفريقيا في نفس اليوم.',
      en: 'Example: Sea-import electronics from Asia and air-dispatch across Europe/Africa the same day.',
    },
    ruleOfThumb: {
      ar: 'قاعدة سريعة: لا تنشئ شركة «على الورق» في أي منطقة حرة؛ تأكد أن لديك تشغيلًا فعليًا.',
      en: 'Rule of thumb: Always match tax benefits with real local staff, warehouse, or office presence.',
    },
    targetPage: 'compare',
    targetLabel: { ar: 'قارن الموانئ واللوجستيات', en: 'Compare Port Logistics' },
    assistantPrompt: {
      ar: 'ما هي المتطلبات الجوهرية المطلوبة في جبل علي عشان أستفيد من ضريبة 0%؟',
      en: 'What economic substance rules must be satisfied in JAFZA for 0% corporate tax?',
    },
  },
];

export const BeginnerGuidePage: React.FC<BeginnerGuidePageProps> = ({
  lang,
  onNavigate,
  onAskAssistant,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<TermCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

  const filteredTerms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return GLOSSARY_TERMS.filter((term) => {
      if (selectedCategory !== 'all' && term.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        term.code.toLowerCase().includes(q) ||
        term.title.ar.toLowerCase().includes(q) ||
        term.title.en.toLowerCase().includes(q) ||
        term.colloquial.ar.toLowerCase().includes(q) ||
        term.standardArabic.ar.toLowerCase().includes(q) ||
        term.standardArabic.en.toLowerCase().includes(q)
      );
    });
  }, [selectedCategory, searchQuery]);

  const handleAskTerm = (promptText: string) => {
    if (onAskAssistant) {
      onAskAssistant(promptText);
    } else {
      onNavigate('assistant');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-[#0B192C] text-white rounded-2xl p-6 sm:p-8 border border-slate-800 space-y-5"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
              <BookOpen className="w-4 h-4" />
              <span>
                {lang === 'ar'
                  ? 'دليل المستثمر المبتدئ · شرح بالعامية والفصحى البسيطة'
                  : 'Beginner Investor Guide · Plain-Language Finance & Zone Terms'}
              </span>
            </div>
            <h2 className="text-xl sm:text-3xl font-bold leading-snug">
              {lang === 'ar'
                ? 'افهم لغة الاستثمار والجدوى في دقائق — بدون تعقيد أكاديمي'
                : 'Understand Essential Investment Terms in Minutes — Zero Jargon'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {lang === 'ar'
                ? 'لو دي أول مرة تشوف مصطلحات زي IRR أو ROI أو CAPEX أو NPV، الدليل ده معمول عشانك: كل مصطلح مشروح بالعامية البسيطة، وبعدها التعريف الرسمي الواضح، ومعاه مثال عملي بالأرقام.'
                : 'New to terms like IRR, ROI, CAPEX, or NPV? Every card explains the concept in everyday plain language, the official definition, and a concrete numerical example.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <MotionButton
              type="button"
              onClick={() => onNavigate('advisor')}
              className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#0B192C] text-xs font-bold cursor-pointer"
            >
              <Compass className="w-4 h-4" />
              <span>{lang === 'ar' ? 'ابدأ تحديد مشروعك' : 'Start Project Guide'}</span>
            </MotionButton>
            <MotionButton
              type="button"
              onClick={() => onNavigate('calculator')}
              className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white border border-white/20 text-xs font-semibold cursor-pointer"
            >
              <Calculator className="w-4 h-4 text-emerald-300" />
              <span>{lang === 'ar' ? 'جرّب الحاسبة السهلة' : 'Try Simple Calculator'}</span>
            </MotionButton>
          </div>
        </div>

        {/* 4 Golden Rules Strip */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-4 border-t border-white/10">
          {[
            {
              code: '1. CAPEX',
              title: { ar: 'فلوس البداية', en: 'Startup Outlay' },
              desc: { ar: 'هتدفع كام مرة واحدة عشان تفتح؟', en: 'How much upfront to launch?' },
            },
            {
              code: '2. OpEx',
              title: { ar: 'مصاريف الشغل', en: 'Running Costs' },
              desc: { ar: 'هتصرف كام كل شهر وسنة؟', en: 'Monthly & annual operating bills?' },
            },
            {
              code: '3. Payback',
              title: { ar: 'الفلوس هترجع امتى؟', en: 'Payback Time' },
              desc: { ar: 'رأس مالك يرجع بعد كام سنة؟', en: 'Years to recover initial budget?' },
            },
            {
              code: '4. IRR vs ROI',
              title: { ar: 'نسبة المكسب الحقيقي', en: 'True Annual Return' },
              desc: { ar: 'مشروعك بيكسبك % كام في السنة؟', en: 'Annualized yield vs. bank rates?' },
            },
          ].map((item) => (
            <div key={item.code} className="p-3.5 rounded-xl bg-white/6 border border-white/10 space-y-1">
              <p className="text-[11px] font-mono-num font-bold text-amber-300">{item.code}</p>
              <p className="text-xs font-bold text-white">{t(item.title, lang)}</p>
              <p className="text-[11px] text-slate-300 leading-relaxed">{t(item.desc, lang)}</p>
            </div>
          ))}
        </div>
      </motion.section>

      {/* Quick Side-by-Side Confusion Busters */}
      <section className="grid md:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-700">
            <Scale className="w-4 h-4" />
            <span>
              {lang === 'ar'
                ? 'الفرق السريع: CAPEX مقابل OpEx (عشان متتلخبطش)'
                : 'Quick Distinction: CAPEX vs. OpEx'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <p className="font-bold text-[#0B192C]">CAPEX</p>
              <p className="text-slate-600 leading-relaxed">
                {lang === 'ar'
                  ? 'أصول تدفعها مرة في البداية (ماكينات، تجهيز مصنع، مخزن). زي ثمن شراء العربية.'
                  : 'One-time upfront setup assets (machinery, build-out). Like buying the car.'}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <p className="font-bold text-[#0B192C]">OpEx</p>
              <p className="text-slate-600 leading-relaxed">
                {lang === 'ar'
                  ? 'مصاريف متكررة كل شهر (رواتب، كهرباء، إيجار، خامات). زي البنزين والصيانة.'
                  : 'Recurring monthly bills (salaries, rent, utilities). Like fuel and servicing.'}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-700">
            <Sparkles className="w-4 h-4" />
            <span>
              {lang === 'ar'
                ? 'الفرق السريع: ROI مقابل IRR (عشان تقارن صح)'
                : 'Quick Distinction: ROI vs. IRR'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-amber-50/50 border border-amber-200/80 space-y-1">
              <p className="font-bold text-[#0B192C]">ROI</p>
              <p className="text-slate-700 leading-relaxed">
                {lang === 'ar'
                  ? 'لقطة سريعة: كسبت كام % مقارنة بالمبلغ اللي حطيته. سهل وسريع لكنه مبيحسبش التوقيت.'
                  : 'Simple snapshot of total % profit over outlay; easy, but ignores timing across years.'}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-200/80 space-y-1">
              <p className="font-bold text-[#0B192C]">IRR</p>
              <p className="text-slate-700 leading-relaxed">
                {lang === 'ar'
                  ? 'الفائدة السنوية الحقيقية المركبة على 5–7 سنين. الأدق للمقارنة بالبنك وتكلفة التمويل.'
                  : 'True annualized compound return across years; best for comparing against financing cost.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Search & Category Controls */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                lang === 'ar'
                  ? 'ابحث عن أي مصطلح: IRR، CAPEX، جافزا، قانون 72، الإهلاك...'
                  : 'Search any term: IRR, CAPEX, Law 72, Payback, JAFZA...'
              }
              className="w-full min-h-[42px] ps-10 pe-9 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0B192C] text-xs sm:text-sm text-slate-900 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label={lang === 'ar' ? 'مسح البحث' : 'Clear search'}
                className="absolute top-1/2 -translate-y-1/2 end-2.5 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {CATEGORY_TABS.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#0B192C] text-amber-300'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {t(cat.label, lang)}
                </button>
              );
            })}
          </div>
        </div>

        <p className="text-xs text-slate-500">
          {lang === 'ar'
            ? `يتم عرض ${filteredTerms.length} من أصل ${GLOSSARY_TERMS.length} مصطلحًا استثماريًا`
            : `Showing ${filteredTerms.length} of ${GLOSSARY_TERMS.length} beginner-friendly terms`}
        </p>
      </section>

      {/* Glossary Cards Grid */}
      {filteredTerms.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-[#0B192C]">
            {lang === 'ar'
              ? 'ملقيناش مصطلح بالاسم ده هنا — تحب تسأل المساعد الذكي عنه مباشرة؟'
              : 'No glossary card matched that search — ask the AI assistant directly?'}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {lang === 'ar' ? 'عرض كل المصطلحات' : 'Show All Terms'}
            </button>
            <button
              type="button"
              onClick={() =>
                handleAskTerm(
                  lang === 'ar'
                    ? `اشرحلي ببساطة وبالعامية معنى مصطلح "${searchQuery}" في الاستثمار.`
                    : `Explain the investment term "${searchQuery}" in simple beginner-friendly language.`
                )
              }
              className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
            >
              <BotMessageSquare className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'اسأل المساعد الذكي عنه' : 'Ask AI Assistant'}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {filteredTerms.map((term) => (
            <article
              key={term.id}
              className="bg-white border border-slate-200 hover:border-amber-300/90 rounded-2xl p-5 sm:p-6 flex flex-col justify-between space-y-4 transition-colors"
            >
              <div className="space-y-3.5">
                {/* Term Header — Zero static pill chips; clean inline typographic hierarchy */}
                <div className="space-y-1 border-b border-slate-100 pb-3">
                  <p className="text-xs font-semibold text-emerald-700">
                    <span className="font-mono-num font-bold text-[#0B192C]">{term.code}</span>
                    {' · '}
                    <span>{t(term.categoryLabel, lang)}</span>
                  </p>
                  <h3 className="text-base sm:text-lg font-bold text-[#0B192C]">
                    {t(term.title, lang)}
                  </h3>
                </div>

                {/* Simple Colloquial / Plain Meaning */}
                <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/80 space-y-1">
                  <p className="text-[11px] font-bold text-amber-900 flex items-center gap-1.5">
                    <Lightbulb className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                    <span>
                      {lang === 'ar' ? 'ببساطة وبالعامية:' : 'In Plain Language:'}
                    </span>
                  </p>
                  <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">
                    {t(term.colloquial, lang)}
                  </p>
                </div>

                {/* Simple Standard Definition */}
                <div className="space-y-1">
                  <p className="text-[11px] font-bold text-slate-500">
                    {lang === 'ar' ? 'التعريف الرسمي المبسط:' : 'Standard Definition:'}
                  </p>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {t(term.standardArabic, lang)}
                  </p>
                </div>

                {/* Numerical Example */}
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <p className="text-xs font-semibold text-[#0B192C] leading-relaxed">
                    {t(term.example, lang)}
                  </p>
                  <p className="text-[11px] text-emerald-800 leading-relaxed">
                    {t(term.ruleOfThumb, lang)}
                  </p>
                </div>
              </div>

              {/* Action Row */}
              <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate(term.targetPage)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-[#0B192C] cursor-pointer"
                >
                  <span>{t(term.targetLabel, lang)}</span>
                  <ArrowIcon className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => handleAskTerm(t(term.assistantPrompt, lang))}
                  className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-[#0B192C] cursor-pointer"
                >
                  <BotMessageSquare className="w-3.5 h-3.5 text-amber-600" />
                  <span>{lang === 'ar' ? 'اسأل المساعد عنه' : 'Ask AI'}</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

function t(obj: { ar: string; en: string }, lang: Language): string {
  return obj[lang];
}
