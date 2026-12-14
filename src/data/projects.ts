// The works shown on the page.
// Single source of truth: names, summaries, skills, team and role come from PROJECTS in src/agent/knowledge.ts.
// This file only adds what the page needs to *show* a work (kind, course, tools, numbers, colors, images).
// To add a work: add it to PROJECTS in knowledge.ts first, then add its entry to META below with the same id.

import { BEYOND, PROJECTS, type Bi, type Project } from "../agent/knowledge";

export { BEYOND };

export type Kind = "platform" | "agent" | "dashboard" | "systems" | "plan" | "security";

export const KINDS: Record<Kind, Bi> = {
  platform: { ar: "منصة تفاعلية", en: "Interactive platform" },
  agent: { ar: "وكيل ذكاء اصطناعي", en: "AI agent" },
  dashboard: { ar: "لوحة بيانات", en: "Dashboard" },
  systems: { ar: "تحليل وتصميم نظم", en: "Systems analysis" },
  plan: { ar: "خطة مشروع", en: "Project plan" },
  security: { ar: "أمن وإدارة مخاطر", en: "Security & risk" },
};

export const COURSES = {
  sda: { ar: "تطوير تطبيقات الأجهزة الذكية", en: "Smart Device Application Development" },
  bi: { ar: "ذكاء الأعمال", en: "Business Intelligence" },
  sec: { ar: "أمن المعلومات وإدارة المخاطر", en: "Information Security & Risk Management" },
  amis: { ar: "نظم معلومات إدارية متقدمة", en: "Advanced MIS" },
  pm: { ar: "إدارة مشروع نظم المعلومات", en: "IS Project Management" },
} satisfies Record<string, Bi>;

export type CourseId = keyof typeof COURSES;

/** One image of a work. `file` is the base name in public/work/ (WebP copies live in public/work/webp/). */
export interface Media {
  file: string;
  ext: "png" | "jpg" | "jpeg" | "webp";
  w: number; // intrinsic size of the 1920 WebP, for layout without shift
  h: number;
  tab: Bi; // page tab label in the viewer
  alt: Bi;
  ready: boolean; // false → a designed text cover (project name + numbers) is shown instead
  webp?: boolean; // false → no WebP copies yet (npm run images not run): the original file is served
}

export interface Metric {
  value: string;
  label: Bi;
}

export interface WorkMeta {
  kind: Kind;
  course: CourseId | null;
  tools: string[];
  build: Bi[]; // "Source" view: how it was built
  metrics: Metric[]; // "Data" view: real numbers only
  colors: [string, string]; // the work's own world: [deep, accent]
  media: Media[];
  links: { href: string; label: Bi }[];
}

export type Work = Project & WorkMeta;

const shot = (file: string, name: Bi): Media => ({
  file,
  ext: "png",
  w: 1440,
  h: 900,
  tab: { ar: "الصفحة الرئيسية", en: "Home" },
  alt: { ar: `لقطة شاشة للصفحة الرئيسية لموقع ${name.ar}`, en: `Screenshot of the ${name.en} home page` },
  ready: true,
});

// Image files present at build time (injected by vite.config.ts). Outside Vite (scripts) nothing is detected.
declare const __WORK_FILES__: string[] | undefined;
const WORK_FILES = new Set(typeof __WORK_FILES__ !== "undefined" ? __WORK_FILES__ : []);

/**
 * Optional cover image. Until public/work/<file>.png|jpg|webp exists, the card shows a designed text cover;
 * once the file is added it appears automatically (WebP copies are used when npm run images has run).
 */
const pending = (file: string, name: Bi): Media => {
  const ext = (["png", "jpg", "jpeg", "webp"] as const).find((e) => WORK_FILES.has(`${file}.${e}`));
  return {
    file,
    ext: ext ?? "png",
    w: 1440,
    h: 900,
    tab: { ar: "الغلاف", en: "Cover" },
    alt: { ar: `صورة توضيحية لمشروع ${name.ar}`, en: `Cover image for ${name.en}` },
    ready: !!ext,
    webp: WORK_FILES.has(`webp/${file}-960.webp`),
  };
};

