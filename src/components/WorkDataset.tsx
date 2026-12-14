// The works as a dataset: filter, sort, and group (pivot) by type, tool, or course.

import { useMemo, useState } from "react";
import { CATEGORIES, type Bi, type Category } from "../agent/knowledge";
import { COURSES, KINDS, WORKS, type Work } from "../data/projects";
import { UI } from "../data/ui";
import { useLang } from "../lib/i18n";
import { filterLabel, matchesFilter, usePage } from "../lib/page";
import { Icon } from "./icons/Icon";
import { RiskHeatmap } from "./RiskHeatmap";
import { Section } from "./Section";
import { WorkCard } from "./WorkCard";

type Sort = "default" | "name" | "data";
type Group = "none" | "kind" | "tool" | "course";

const NO_COURSE = "—";

function groupKeys(w: Work, g: Group): string[] {
  if (g === "kind") return [w.kind];
  if (g === "tool") return w.tools;
  if (g === "course") return [w.course ?? NO_COURSE];
  return ["all"];
}

function groupName(key: string, g: Group): Bi {
  if (g === "kind") return KINDS[key as keyof typeof KINDS];
  if (g === "course") return key === NO_COURSE ? UI.noCourse : COURSES[key as keyof typeof COURSES];
  return { ar: key, en: key };
}

export function WorkDataset() {
  const { t, lang } = useLang();
  const { filter, setFilter } = usePage();
  const [sort, setSort] = useState<Sort>("default");
  const [group, setGroup] = useState<Group>("none");

  const rows = useMemo(() => {
    const r = WORKS.filter((w) => matchesFilter(w, filter));
    if (sort === "name") r.sort((a, b) => a.name[lang].localeCompare(b.name[lang], lang));
    if (sort === "data") r.sort((a, b) => b.metrics.length - a.metrics.length);
    return r;
  }, [filter, sort, lang]);

  const groups = useMemo(() => {
    const m = new Map<string, Work[]>();
    for (const w of rows) for (const k of groupKeys(w, group)) m.set(k, [...(m.get(k) ?? []), w]);
    return [...m.entries()].sort((a, b) => (group === "none" ? 0 : b[1].length - a[1].length));
  }, [rows, group]);

  const max = Math.max(...groups.map(([, ws]) => ws.length), 1);
  const isCategory = filter && filter in CATEGORIES;

  return (
    <Section id="work" index="02" title={t(UI.sections.work)} lead={t(UI.workLead)}>
      {/* Toolbar */}
      <div className="space-y-3 rounded-xl border border-line bg-surface p-3 md:p-4">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t(UI.filterBy)}>
          <Icon name="filter" size={16} className="text-muted" />
          <Chip active={!filter} onClick={() => setFilter(null)}>
            {t(UI.all)} <Count n={WORKS.length} />
          </Chip>
          {(Object.keys(CATEGORIES) as Category[]).map((c) => (
            <Chip key={c} active={filter === c} onClick={() => setFilter(filter === c ? null : c)}>
              {t(CATEGORIES[c].name)} <Count n={WORKS.filter((w) => w.categories.includes(c)).length} />
            </Chip>
          ))}
          {filter && !isCategory && (
            <button
              onClick={() => setFilter(null)}
              className="inline-flex items-center gap-1.5 rounded-full bg-gold px-3 py-1 text-sm font-medium text-ink"
              aria-label={`${t(UI.clearFilter)}: ${t(filterLabel(filter))}`}
            >
              <span dir="ltr">{t(filterLabel(filter))}</span>
              <Icon name="close" size={14} />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          <Segmented
            label={t(UI.sortBy)}
            icon="sort"
            value={sort}
            onChange={setSort}
            options={(Object.keys(UI.sorts) as Sort[]).map((k) => ({ id: k, label: t(UI.sorts[k]) }))}
          />
          <Segmented
            label={t(UI.groupBy)}
            icon="pivot"
            value={group}
            onChange={setGroup}
            options={(Object.keys(UI.groups) as Group[]).map((k) => ({ id: k, label: t(UI.groups[k]) }))}
          />
        </div>

        <p className="mono border-t border-line pt-2 text-[11px] text-muted" dir="ltr" aria-live="polite">
          <span className="text-data">SELECT</span> * <span className="text-data">FROM</span> works
          {filter && (
            <>
              {" "}
              <span className="text-data">WHERE</span> {isCategory ? "category" : "skill"} = '{filter}'
            </>
          )}
          {group !== "none" && (
            <>
              {" "}
              <span className="text-data">GROUP BY</span> {group}
            </>
          )}
          {sort !== "default" && (
            <>
              {" "}
              <span className="text-data">ORDER BY</span> {sort}
            </>
          )}
          <span className="text-gold"> → {rows.length} {t(UI.rows)}</span>
        </p>
      </div>

      {/* Results */}
      {rows.length === 0 ? (
        <p className="mt-8 text-muted">{t(UI.noResults)}</p>
      ) : (
        <div className="mt-8 space-y-10">
          {groups.map(([key, ws]) => (
            <div key={key}>
              {group !== "none" && (
                <div className="mb-4 flex items-center gap-3">
                  <h3 className="shrink-0 font-semibold" dir={group === "tool" ? "ltr" : undefined}>
                    {t(groupName(key, group))}
                  </h3>
                  <span className="num text-xs text-muted">{ws.length}</span>
                  <span className="h-1.5 rounded-full bg-data/70" style={{ width: `${(ws.length / max) * 30}%` }} aria-hidden="true" />
                </div>
              )}
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {ws.map((w) => (
                  <WorkCard key={`${key}-${w.id}`} work={w} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <RiskHeatmap className="mt-14" />
    </Section>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm transition ${
        active ? "border-data bg-data/15 text-text" : "border-line text-muted hover:border-line-strong hover:text-text"
      }`}
    >
      {children}
    </button>
  );
}

const Count = ({ n }: { n: number }) => <span className="num text-xs opacity-70">{n}</span>;

function Segmented<T extends string>({
  label,
  icon,
  value,
  onChange,
  options,
}: {
  label: string;
  icon: "sort" | "pivot";
  value: T;
  onChange: (v: T) => void;
  options: { id: T; label: string }[];
}) {
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label={label}>
      <span className="inline-flex items-center gap-1 text-muted">
        <Icon name={icon} size={16} /> {label}
      </span>
      <div className="flex flex-wrap rounded-lg border border-line p-0.5">
        {options.map((o) => (
          <button
            key={o.id}
            aria-pressed={value === o.id}
            onClick={() => onChange(o.id)}
            className={`rounded-md px-2.5 py-1 transition ${value === o.id ? "bg-surface-2 text-data" : "text-muted hover:text-text"}`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
