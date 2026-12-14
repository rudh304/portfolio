// «مهارة بدون دليل ما تنحط»: every skill is linked to the works that prove it.
// `proof` is a skill id from SKILLS in src/agent/knowledge.ts; the proving works are the projects listing that id.
// A skill with no proof (or no proving work) is shown as "learning" instead of being hidden.

import { PROJECTS, type Bi } from "../agent/knowledge";

export interface SkillRow {
  name: string;
  group: SkillGroup;
  proof: string | null;
}

export type SkillGroup = "data" | "systems" | "db" | "business" | "pm" | "web" | "ai";

export const SKILL_GROUPS: Record<SkillGroup, Bi> = {
  data: { ar: "تحليل البيانات", en: "Data analysis" },
  systems: { ar: "تحليل وتصميم النظم", en: "Systems analysis" },
  db: { ar: "قواعد البيانات", en: "Databases" },
  business: { ar: "أنظمة الأعمال", en: "Business systems" },
  pm: { ar: "إدارة المشاريع", en: "Project management" },
  web: { ar: "تطوير الويب", en: "Web development" },
  ai: { ar: "الذكاء الاصطناعي", en: "AI" },
};

export const SKILL_ROWS: SkillRow[] = [
  { name: "Power BI", group: "data", proof: "powerbi" },
  { name: "Excel", group: "data", proof: "excel" },
  { name: "SQL", group: "data", proof: "sql" },
  { name: "Python (Pandas)", group: "data", proof: null },
  { name: "Tableau", group: "data", proof: null },
  { name: "BPMN", group: "systems", proof: "bpmn" },
  { name: "UML", group: "systems", proof: "uml" },
  { name: "ERD", group: "systems", proof: "database" },
  { name: "جمع المتطلبات / Requirements", group: "systems", proof: "requirements" },
  { name: "MySQL", group: "db", proof: null },
  { name: "SQL Server", group: "db", proof: null },
  { name: "ERP (SAP / Odoo)", group: "business", proof: null },
  { name: "CRM", group: "business", proof: null },
  { name: "PMI", group: "pm", proof: "pm" },
  { name: "Agile / Scrum", group: "pm", proof: null },
  { name: "Jira", group: "pm", proof: null },
  { name: "Trello", group: "pm", proof: null },
  { name: "HTML", group: "web", proof: "web" },
  { name: "CSS", group: "web", proof: "web" },
  { name: "JavaScript", group: "web", proof: "web" },
  { name: "React", group: "web", proof: null },
  { name: "هندسة الأوامر / AI Prompting", group: "ai", proof: "ai" },
];

/** Ids of the works that prove a skill row (empty → "learning"). */
export const proofOf = (row: SkillRow): string[] =>
  row.proof ? PROJECTS.filter((p) => p.skills.includes(row.proof!)).map((p) => p.id) : [];
