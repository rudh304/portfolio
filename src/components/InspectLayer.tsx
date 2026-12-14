// Inspect mode (I): hover or focus any element marked with data-inspect and a DevTools-style tooltip shows
// its tag, size, tools, course, and link. Everything comes from src/data — nothing is made up here.

import { useEffect, useState } from "react";
import type { Bi } from "../agent/knowledge";
import { CERTIFICATES } from "../data/certificates";
import { PROFILE } from "../data/profile";
import { BEYOND, COURSES, KINDS, WORKS, workById } from "../data/projects";
import { SKILL_GROUPS, SKILL_ROWS, proofOf } from "../data/skills";
import { UI } from "../data/ui";
import { useLang } from "../lib/i18n";

type Row = [key: string, value: string];
interface Info {
  id: string;
  rows: Row[];
}

function describe(key: string, t: (b: Bi) => string): Info | null {
  const [kind, ...rest] = key.split(":");
  const id = rest.join(":");
  const names = (ids: string[]) => ids.map((x) => t(workById(x)!.name)).join("، ") || "—";

  if (kind === "work") {
    const w = WORKS.find((x) => x.id === id);
    if (!w) return null;
    const link = w.links[0]?.href ?? (w.media.some((m) => m.ready) ? `viewer · ${w.media.filter((m) => m.ready).length} ${t(UI.pages)}` : "—");
    return {
      id: w.id,
      rows: [
        ["type", t(KINDS[w.kind])],
        ["tools", w.tools.join(", ")],
        ["course", w.course ? t(COURSES[w.course]) : "—"],
        ["team", w.team ? t(w.team) : t(UI.individual)],
        ["role", w.role ? t(w.role) : w.team ? t(UI.roleUnset) : "—"],
        ["link", link],
      ],
    };
  }
  if (kind === "skill") {
    const r = SKILL_ROWS.find((x) => x.name === id);
    if (!r) return null;
    const proof = proofOf(r);
    return {
      id: r.proof ?? "learning",
      rows: [
        ["group", t(SKILL_GROUPS[r.group])],
        ["status", proof.length ? t(UI.proven) : t(UI.learning)],
        ["proof", names(proof)],
      ],
    };
  }
  if (kind === "outlier") {
    const b = BEYOND.find((x) => x.id === id);
    if (!b) return null;
    return { id: b.id, rows: [["skill", t(b.name)], ["evidence", String(b.evidence.length)], ["works", names(b.projectIds)]] };
  }
  if (kind === "certificate") {
    const c = CERTIFICATES.find((x) => x.id === id);
    if (!c) return null;
    return { id: c.id, rows: [["issuer", t(c.issuer)], ["date", c.date], ["file", c.file ?? "—"]] };
  }
  if (kind === "section") {
    return { id, rows: [["section", t(UI.sections[id as keyof typeof UI.sections] ?? { ar: id, en: id })]] };
  }
  if (kind === "profile") {
    return { id: "profile", rows: [["major", t(PROFILE.major)], ["gpa", PROFILE.gpa], ["graduation", PROFILE.graduation]] };
  }
  return null;
}

export function InspectLayer({ active, onExit }: { active: boolean; onExit: () => void }) {
  const { t } = useLang();
  const [target, setTarget] = useState<{ el: HTMLElement; info: Info; rect: DOMRect } | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle("inspecting", active);
    if (!active) {
      setTarget(null);
      return;
    }
    const pick = (node: EventTarget | null) => {
      const el = (node as HTMLElement | null)?.closest?.<HTMLElement>("[data-inspect]");
      if (!el) return setTarget(null);
      const info = describe(el.dataset.inspect!, t);
      setTarget(info ? { el, info, rect: el.getBoundingClientRect() } : null);
    };
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        pick(e.target);
      });
    };
    const onFocus = (e: FocusEvent) => pick(e.target);
    const onScroll = () => setTarget((s) => (s ? { ...s, rect: s.el.getBoundingClientRect() } : s));
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !document.querySelector("dialog[open]") && onExit();

    document.addEventListener("pointermove", onMove);
    document.addEventListener("pointerdown", onMove);
    document.addEventListener("focusin", onFocus);
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerdown", onMove);
      document.removeEventListener("focusin", onFocus);
      removeEventListener("scroll", onScroll);
      removeEventListener("keydown", onKey);
      cancelAnimationFrame(raf);
      document.documentElement.classList.remove("inspecting");
    };
  }, [active, onExit, t]);

  if (!active) return null;

  const r = target?.rect;
  // Tooltip below the element when there is room, otherwise above; clamped to the viewport.
  const below = r ? innerHeight - r.bottom > 200 || r.top < 200 : true;
  const tipTop = r ? (below ? Math.min(r.bottom + 8, innerHeight - 190) : Math.max(r.top - 8, 70)) : 0;
  const tipLeft = r ? Math.min(Math.max(8, r.left), innerWidth - 328) : 0;

  return (
    <>
      <p className="intro-in pointer-events-none fixed inset-x-0 top-16 z-50 mx-auto w-fit rounded-full bg-ink px-3 py-1 text-xs text-paper shadow-lg" role="status">
        <span className="me-1.5 inline-block size-1.5 rounded-full bg-teal align-middle" aria-hidden="true" />
        {t(UI.inspectOn)}
      </p>

      {target && r && (
        <>
          <div
            className="pointer-events-none fixed z-40 rounded-sm border-2 border-teal bg-teal/10 transition-all duration-100"
            style={{ top: r.top, left: r.left, width: r.width, height: r.height }}
            aria-hidden="true"
          />
          <div
            dir="ltr"
            className="pointer-events-none fixed z-50 w-80 rounded-md border border-white/10 bg-[#0B0E13] p-2.5 font-mono text-[11px] leading-5 text-[#E6E3DB] shadow-2xl"
            style={{ top: tipTop, left: tipLeft, transform: below ? undefined : "translateY(-100%)" }}
            role="tooltip"
          >
            <div className="flex items-baseline justify-between gap-2 border-b border-white/10 pb-1.5">
              <span className="truncate">
                <span className="text-[#C792EA]">{target.el.tagName.toLowerCase()}</span>
                <span className="text-[#E2B04A]">#{target.info.id}</span>
              </span>
              <span className="shrink-0 text-[#8A8F98]">
                {Math.round(r.width)} × {Math.round(r.height)}
              </span>
            </div>
            <dl className="mt-1.5 grid grid-cols-[4.5rem_1fr] gap-x-2">
              {target.info.rows.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-[#00B3A4]">{k}</dt>
                  <dd className="truncate" dir="auto" title={v}>
                    {v}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </>
      )}
    </>
  );
}
