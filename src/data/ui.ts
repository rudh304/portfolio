// Interface text (buttons, labels, headings). Content about Raghd lives in the other data files.

import type { Bi } from "../agent/knowledge";

export const UI = {
  skipToContent: { ar: "تخطَّ إلى المحتوى", en: "Skip to content" },
  langSwitch: { ar: "EN", en: "ع" },
  langSwitchLabel: { ar: "Switch to English", en: "التبديل إلى العربية" },
  themeToLight: { ar: "الوضع الفاتح", en: "Light mode" },
  themeToDark: { ar: "الوضع الداكن", en: "Dark mode" },
  downloadCv: { ar: "حمّل السيرة", en: "Download CV" },
  contactMe: { ar: "تواصل معي", en: "Contact me" },
  close: { ar: "إغلاق", en: "Close" },

  sections: {
    about: { ar: "عنّي", en: "About" },
    work: { ar: "الأعمال", en: "Work" },
    skills: { ar: "المهارات", en: "Skills" },
    outliers: { ar: "القيم الخارجة", en: "Outliers" },
    certificates: { ar: "الشهادات", en: "Certificates" },
    contact: { ar: "التواصل", en: "Contact" },
  },

  // Query bar + agent
  queryLabel: { ar: "اسأل ملفي أو اكتب أمرًا", en: "Ask my portfolio or type a command" },
  queryPlaceholder: { ar: "اسأل ملفي… أو جرّب: filter: Power BI", en: "Ask my portfolio… or try: filter: Power BI" },
  quickCommands: { ar: "أوامر سريعة", en: "Quick commands" },
  askSuggestions: { ar: "اسأل ملفي", en: "Ask my portfolio" },
  agentNote: { ar: "الوكيل يعمل داخل متصفحك ويجيب من بيانات الموقع فقط. لا شيء يُرسل خارج جهازك.", en: "The agent runs in your browser and answers only from this site's data. Nothing leaves your device." },
  you: { ar: "أنت", en: "You" },
  agentName: { ar: "ملف رغد", en: "Raghd's file" },
  basedOn: { ar: "استندت إلى", en: "Based on" },
  done: { ar: "تم", en: "Done" },
  runAction: { ar: "نفّذ", en: "Run" },
  actionFilter: { ar: "فلترة الأعمال", en: "Filter works" },
  actionOpen: { ar: "افتح العارض", en: "Open viewer" },
  actionScroll: { ar: "انتقل إلى", en: "Go to" },
  actionDownload: { ar: "حمّل السيرة", en: "Download CV" },
  clearChat: { ar: "مسح المحادثة", en: "Clear" },
  send: { ar: "إرسال", en: "Send" },
  commandFailed: { ar: "ما فهمت الأمر. جرّب: filter: Power BI أو group: tool", en: "Unknown command. Try: filter: Power BI or group: tool" },

  // Visit dashboard + report
  visitTitle: { ar: "لوحة زيارتك", en: "Your visit" },
  visitShort: { ar: "زيارتك", en: "Visit" },
  visitExpand: { ar: "افتح لوحة زيارتك", en: "Open your visit dashboard" },
  visitCollapse: { ar: "اطوِ اللوحة", en: "Collapse" },
  kpiSections: { ar: "أقسام شاهدتها", en: "Sections seen" },
  kpiTime: { ar: "وقت الزيارة", en: "Time here" },
  kpiOpened: { ar: "أعمال فتحتها", en: "Works opened" },
  kpiQuestions: { ar: "أسئلة سألتها", en: "Questions asked" },
  pulse: { ar: "نشاطك (كل 10 ثوانٍ)", en: "Your activity (per 10 s)" },
  timeByCategory: { ar: "وقتك حسب المجال", en: "Time by field" },
  noCategoryYet: { ar: "تصفّح الأعمال لتظهر هنا.", en: "Browse the work to see this fill in." },
  localOnly: { ar: "لا شيء يُرسل خارج جهازك.", en: "Nothing leaves your device." },
  reportTitle: { ar: "تقرير زيارتك", en: "Your visit report" },
  reportTop: { ar: "قضيت أغلب وقتك في", en: "You spent most of your time on" },
  reportRecommend: { ar: "وأنصحك بمشاهدة:", en: "I recommend you see:" },
  reportStart: { ar: "ما زلت في بداية الزيارة. أنصحك بالبدء بـ:", en: "You're just getting started. I recommend starting with:" },
  reportAll: { ar: "وشاهدت كل الأعمال. شكرًا على وقتك!", en: "and you've opened every work. Thank you for your time!" },
  reportOpen: { ar: "افتح", en: "Open" },

  // Navigation + inspect
  sectionMap: { ar: "خريطة الأقسام", en: "Section map" },
  items: { ar: "عناصر", en: "items" },
  inspect: { ar: "وضع الفحص (I)", en: "Inspect mode (I)" },
  inspectOn: { ar: "وضع الفحص مفعّل: مرّر على أي عنصر. Esc للخروج.", en: "Inspect mode on: hover any element. Esc to exit." },

  // Welcome screen (src/components/Intro.tsx)
  skipIntro: { ar: "تخطَّ", en: "Skip" },
  helloTitle: { ar: "أهلًا بك.", en: "Welcome." },
  helloLine1: { ar: "جئتَ في الوقت المناسب؛", en: "You arrived at just the right moment;" },
  helloLine2: { ar: "فالبيانات على وشك أن ", en: "the data is about to " },
  helloLine2Gold: { ar: "تبوح بسرّها", en: "reveal its secret" },
  viewWork: { ar: "استعرض الأعمال", en: "Explore the work" },

  // About
  aboutLead: { ar: "أفهم لغة الإدارة، وأتكلم لغة التقنية.", en: "Fluent in business, built for technology." },
  facts: {
    major: { ar: "التخصص", en: "Major" },
    gpa: { ar: "المعدل", en: "GPA" },
    graduation: { ar: "التخرج المتوقع", en: "Expected graduation" },
    languages: { ar: "اللغات", en: "Languages" },
  },

  // Work dataset
  workLead: { ar: "كل عمل صف في جدول: فلتر، رتّب، وجمّع كما تشاء.", en: "Every work is a row in a dataset: filter, sort, and group it." },
  all: { ar: "الكل", en: "All" },
  filterBy: { ar: "فلترة", en: "Filter" },
  sortBy: { ar: "ترتيب", en: "Sort" },
  groupBy: { ar: "تجميع", en: "Group by" },
  sorts: {
    default: { ar: "الافتراضي", en: "Default" },
    name: { ar: "الاسم", en: "Name" },
    data: { ar: "عدد الأرقام", en: "Data points" },
  },
  groups: {
    none: { ar: "بدون", en: "None" },
    kind: { ar: "نوع العمل", en: "Type" },
    tool: { ar: "الأداة", en: "Tool" },
    course: { ar: "المقرر", en: "Course" },
  },
  noCourse: { ar: "بدون مقرر محدد", en: "No course listed" },
  rows: { ar: "صفوف", en: "rows" },
  clearFilter: { ar: "إزالة الفلتر", en: "Clear filter" },
  noResults: { ar: "لا توجد أعمال بهذا الفلتر.", en: "No works match this filter." },
  views: {
    render: { ar: "Render", en: "Render" },
    source: { ar: "Source", en: "Source" },
    data: { ar: "Data", en: "Data" },
  },
  viewsHint: { ar: "طريقة العرض", en: "View" },
  pages: { ar: "صفحات", en: "pages" },
  openViewer: { ar: "افتح العارض", en: "Open viewer" },
  team: { ar: "نوع العمل", en: "Type" },
  role: { ar: "دور رغد", en: "Raghd's role" },
  roleUnset: { ar: "لم يُحدَّد بعد", en: "Not specified yet" },
  individual: { ar: "عمل فردي", en: "Individual work" },
  course: { ar: "المقرر", en: "Course" },
  tools: { ar: "الأدوات", en: "Tools" },
  howBuilt: { ar: "أسلوب البناء", en: "How it was built" },
  imagePending: { ar: "صورة مطلوبة", en: "Image needed" },

  // Viewer
  page: { ar: "صفحة", en: "Page" },
  of: { ar: "من", en: "of" },
  prev: { ar: "السابق", en: "Previous" },
  next: { ar: "التالي", en: "Next" },
  zoomIn: { ar: "تكبير", en: "Zoom in" },
  zoomOut: { ar: "تصغير", en: "Zoom out" },
  interactive: { ar: "تفاعلي", en: "Interactive" },
  reportPages: { ar: "صفحات التقرير", en: "Report pages" },

  // Risk heat map
  heatTitle: { ar: "سجل مخاطر رصين: الخريطة الحرارية", en: "Rasin risk register: heat map" },
  heatLead: { ar: "أعدت بناء الخريطة من الأرقام الحقيقية. بدّل بين قبل وبعد المعالجة وشاهد كل خطر ينتقل.", en: "Rebuilt from the real numbers. Switch between before and after treatment and watch each risk move." },
  before: { ar: "قبل المعالجة", en: "Before treatment" },
  after: { ar: "بعد المعالجة", en: "After treatment" },
  likelihood: { ar: "الاحتمالية ←", en: "Likelihood →" },
  impact: { ar: "الأثر", en: "Impact" },
  avgScore: { ar: "متوسط الدرجة", en: "Average score" },
  reduction: { ar: "متوسط خفض الخطر", en: "Average reduction" },
  risk: { ar: "الخطر", en: "Risk" },
  treatment: { ar: "المعالجة", en: "Treatment" },
  heatAlt: {
    ar: "خريطة حرارية 5×5: الاحتمالية أفقيًا والأثر رأسيًا، وموقع كل خطر حسب درجته.",
    en: "5×5 heat map: likelihood across, impact up, each risk placed by its score.",
  },

  // Skills
  skillsLead: { ar: "مهارة بدون دليل ما تنحط: اضغط أي مهارة لترى الأعمال التي تثبتها.", en: "No skill without proof: click any skill to see the work behind it." },
  skill: { ar: "المهارة", en: "Skill" },
  evidence: { ar: "الأدلة", en: "Evidence" },
  status: { ar: "الحالة", en: "Status" },
  proven: { ar: "مُثبتة", en: "Proven" },
  learning: { ar: "قيد التعلم", en: "Learning" },
  showWorks: { ar: "اعرض الأعمال", en: "Show works" },
  provenBy: { ar: "يثبتها", en: "Proven by" },

  // Outliers
  outliersLead: { ar: "مهارات خارج تخصصي، لكنها اللي تخلي شغلي مختلف.", en: "Skills outside my major, and the reason my work feels different." },
  coreCluster: { ar: "التخصص الأساسي", en: "Core major" },
  outliersLabel: { ar: "القيم الخارجة", en: "Outliers" },
  distance: { ar: "المسافة عن التخصص الأساسي", en: "Distance from the core major" },
  relatedWork: { ar: "أعمال مرتبطة", en: "Related work" },
  scatterAlt: {
    ar: "رسم انتشار: تجمّع رئيسي لمهارات التخصص، وخمس نقاط ذهبية بعيدة تمثل المهارات خارج التخصص.",
    en: "Scatter plot: a main cluster of core skills and five distant gold points for skills beyond the major.",
  },

  // Certificates
  viewCertificate: { ar: "عرض الشهادة", en: "View certificate" },

  // Contact
  contactTitle: { ar: "لديك فكرة أو بيانات تنتظر من يفهمها؟ لنتحدث.", en: "Have an idea, or data waiting to be understood? Let's talk." },
  email: { ar: "البريد", en: "Email" },
  cv: { ar: "السيرة الذاتية", en: "CV" },

  // Footer: three lines only; the highlighted part of line 2 is in gold.
  footerLine1: { ar: "لا تكتفي بالإجابة؛", en: "She is never content with the answer;" },
  footerLine2: { ar: "تبحث دائمًا عن ", en: "she is always looking for " },
  footerLine2Gold: { ar: "السؤال الذي لم يُطرح بعد", en: "the question no one has asked yet" },
} satisfies Record<string, Bi | Record<string, Bi>>;
