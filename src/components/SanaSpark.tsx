// Sana's spark: her living petal (24 px, calm / thinking / answering, Petal.tsx) and the only way she shows herself. No box.
//   Computer: floats ~28 px above and beside the cursor, following with soft easing (0.08). When the cursor comes
//   within 48 px it stops, grows a little and glows, so it can be clicked. If the cursor rests over text for 2 s,
//   it moves aside to the nearest empty space.
//   Phone (and touch screens): rests at the end of the bottom strip, floating gently up and down.
//   Reduced motion: still, in the corner.
// (The tour has its own caption bar: src/components/SanaTour.tsx.)
// It writes beside itself, as text on the page (paper, with an ink shadow, no bubble):
// On phones these words sit above the spark, or under the top bar, wherever no text or label lies.
// While Sana's place in the hero (SanaHero.tsx) is on screen the spark hides: she is there already.
//   • a hint: after 6 s on the rose farms or Rasin in the works list, it flies beside it: «هل أعرّفك على ما يكشفه هذا العمل؟» (twice per
//     session at most, never during the tour, never again once closed)
//   • her offers (src/lib/visitor.ts), at most twice a visit, each closed with ✕, never during a task, the tour,
//     the conversation or a dialog (it waits for them): «يبدو أن مجال … يهمك. هل أُعدّ لك ملفًا مركّزًا عليه؟»
//     after two works of one field, and «هل أُجهّز لك رسالة طلب مقابلة؟» at the contact section once a role is known
// Clicking it (or Ctrl/⌘ K, or «اسأل سَنا») opens the conversation (src/components/SanaChat.tsx) beside it; while
// the conversation is open, it opens and closes her menu of petals (PetalFan.tsx) instead.

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLang } from "../lib/i18n";
import { openSana, setChatFan, sparkEl, sparkPos, useSana, type Point } from "../lib/sana";
import { REVEAL, useStage } from "../lib/scene";
import { readStore, writeStore } from "../lib/storage";
import { roleForField } from "../agent/roles";
import { exploreField, startInterview, taskRunning } from "../lib/tasks";
import { markOffered, visitor, wasOffered, type Offer } from "../lib/visitor";
import { Petal, useSanaState } from "./Petal";

const HINT_WORKS = ["taif-rose", "rasin-center"] as const;
type HintWork = (typeof HINT_WORKS)[number];
const HINT_MAX = 2;
const HINT_COUNT = "sana-hint-count";
const HINT_OFF = "sana-hint-off";
const EASE = 0.08;
const NEAR = 48;
const OFFSET = 28;

type Say = { kind: "hint"; text: string; work: HintWork } | { kind: "offer"; text: string; offer: Offer } | null;
const OFFER_MAX = 2;
const OFFER_COUNT = "sana-offer-count";

/** True when visible text lies under the box around a point. */
function textUnder(p: Point, r = 16): boolean {
  const range = document.createRange();
  for (const [dx, dy] of [[0, 0], [-r, -r], [r, -r], [-r, r], [r, r]]) {
    for (const el of document.elementsFromPoint(p.x + dx, p.y + dy)) {
      if (el.closest(".sana-spark, .sana-say, .sana-chat")) continue;
      for (const n of el.childNodes) {
        if (n.nodeType !== Node.TEXT_NODE || !n.textContent?.trim()) continue;
        range.selectNodeContents(n);
        for (const b of range.getClientRects())
          if (b.width && b.left < p.x + r && b.right > p.x - r && b.top < p.y + r && b.bottom > p.y - r) return true;
      }
    }
  }
  return false;
}

/** The nearest point around `p` with no text under it (searching outward), or null. */
function freeSpot(p: Point): Point | null {
  for (let R = 40; R <= 240; R += 40)
    for (let a = 0; a < 12; a++) {
      const q = { x: p.x + Math.cos((a * Math.PI) / 6) * R, y: p.y + Math.sin((a * Math.PI) / 6) * R };
      if (q.x < 24 || q.y < 80 || q.x > innerWidth - 24 || q.y > innerHeight - 24) continue;
      if (!textUnder(q)) return q;
    }
  return null;
}

