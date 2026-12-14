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

  sections: {
    about: { ar: "عنّي", en: "About" },
    work: { ar: "الأعمال", en: "Work" },
    skills: { ar: "المهارات", en: "Skills" },
    outliers: { ar: "القيم الخارجة", en: "Outliers" },
    certificates: { ar: "الشهادات", en: "Certificates" },
    contact: { ar: "التواصل", en: "Contact" },
  },

  outliersLead: { ar: "مهارات خارج تخصصي، لكنها اللي تخلي شغلي مختلف.", en: "Skills outside my major, and the reason my work feels different." },
  workLead: { ar: "كل عمل صف في جدول: فلتر، رتّب، وجمّع كما تشاء.", en: "Every work is a row in a dataset: filter, sort, and group it." },
  skillsLead: { ar: "مهارة بدون دليل ما تنحط: اضغط أي مهارة لترى الأعمال التي تثبتها.", en: "No skill without proof: click any skill to see the work behind it." },

  team: { ar: "نوع العمل", en: "Type" },
  role: { ar: "دور رغد", en: "Raghd's role" },
  roleUnset: { ar: "لم يُحدَّد بعد", en: "Not specified yet" },
  individual: { ar: "عمل فردي", en: "Individual work" },
  course: { ar: "المقرر", en: "Course" },
  tools: { ar: "الأدوات", en: "Tools" },
  learning: { ar: "قيد التعلم", en: "Learning" },
  provenBy: { ar: "يثبتها", en: "Proven by" },
  imagePending: { ar: "صورة مطلوبة", en: "Image needed" },
} satisfies Record<string, Bi | Record<string, Bi>>;
