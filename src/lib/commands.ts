// Turns query-bar text into a local Command, or null (→ the agent answers it).

import { normalize } from "../agent/normalize";
import { CATEGORIES, PROJECTS, SKILLS, type Category } from "../agent/knowledge";
import { COMMANDS, GROUP_WORDS, type Command } from "../data/commands";

const PREFIX = /^\s*(filter|فلتر|فلترة|فلترة|group|تجميع|جمع|جمّع|open|افتح|go|انتقل)\s*[:：]\s*(.+)$/i;

/** Category or skill id for free text like "Power BI", "باور بي اي", "dashboards". */
export function resolveFilter(text: string): string | null {
  const q = normalize(text);
  for (const s of SKILLS) if ([s.name, ...s.aliases].some((a) => normalize(a) === q)) return s.id;
  for (const c of Object.keys(CATEGORIES) as Category[]) {
    if (c === q || [CATEGORIES[c].name.ar, CATEGORIES[c].name.en, ...CATEGORIES[c].keywords].some((k) => normalize(k) === q)) return c;
  }
  // Last resort: a skill alias contained in the text ("power bi dashboards").
  for (const s of SKILLS) if ([s.name, ...s.aliases].some((a) => normalize(a).length > 2 && q.includes(normalize(a)))) return s.id;
  return null;
}

/** True for "verb: something" input, so an unknown command gets a hint instead of an agent answer. */
export const looksLikeCommand = (input: string) => PREFIX.test(input);

export function parseCommand(input: string): Command | null {
  const m = input.match(PREFIX);
  if (m) {
    const verb = normalize(m[1]);
    const arg = m[2];
    const q = normalize(arg);
    if (["filter", "فلتر", "فلتره"].includes(verb)) {
      if (["all", "الكل", "none"].includes(q)) return { type: "filter", value: null };
      const f = resolveFilter(arg);
      return f ? { type: "filter", value: f } : null;
    }
    if (["group", "تجميع", "جمع"].includes(verb)) {
      for (const [g, words] of Object.entries(GROUP_WORDS)) if (words.some((w) => normalize(w) === q)) return { type: "group", value: g as keyof typeof GROUP_WORDS };
      return null;
    }
    if (["open", "افتح"].includes(verb)) {
      const p = PROJECTS.find((x) => [x.name.ar, x.name.en, ...x.aliases].some((a) => normalize(a) === q || q.includes(normalize(a))));
      return p ? { type: "open", id: p.id } : null;
    }
    if (["go", "انتقل"].includes(verb)) return parseCommand(arg);
  }

  const q = normalize(input);
  for (const c of COMMANDS) if (c.phrases.some((p) => normalize(p) === q)) return c.cmd;
  return null;
}
