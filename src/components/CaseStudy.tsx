// Case studies (rose farms, Rasin), from the prototype's CS object: four steps that enter one after another —
// question → data/method → finding → recommendation/result. Shown in their own <dialog> from the card, and as
// the «دراسة الحالة» tab of the viewer. Texts in src/i18n (cases[id]); **…** = highlighted.

import { useEffect, useRef } from "react";
import { Marked, useLang } from "../lib/i18n";
import { usePage } from "../lib/page";

export const CASE_HUE: Record<string, string> = { "taif-rose": "#D9578A", "rasin-center": "#00B3A4" };
type CaseId = "taif-rose" | "rasin-center";

export function CaseSteps({ id, withTitle = true }: { id: string; withTitle?: boolean }) {
  const { s } = useLang();
  const c = s.cases[id as CaseId];
  if (!c) return null;
  return (
    <div className="cs-body" style={{ ["--hue" as string]: CASE_HUE[id] }}>
      {withTitle && <h3 id={`cs-${id}`}>{c.title}</h3>}
      <ol>
        {c.steps.map((st, i) => (
          <li key={i} className="st" style={{ animationDelay: `${0.15 + i * 0.18}s` }}>
            <b aria-hidden="true">{i + 1}</b>
            <h4>{st.head}</h4>
            <p>
              <Marked text={st.text} />
            </p>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function CaseStudyDialog() {
  const { s } = useLang();
  const { caseStudy, closeCase } = usePage();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (caseStudy && !d.open) d.showModal();
    if (!caseStudy && d.open) d.close();
  }, [caseStudy]);

  return (
    <dialog
      ref={ref}
      className="cs-dialog"
      onClose={closeCase}
      onClick={(e) => e.target === ref.current && closeCase()}
      aria-labelledby={caseStudy ? `cs-${caseStudy}` : undefined}
    >
      {caseStudy && (
        <div className="cs" key={caseStudy}>
          <header>
            <span className="k">{s.cases.code}</span>
            <button type="button" className="x" onClick={closeCase} aria-label={s.viewer.close} autoFocus>
              ✕
            </button>
          </header>
          <CaseSteps id={caseStudy} />
        </div>
      )}
    </dialog>
  );
}