const aiPage =(n: string, slug: string, tab: Bi, alt: Bi): Media => ({
  file: `ai-journey-${n}-${slug}`,
  ext: "png",
  w: 1920,
  h: 1100,
  tab,
  alt,
  ready: true,
});

const jarirPage = (n: string, slug: string, tab: Bi, alt: Bi): Media => ({
  file: `jarir-${n}-${slug}`,
  ext: "png",
  w: 1076,
  h: 1521,
  tab,
  alt,
  ready: true,
});

const META: Record<string, WorkMeta> = {
  "ai-journey": {
    kind: "dashboard",
    course: "bi",
    tools: ["Power BI"],
    build: [
      { ar: "تقرير Power BI من 10 صفحات بتنقل جانبي بين الصفحات.", en: "A 10-page Power BI report with side navigation between pages." },
      { ar: "مصدر البيانات: Epoch AI، 850 نموذجًا بين 1950 و2025.", en: "Data source: Epoch AI, 850 models from 1950 to 2025." },
      { ar: "الصفحات: نظرة عامة، الخط الزمني، سباق الدول، سباق المنظمات، المجالات، حجم النماذج، القوة الحاسوبية، المفتوح والمغلق، أبرز النتائج.", en: "Pages: overview, timeline, country race, organization race, domains, model size, compute, open vs. closed, key findings." },
    ],
    metrics: [
      { value: "850", label: { ar: "نموذجًا", en: "models" } },
      { value: "29", label: { ar: "دولة", en: "countries" } },
      { value: "299", label: { ar: "منظمة", en: "organizations" } },
      { value: "2023", label: { ar: "سنة الذروة", en: "peak year" } },
      { value: "431", label: { ar: "نموذجًا منذ 2020", en: "models since 2020" } },
      { value: "186", label: { ar: "نموذجًا لجوجل", en: "Google models" } },
      { value: "397", label: { ar: "نموذج لغة", en: "language models" } },
      { value: "2T", label: { ar: "معامل لأكبر نموذج", en: "parameters, largest model" } },
      { value: "$51M", label: { ar: "أعلى تكلفة تدريب", en: "highest training cost" } },
    ],
    colors: ["#1B2A4A", "#00B3A4"],
    links: [],
    media: [
      aiPage("01", "overview", { ar: "نظرة عامة", en: "Overview" }, { ar: "صفحة النظرة العامة: 850 نموذجًا و29 دولة و299 منظمة وسنة الذروة 2023، مع منحنى عدد النماذج الجديدة كل سنة ودائرة توزيع الجهات المطوّرة.", en: "Overview page: 850 models, 29 countries, 299 organizations, peak year 2023, with a yearly new-models curve and a donut of developer types." }),
      aiPage("02", "timeline", { ar: "الخط الزمني", en: "Timeline" }, { ar: "صفحة الخط الزمني: عدد النماذج في كل عقد ومنحنى النمو التراكمي، و431 نموذجًا منذ 2020.", en: "Timeline page: models per decade and cumulative growth, with 431 models since 2020." }),
      aiPage("03", "countries", { ar: "سباق الدول", en: "Countries" }, { ar: "صفحة سباق الدول: ترتيب الدول حسب عدد النماذج وخريطة شجرية، وحصة أمريكا 63%، و10 نماذج عربية.", en: "Country race page: countries ranked by model count with a treemap; the USA at 63% and 10 Arab models." }),
      aiPage("04", "organizations", { ar: "سباق المنظمات", en: "Organizations" }, { ar: "صفحة سباق المنظمات: 68% حصة الشركات، وجوجل في الصدارة بـ186 نموذجًا، وتطور نوع الجهة في كل عقد.", en: "Organization race page: companies at 68%, Google leading with 186 models, and developer type per decade." }),
      aiPage("05", "domains", { ar: "المجالات", en: "Domains" }, { ar: "صفحة المجالات: اللغة أكبر مجال بـ397 نموذجًا، مع خريطة شجرية لتوزيع النماذج على المجالات.", en: "Domains page: language is the largest domain with 397 models, with a treemap of models by domain." }),
      aiPage("06", "model-size", { ar: "حجم النماذج", en: "Model size" }, { ar: "صفحة حجم النماذج: أكبر نموذج 2 تريليون معامل، ورسم انتشار للحجم عبر الزمن وجدول أضخم النماذج.", en: "Model size page: the largest model at 2 trillion parameters, a scatter of size over time, and a table of the largest models." }),
      aiPage("07", "compute", { ar: "القوة الحاسوبية", en: "Compute" }, { ar: "صفحة القوة الحاسوبية والتكلفة: أعلى تكلفة تدريب 51 مليون دولار، وأكثر شرائح التدريب استخدامًا، ورسم انتشار للحوسبة عبر الزمن.", en: "Compute and cost page: highest training cost of $51M, the most used training chips, and a scatter of compute over time." }),
      aiPage("08", "open-closed", { ar: "المفتوح والمغلق", en: "Open vs. closed" }, { ar: "صفحة المفتوح والمغلق: 42% من النماذج معروفة الإتاحة مفتوحة الأوزان، ونسبة الإتاحة في كل عقد.", en: "Open vs. closed page: 42% of models with known access are open-weight, and access type per decade." }),
      aiPage("09", "insights", { ar: "أبرز النتائج", en: "Key findings" }, { ar: "صفحة أبرز النتائج: ست بطاقات تلخص الانفجار الكبير منذ 2020، وقيادة الشركات، وصدارة أمريكا، وعصر اللغة، والحجم والتكلفة، والانفتاح المتزايد.", en: "Key findings page: six cards on the post-2020 boom, companies leading, the USA ahead, the age of language, size and cost, and growing openness." }),
    ],
  },
  "taif-rose": {
    kind: "dashboard",
    course: "bi",
    tools: ["Excel", "Power Query", "DAX", "Power BI"],
    build: [
      { ar: "ملف Excel بثلاث أوراق: المبيعات (828 صفًا قبل التنظيف)، والمنتجات (9)، والمزارع (5).", en: "A 3-sheet Excel model: sales (828 rows before cleaning), products (9), farms (5)." },
      { ar: "تنظيف البيانات بـ Power Query: حذف 8 طلبات مكررة لتصبح 820 طلبًا.", en: "Cleaned with Power Query: 8 duplicate orders removed, leaving 820." },
      { ar: "مقاييس DAX ولوحتان في Power BI: «الأداء العام» و«المزارع والعملاء».", en: "DAX measures and two Power BI pages: “Overall performance” and “Farms and customers”." },
      { ar: "التوصيات: تجهيز المخزون والتسويق قبل مارس، وعروض في أشهر الركود، وتقوية المتجر الإلكتروني، والتوسع في الرياض وجدة.", en: "Recommendations: prepare stock and marketing before March, offers in slow months, strengthen the online store, expand in Riyadh and Jeddah." },
    ],
    metrics: [
      { value: "411,730", label: { ar: "ريال إيرادات", en: "SAR revenue" } },
      { value: "244,871", label: { ar: "ريال أرباح", en: "SAR profit" } },
      { value: "59.5%", label: { ar: "هامش الربح", en: "profit margin" } },
      { value: "820", label: { ar: "طلبًا", en: "orders" } },
      { value: "4.1/5", label: { ar: "متوسط التقييم", en: "avg. rating" } },
      { value: "43%", label: { ar: "من الإيرادات في موسم القطف", en: "of revenue in harvest season" } },
      { value: "84,405", label: { ar: "ريال في أبريل وحده", en: "SAR in April alone" } },
      { value: "52%", label: { ar: "من الإيرادات لمحلات الجملة", en: "of revenue from wholesale" } },
      { value: "39%", label: { ar: "حصة الطائف (160,230 ريال)", en: "Taif's share (SAR 160,230)" } },
    ],
    colors: ["#7A1E3A", "#F3D7DE"],
    links: [],
    media: [
      {
        file: "taif-rose-01-performance", ext: "jpg", w: 1456, h: 818, ready: true,
        tab: { ar: "الأداء العام", en: "Overall performance" },
        alt: { ar: "لوحة الأداء العام: إيرادات 412 ألف ريال، وأرباح 245 ألفًا، وهامش 59.5%، و820 طلبًا، وتقييم 4.1، مع الإيرادات الشهرية وذروتها في أبريل، والإيرادات حسب المنتج وقناة البيع.", en: "Overall performance page: SAR 412K revenue, 245K profit, 59.5% margin, 820 orders, 4.1 rating, with monthly revenue peaking in April and revenue by product and sales channel." },
      },
      {
        file: "taif-rose-02-farms", ext: "jpg", w: 1456, h: 818, ready: true,
        tab: { ar: "المزارع والعملاء", en: "Farms and customers" },
        alt: { ar: "لوحة المزارع والعملاء: الإيرادات والأرباح لكل مزرعة، وتوزيع الطلبات حسب الموسم، ومتوسط تقييم كل مزرعة، والإيرادات حسب مدينة العميل والطائف في الصدارة.", en: "Farms and customers page: revenue and profit per farm, orders by season, average rating per farm, and revenue by customer city with Taif first." },
      },
    ],
  },
  bosla: {
    kind: "agent",
    course: "amis",
    tools: ["HTML", "CSS", "JavaScript"],
    build: [
      { ar: "وكيل محادثة ثنائي اللغة (عربي وإنجليزي) يعمل في المتصفح.", en: "A bilingual (Arabic/English) chat agent running in the browser." },
      { ar: "يرشد طلاب نظم المعلومات الإدارية للمسار الوظيفي المناسب.", en: "Guides MIS students to a suitable career path." },
    ],
    metrics: [{ value: "2", label: { ar: "لغتان", en: "languages" } }],
    colors: ["#14213D", "#E2B04A"],
    links: [{ href: "https://bosla-nu.vercel.app", label: { ar: "افتح بوصلة", en: "Open Bosla" } }],
    media: [shot("bosla", { ar: "بوصلة", en: "Bosla" })],
  },
  "under-the-light": {
    kind: "platform",
    course: "sda",
    tools: ["HTML", "CSS", "JavaScript"],
    build: [
      { ar: "21 «عرضًا» في 4 وحدات: مقدمة نظرية، HTML، CSS، JavaScript.", en: "21 “shows” in 4 units: theory, HTML, CSS, JavaScript." },
      { ar: "«كتيّب العرض» و«صندوق الملقّن» و«ليلة الافتتاح».", en: "A “show booklet”, a “prompter’s box”, and an “opening night”." },
    ],
    metrics: [
      { value: "21", label: { ar: "عرضًا", en: "shows" } },
      { value: "4", label: { ar: "وحدات", en: "units" } },
    ],
    colors: ["#8E1B2B", "#E2B04A"],
    links: [{ href: "https://under-the-light.vercel.app", label: { ar: "افتح المنصة", en: "Open the platform" } }],
    media: [shot("under-the-light", { ar: "تحت الضوء", en: "Under the Light" })],
  },
  "bi-order": {
    kind: "platform",
    course: "bi",
    tools: ["HTML", "CSS", "JavaScript"],
    build: [
      { ar: "قصة مقهى في الطائف بثلاثة فروع، والزائر محللة بيانات تتبع طلبًا واحدًا.", en: "The story of a Taif café with three branches; the visitor is a data analyst following one order." },
      { ar: "6 محطات تُفتح بالتدريج: مقدمة BI، التخزين، التحليلات الوصفية، التنبؤية 1 و2، التوجيهية.", en: "6 stations that unlock in order: BI intro, storage, descriptive, predictive 1 and 2, prescriptive." },
      { ar: "ختام عن BPM وBSC.", en: "A closing chapter on BPM and BSC." },
    ],
    metrics: [
      { value: "6", label: { ar: "محطات", en: "stations" } },
      { value: "3", label: { ar: "فروع في القصة", en: "branches in the story" } },
    ],
    colors: ["#6F4E37", "#EFE3CF"],
    links: [{ href: "https://bi-order.vercel.app", label: { ar: "افتح المنصة", en: "Open the platform" } }],
    media: [shot("bi-order", { ar: "طلبٌ واحد", en: "One Order" })],
  },
  "rasin-night": {
    kind: "platform",
    course: "sec",
    tools: ["HTML", "CSS", "JavaScript"],
    build: [
      { ar: "7 فصول في 75 قسمًا.", en: "7 chapters in 75 sections." },
      { ar: "وضع قصة بغرف وأدلة وأبواب تُفتح بالإجابة.", en: "A story mode with rooms, clues, and doors that open when you answer." },
      { ar: "«غرفة تحقيق» فيها اختبارات وبطاقات ومقارنات.", en: "An “investigation room” with quizzes, flashcards, and comparisons." },
    ],
    metrics: [
      { value: "7", label: { ar: "فصول", en: "chapters" } },
      { value: "75", label: { ar: "قسمًا", en: "sections" } },
    ],
    colors: ["#101B3A", "#F2C84B"],
    links: [{ href: "https://rasin-night.vercel.app", label: { ar: "افتح المنصة", en: "Open the platform" } }],
    media: [shot("rasin-night", { ar: "ليلة في رصين", en: "A Night in Rasin" })],
  },
  "rasin-center": {
    kind: "security",
    course: "sec",
    tools: ["ECC-2:2024", "ISO/IEC 27001:2022", "NIST SP 800-53", "Excel"],
    build: [
      { ar: "مبنى من 3 طوابق و54 غرفة مقسّم إلى 5 مناطق أمنية (Z0–Z4).", en: "A 3-floor, 54-room building split into 5 security zones (Z0–Z4)." },
      { ar: "144 جهازًا أمنيًا منها 46 كاميرا، ومصفوفة صلاحيات لـ9 أدوار.", en: "144 security devices including 46 cameras, and an access matrix for 9 roles." },
      { ar: "سجل مخاطر على نموذج الهيئة الوطنية للأمن السيبراني: 5 مخاطر بخطط معالجة.", en: "A risk register on the NCA template: 5 risks with treatment plans." },
    ],
    metrics: [
      { value: "3", label: { ar: "طوابق", en: "floors" } },
      { value: "54", label: { ar: "غرفة", en: "rooms" } },
      { value: "5", label: { ar: "مناطق أمنية", en: "security zones" } },
      { value: "144", label: { ar: "جهازًا أمنيًا", en: "security devices" } },
      { value: "46", label: { ar: "كاميرا", en: "cameras" } },
      { value: "9", label: { ar: "أدوار في مصفوفة الصلاحيات", en: "roles in the access matrix" } },
      { value: "14.6 → 6.0", label: { ar: "متوسط درجة الخطر قبل وبعد", en: "avg. risk score before → after" } },
      { value: "59%", label: { ar: "متوسط خفض الخطر", en: "avg. risk reduction" } },
    ],
    colors: ["#1F3B4D", "#E0682C"],
    links: [{ href: "https://rasin-presentation.vercel.app/", label: { ar: "العرض التفاعلي للمركز", en: "Interactive presentation" } }],
    media: [
      {
        file: "rasin-risk-01-register", ext: "png", w: 1426, h: 1081, ready: true,
        tab: { ar: "سجل المخاطر", en: "Risk register" },
        alt: { ar: "سجل مخاطر مركز رصين: خمسة مخاطر بوصفها وتصنيفها واحتماليتها وأثرها ومستواها والضوابط الحالية واستراتيجية المعالجة ومالك الخطر.", en: "Rasin risk register: five risks with description, category, likelihood, impact, level, current controls, treatment strategy, and owner." },
      },
      {
        file: "rasin-risk-02-heatmap", ext: "png", w: 1627, h: 1099, ready: true,
        tab: { ar: "الخريطة الحرارية", en: "Heat map" },
        alt: { ar: "خريطتان حراريتان 5×5 للمخاطر قبل المعالجة وبعدها، وجدول بانتقال كل خطر من مستواه الأصلي إلى المتبقي.", en: "Two 5×5 risk heat maps before and after treatment, with a table of each risk moving from inherent to residual level." },
      },
      {
        file: "rasin-risk-03-summary", ext: "png", w: 1299, h: 1103, ready: true,
        tab: { ar: "ملخص المخاطر", en: "Summary" },
        alt: { ar: "لوحة ملخص المخاطر: متوسط الدرجة 14.6 قبل المعالجة و6.0 بعدها وخفض 59%، مع أعمدة لكل خطر ودائرتين لتوزيع المستويات.", en: "Risk summary: average score 14.6 before and 6.0 after treatment, a 59% reduction, with bars per risk and two level distributions." },
      },
    ],
  },
  "jarir-loyalty": {
    kind: "systems",
    course: null,
    tools: ["BPMN", "UML", "ERD"],
    build: [
      { ar: "مقابلة مع مدير فرع الطائف، واستبيان 72 عميلًا.", en: "An interview with the Taif branch manager and a 72-customer survey." },
      { ar: "مخططات Use Case وClass وBPMN.", en: "Use case, class, and BPMN diagrams." },
      { ar: "قاعدة بيانات من 9 جداول، ومستويات برونزي وفضي وذهبي ونقاط ومكافآت.", en: "A 9-table database, with Bronze, Silver, and Gold tiers, points, and rewards." },
    ],
    metrics: [
      { value: "72", label: { ar: "عميلًا في الاستبيان", en: "customers surveyed" } },
      { value: "9", label: { ar: "جداول في قاعدة البيانات", en: "database tables" } },
      { value: "3", label: { ar: "مستويات عضوية", en: "membership tiers" } },
    ],
    colors: ["#6E2346", "#F2E3C6"],
    links: [],
    media: [
      jarirPage("01", "requirements", { ar: "المتطلبات", en: "Requirements" }, { ar: "المتطلبات الوظيفية لكل مستخدم: العميل والموظف ومسؤول النظام، مثل تسجيل الدخول وعرض النقاط والمستوى واستبدالها وإضافة النقاط بعد الشراء.", en: "Functional requirements per user (customer, employee, admin), such as signing in, viewing points and tier, redeeming, and adding points after a purchase." }),
      jarirPage("02", "problem-solution", { ar: "المشكلة والحل", en: "Problem & solution" }, { ar: "أثر المتطلبات في حل المشكلة الحالية: إنشاء ولاء حقيقي بدل الخصم الثابت، وتحسين تجربة العميل في التطبيق، وتعزيز التجربة داخل نظام الولاء.", en: "How the requirements solve the current problem: real loyalty instead of a fixed discount, a better in-app experience, and a stronger loyalty journey." }),
      jarirPage("03", "usecase-intro", { ar: "مدخل حالات الاستخدام", en: "Use case intro" }, { ar: "خلاصة المتطلبات ومقدمة مخطط حالات الاستخدام: تحديد الأدوار، وتحويل المتطلبات إلى نموذج، وعلاقات include وextend، وحدود النظام.", en: "Requirements summary and use case introduction: actors, turning requirements into a model, include/extend relations, and the system boundary." }),
      jarirPage("04", "usecase", { ar: "Use Case", en: "Use case" }, { ar: "مخطط حالات الاستخدام لنظام ولاء جرير: العميل والموظف والمسؤول، مع حالات مثل تسجيل الدخول واستبدال النقاط وترقية المستوى وإرسال الإشعارات.", en: "Use case diagram of the Jarir loyalty system: customer, employee, and admin, with cases such as login, redeem points, upgrade tier, and send notifications." }),
      jarirPage("05", "class", { ar: "Class", en: "Class" }, { ar: "مخطط الفصائل: المستخدم المجرد والعميل والموظف والمسؤول وحساب الولاء والمشتريات والمكافآت والإشعارات، بخصائصها وعملياتها وعلاقاتها.", en: "Class diagram: abstract user, customer, employee, admin, loyalty account, purchase, reward, and notification, with attributes, methods, and relations." }),
      jarirPage("06", "bpmn", { ar: "BPMN", en: "BPMN" }, { ar: "مخطط BPMN لعمليات الولاء بمسارات العميل والموظف والنظام والمسؤول: من التسجيل والشراء إلى احتساب النقاط واستبدال المكافآت.", en: "BPMN diagram of the loyalty process with customer, employee, system, and admin lanes: from sign-up and purchase to point calculation and reward redemption." }),
      jarirPage("07", "database", { ar: "قاعدة البيانات", en: "Database" }, { ar: "تصميم قاعدة البيانات: جداول المستخدم والمسؤول والموظف والعميل وحساب الولاء والمشتريات والمكافآت ومكافآت العميل والإشعارات، بمفاتيحها الأساسية والأجنبية.", en: "Database design: user, admin, employee, customer, loyalty account, purchase, reward, customer reward, and notification tables with primary and foreign keys." }),
      jarirPage("08", "employee-ui", { ar: "واجهة الموظف", en: "Employee UI" }, { ar: "تصميم واجهة الموظف المقترحة على الجوال: البحث برقم العميل، وإجراءات سريعة لإضافة النقاط وتطبيق خصم المكافأة، وملخص مبيعات اليوم.", en: "Proposed employee mobile screen: search by customer number, quick actions to add points and apply a reward discount, and today's sales summary." }),
    ],
  },
  sanadak: {
    kind: "plan",
    course: "pm",
    tools: ["PMI", "WBS"],
    build: [
      { ar: "خطة وفق PMI: الميثاق، النطاق، WBS، المسار الحرج.", en: "A PMI plan: charter, scope, WBS, critical path." },
      { ar: "منصة تربط المنشآت الصغيرة بالفنيين.", en: "A platform connecting small businesses with technicians." },
    ],
    metrics: [
      { value: "32", label: { ar: "أسبوعًا", en: "weeks" } },
      { value: "500,000", label: { ar: "ريال ميزانية", en: "SAR budget" } },
      { value: "8", label: { ar: "مخاطر", en: "risks" } },
      { value: "10", label: { ar: "معنيين", en: "stakeholders" } },
    ],
    colors: ["#24436B", "#8EC5E8"],
    links: [{ href: "https://sanadak-tau.vercel.app/", label: { ar: "العرض التفاعلي", en: "Interactive presentation" } }],
    media: [pending("sanadak", { ar: "سندك التقني", en: "Sanadak Tech" })],
  },
};

export const WORKS: Work[] = PROJECTS.map((p) => {
  const meta = META[p.id];
  if (!meta) throw new Error(`Missing META for project "${p.id}" in src/data/projects.ts`);
  return { ...p, ...meta };
});

export const workById = (id: string) => WORKS.find((w) => w.id === id);

/** URL of a work image. Uses the WebP copy; size 960 or 1920. */
export const mediaSrc = (m: Media, size: 960 | 1920) =>
  m.webp === false ? `/work/${m.file}.${m.ext}` : `/work/webp/${m.file}-${size}.webp`;
