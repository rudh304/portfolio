// Skills as a data table. Each row links to the works that prove it; clicking filters the works grid.

import { workById } from "../data/projects";
import { SKILL_GROUPS, SKILL_ROWS, proofOf, type SkillGroup } from "../data/skills";
import { UI } from "../data/ui";
import { useLang } from "../lib/i18n";
import { usePage } from "../lib/page";
import { Icon } from "./icons/Icon";
import { Section } from "./Section";

const MAX_PROOF = Math.max(...SKILL_ROWS.map((r) => proofOf(r).length));

export function SkillsTable() {
  const { t } = useLang();
  const { setFilter, scrollTo } = usePage();
  const groups = Object.keys(SKILL_GROUPS) as SkillGroup[];

  const show = (proof: string) => {
    setFilter(proof);
    scrollTo("work");
  };

  return (
    <Section id="skills" index="03" title={t(UI.sections.skills)} lead={t(UI.skillsLead)}>
      <div className="overflow-hidden rounded-xl border border-line bg-surface">
        <table className="w-full text-sm">
          <thead className="bg-surface-2 text-xs text-muted">
            <tr>
              <th scope="col" className="px-3 py-2.5 sm:px-4 text-start font-medium">{t(UI.skill)}</th>
              <th scope="col" className="px-3 py-2.5 sm:px-4 text-start font-medium">{t(UI.evidence)}</th>
              <th scope="col" className="hidden px-3 py-2.5 sm:px-4 text-start font-medium md:table-cell">{t(UI.provenBy)}</th>
              <th scope="col" className="px-3 py-2.5 sm:px-4 text-end font-medium">{t(UI.status)}</th>
            </tr>
          </thead>
          {groups.map((g) => (
            <tbody key={g} className="border-t border-line">
              <tr>
                <th colSpan={4} scope="colgroup" className="mono bg-bg/40 px-4 pt-3 pb-1 text-start text-[11px] font-normal text-data">
                  {t(SKILL_GROUPS[g])}
                </th>
              </tr>
              {SKILL_ROWS.filter((r) => r.group === g).map((r) => {
                const proof = proofOf(r);
                const proven = proof.length > 0;
                return (
                  <tr key={r.name} className="group border-t border-line/60 transition-colors hover:bg-surface-2" data-inspect={`skill:${r.name}`}>
                    <th scope="row" className="px-3 py-2.5 sm:px-4 text-start font-medium">
                      {proven ? (
                        <button
                          onClick={() => show(r.proof!)}
                          className="inline-flex items-center gap-1.5 text-start underline decoration-line-strong decoration-dotted underline-offset-4 hover:text-data hover:decoration-data"
                          title={t(UI.showWorks)}
                        >
                          {r.name}
                          <Icon name="filter" size={13} className="opacity-0 transition group-hover:opacity-100" />
                        </button>
                      ) : (
                        <span className="text-muted">{r.name}</span>
                      )}
                    </th>
                    <td className="px-3 py-2.5 sm:px-4">
                      <span className="flex items-center gap-2">
                        <span className="num w-4 text-xs text-muted">{proof.length}</span>
                        <span className="h-1.5 w-10 overflow-hidden rounded-full bg-line sm:w-24" aria-hidden="true">
                          <span className="block h-full rounded-full bg-data" style={{ width: `${(proof.length / MAX_PROOF) * 100}%` }} />
                        </span>
                      </span>
                    </td>
                    <td className="hidden px-3 py-2.5 sm:px-4 text-xs text-muted md:table-cell">
                      {proof.map((id) => t(workById(id)!.name)).join(" · ") || "—"}
                    </td>
                    <td className="px-3 py-2.5 sm:px-4 text-end">
                      {proven ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-data/15 px-2 py-0.5 text-xs whitespace-nowrap text-data">
                          <span className="size-1.5 rounded-full bg-data" aria-hidden="true" /> {t(UI.proven)}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-dashed border-line-strong px-2 py-0.5 text-xs whitespace-nowrap text-muted">
                          {t(UI.learning)}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          ))}
        </table>
      </div>
    </Section>
  );
}