/** Beside an element's text, at its reading end (where a sentence can follow), inside the screen. */
function besideText(el: Element | null, rtl: boolean): Point | null {
  if (!el) return null;
  const range = document.createRange();
  range.selectNodeContents(el);
  const b = range.getBoundingClientRect();
  if (!b.width) return null;
  let x = rtl ? b.left - OFFSET : b.right + OFFSET;
  let y = b.top + Math.min(b.height / 2, 40);
  if (x < 40 || x > innerWidth - 40) {
    x = rtl ? b.right - 12 : b.left + 12;
    y = b.bottom + 24;
  }
  return { x: Math.max(24, Math.min(innerWidth - 24, x)), y: Math.max(80, Math.min(innerHeight - 60, y)) };
}

export function SanaSpark() {
  const { s, dir, lang } = useLang();
  const { open, tour, anchor, hero, fan } = useSana();
  const stage = useStage();
  const state = useSanaState();
  const [near, setNear] = useState(false);
  const [say, setSay] = useState<Say>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const sayRef = useRef<HTMLDivElement>(null);
  // Stable, so the button stays attached between renders (her menu in SanaChat measures it in the same commit).
  const setBtn = useCallback((el: HTMLButtonElement | null) => {
    btn.current = el;
    sparkEl.current = el;
  }, []);
  const cur = useRef<Point>({ x: -100, y: -100 });
  const fixed = useRef<Point | null>(null); // a place to fly to and stay (conversation, hint)
  const hintShown = useRef(Number(readStore("session", HINT_COUNT) ?? 0));
  const offersShown = useRef(Number(readStore("session", OFFER_COUNT) ?? 0));
  // Hidden while Sana's place in the hero is on screen (it speaks for her there).
  const shown = stage >= REVEAL.spark && (!hero || open);
  const rtl = dir === "rtl";

  const mode = () => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return "still";
    if (matchMedia("(max-width: 760px)").matches || !matchMedia("(hover: hover) and (pointer: fine)").matches) return "dock";
    return "follow";
  };
  const corner = (): Point => {
    const phone = matchMedia("(max-width: 760px)").matches;
    const m = phone ? 30 : 40;
    return { x: rtl ? m : innerWidth - m, y: innerHeight - (phone ? 28 : 40) };
  };

  // The motion: one loop, writing transforms directly (no re-render per frame).
  useEffect(() => {
    const mouse = { x: -1, y: -1, moved: 0 };
    let aside: Point | null = null; // where it stepped to, off the text, until the cursor moves again
    let idleChecked = false;
    let isNear = false;
    let lastD = Infinity;
    let raf = 0;
    cur.current = corner();
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.moved = performance.now();
      aside = null;
      idleChecked = false;
    };
    const frame = (now: number) => {
      const m = mode();
      let target: Point;
      if (fixed.current) {
        target = fixed.current;
        if (isNear) setNear((isNear = false));
      }
      else if (m !== "follow" || mouse.x < 0) target = corner();
      else {
        // At rest the spark sits ~40 px from the cursor, so "near" means the cursor moving toward it into 48 px;
        // it lets go once the cursor is 64 px away.
        const d = Math.hypot(mouse.x - cur.current.x, mouse.y - cur.current.y);
        const approaching = now - mouse.moved < 120 && d < lastD - 0.3;
        const close = isNear ? d < NEAR + 16 : d < NEAR && approaching;
        lastD = d;
        if (close !== isNear) setNear((isNear = close));
        if (close) target = cur.current;
        else target = aside ?? { x: mouse.x + (rtl ? -OFFSET : OFFSET), y: mouse.y - OFFSET };
        // The cursor has rested 2 s and the spark is over text: step aside to the nearest empty space.
        if (!close && !idleChecked && now - mouse.moved > 2000) {
          idleChecked = true;
          if (textUnder(cur.current)) aside = freeSpot(cur.current) ?? { ...cur.current };
        }
      }
      const k = m === "still" ? 1 : EASE;
      cur.current = { x: cur.current.x + (target.x - cur.current.x) * k, y: cur.current.y + (target.y - cur.current.y) * k };
      sparkPos.x = cur.current.x;
      sparkPos.y = cur.current.y;
      if (btn.current) btn.current.style.transform = `translate(${cur.current.x - 22}px, ${cur.current.y - 22}px)`;
      const sy = sayRef.current;
      if (sy && !sy.classList.contains("phone")) {
        const w = sy.offsetWidth;
        let x = rtl ? cur.current.x - 20 - w : cur.current.x + 20;
        if (x < 12 || x + w > innerWidth - 12) x = rtl ? cur.current.x + 20 : cur.current.x - 20 - w;
        x = Math.max(12, Math.min(innerWidth - 12 - w, x));
        sy.style.transform = `translate(${x}px, ${Math.max(72, cur.current.y - 14)}px)`;
      }
      raf = requestAnimationFrame(frame);
    };
    addEventListener("pointermove", onMove);
    raf = requestAnimationFrame(frame);
    return () => {
      removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rtl]);

  // The conversation: the spark stops where it is (or at the middle, for Ctrl/⌘ K); once the text is placed, it
  // stands at the start of it (SanaChat tells it where).
  const chatStart = useRef<Point | null>(null);
  useEffect(() => {
    if (open) {
      fixed.current = chatStart.current ?? { ...anchor };
      setSay(null);
    } else {
      chatStart.current = null;
      if (tour === null) fixed.current = null;
    }
  }, [open, anchor, tour]);
  useEffect(() => {
    const on = (e: Event) => {
      if (mode() !== "follow") return;
      chatStart.current = (e as CustomEvent<Point>).detail;
      fixed.current = chatStart.current;
    };
    addEventListener("sana-anchor", on);
    return () => removeEventListener("sana-anchor", on);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The hint: 6 s on the rose farms or Rasin in the works list (hovered, or opened on a phone).
  useEffect(() => {
    const on = (e: Event) => {
      const id = (e as CustomEvent<string>).detail as HintWork;
      if (!HINT_WORKS.includes(id) || tour !== null || open || say || taskRunning() || document.querySelector("dialog[open]")) return;
      if (hintShown.current >= HINT_MAX || readStore("session", HINT_OFF) === "1") return;
      hintShown.current += 1;
      writeStore("session", HINT_COUNT, String(hintShown.current));
      fixed.current = mode() === "follow" ? besideText(document.querySelector(`[data-work="${id}"] [data-name]`), rtl) : null;
      setSay({ kind: "hint", text: s.sana.hint, work: id });
    };
    addEventListener("sana-dwell", on);
    return () => removeEventListener("sana-dwell", on);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tour, open, say?.kind, rtl, s]);

  // Her offers: shown when nothing else is under way (a task, the tour, the conversation, a dialog, another line of
  // hers, her place in the hero on screen); until then the offer waits, up to a minute.
  const busy = useRef(false);
  busy.current = tour !== null || open || !!say || hero;
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const on = (e: Event) => {
      const o = (e as CustomEvent<Offer>).detail;
      let tries = 0;
      const show = () => {
        if (offersShown.current >= OFFER_MAX || wasOffered(o)) return;
        if (busy.current || taskRunning() || document.querySelector("dialog[open]")) {
          if (++tries < 60) timer = setTimeout(show, 1000);
          return;
        }
        offersShown.current += 1;
        writeStore("session", OFFER_COUNT, String(offersShown.current));
        markOffered(o);
        fixed.current = null;
        setSay({ kind: "offer", offer: o, text: o.kind === "field" ? s.sana.offerField.replace("{field}", s.data.fields[o.field]) : s.sana.offerInterview });
      };
      show();
    };
    addEventListener("sana-offer", on);
    return () => {
      removeEventListener("sana-offer", on);
      clearTimeout(timer);
    };
  }, [s]);

  const acceptOffer = (o: Offer, from: HTMLElement) => {
    setSay(null);
    if (o.kind === "interview") return startInterview(visitor().role, lang, true);
    const role = roleForField(o.field);
    if (role) exploreField(o.field, role, lang);
    from.blur();
  };

  // A hint or an offer leaves with the tour or the conversation, or after a while.
  useEffect(() => {
    if (!say) return;
    const id = setTimeout(() => {
      setSay(null);
      fixed.current = null;
    }, say.kind === "hint" ? 12000 : 15000);
    return () => clearTimeout(id);
  }, [say]);

  const dropHint = (off: boolean) => {
    if (off) writeStore("session", HINT_OFF, "1");
    setSay(null);
    fixed.current = null;
  };

  const phone = typeof matchMedia !== "undefined" && mode() !== "follow";

  // Phones: above the spark if no text or label lies there, else under the top bar, else (the welcome) nowhere.
  const [place, setPlace] = useState<"low" | "high" | "none">("low");
  useLayoutEffect(() => {
    if (!say || !phone) return;
    const el = sayRef.current;
    if (!el) return;
    el.hidden = false; // measure it where it would be
    const clear = () => {
      const r = el.getBoundingClientRect();
      const range = document.createRange();
      const hit = (b: DOMRect) => b.width > 0 && b.left < r.right && b.right > r.left && b.top < r.bottom && b.bottom > r.top;
      for (const sp of document.querySelectorAll("#labels.on span")) if (hit(sp.getBoundingClientRect())) return false;
      const walker = document.createTreeWalker(document.getElementById("main")!, NodeFilter.SHOW_TEXT);
      for (let n; (n = walker.nextNode()); ) {
        if (!n.textContent?.trim() || n.parentElement?.closest(".sr-only")) continue;
        range.selectNodeContents(n);
        for (const b of range.getClientRects()) if (hit(b)) return false;
      }
      return true;
    };
    for (const p of ["low", "high"] as const) {
      el.dataset.place = p;
      if (clear()) return setPlace(p);
    }
    setPlace("low");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [say, phone]);
  return (
    <>
      <button
        ref={setBtn}
        type="button"
        className={"sana-spark" + (shown ? "" : " off") + (near ? " near" : "") + (phone ? " dock" : "")}
        onClick={(e) => (open ? setChatFan(!fan) : openSana({}, e.currentTarget))}
        aria-label={open ? s.sana.menu.label : s.query.open}
        aria-expanded={open ? fan : false}
        aria-controls={open ? "sc-fan" : undefined}
        tabIndex={shown ? 0 : -1}
      >
        <Petal state={state} size={24} beacon />
      </button>
      {say && shown && !open && (
        <div
          ref={sayRef}
          className={phone ? "sana-say phone" : "sana-say"}
          data-place={phone ? place : undefined}
          hidden={phone && place === "none"}
          role="status"
        >
          <p>{say.text}</p>
          {say.kind === "hint" && (
            <p className="say-links">
              <button type="button" className="tl gold" onClick={(e) => { const q = s.sana.hintQ[say.work!]; dropHint(false); openSana({ q }, e.currentTarget); }}>
                {s.sana.hintYes}
              </button>{" "}
              ·{" "}
              <button type="button" className="tl" onClick={() => dropHint(true)} aria-label={s.sana.hintClose}>
                ✕
              </button>
            </p>
          )}
          {say.kind === "offer" && (
            <p className="say-links">
              <button type="button" className="tl gold" onClick={(e) => acceptOffer(say.offer, e.currentTarget)}>
                {s.sana.hintYes}
              </button>{" "}
              ·{" "}
              <button type="button" className="tl" onClick={() => setSay(null)} aria-label={s.sana.hintClose}>
                ✕
              </button>
            </p>
          )}
        </div>
      )}
    </>
  );
}
