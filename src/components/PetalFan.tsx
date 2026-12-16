// Sana's menu of petals: three gold-edged petals open out of her petal as a fan (at -50°, 0° and 50° around its
// axis, 66 px out, so neighbours are 56 px apart), in 350 ms, and fold back the same way; as they open, each flashes
// in turn (60 ms apart). A petal is 28 px on phones and 32 px on computers: ink with a 1.5 px gold edge and a small
// gold heart (4 px), filled with gold while focused or pressed. Each is a real button (a 44×44 target at least) with
// its name in 14 px paper: under it when the fan opens downward (above it when upward; a long name may run past its
// 44 px target, never into another), beside it on the outer side when the fan opens sideways. No two targets meet.
// The fan stays at least 16 px inside the screen's edges: if it would come closer, it slides inward as a whole.
//   flow  (her place in the hero): drawn under her petal, and below her whole line when it wraps; the page makes
//         room below her line (`room`), so the fan covers no text
//   fixed (her floating spark): drawn around the spark, on the first side with room (away from the conversation,
//         then above, then below)
// Esc, a click outside, the petal again, or choosing a petal closes it. With reduced motion the petals just appear.

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { useLang } from "../lib/i18n";

export type FanItem = { key: string; label: string; aria: string; onPick: () => void };
type Axis = "down" | "up" | "out";

const R = 66;
const ANGLES = [-50, 0, 50];
const PAD = 6;
const EDGE = 16;
/** A petal's size: 28 px on phones, 32 px on computers. */
const iconSize = () => (matchMedia("(min-width: 761px)").matches ? 32 : 28);

type Box = { left: number; top: number; w: number; h: number; side: "r" | "l" | "b" | "t"; px: number; py: number; vis: number };

/** Where each petal goes (its icon's centre, relative to the origin) and which way its name reads. */
function layout(axis: Axis, rtl: boolean, sizes: { w: number; h: number; lw: number }[], ICON: number): Box[] {
  const start = rtl ? 1 : -1; // the first petal goes to the reading start (right in Arabic)
  const [ux, uy, vx, vy] =
    axis === "down" ? [0, 1, -start, 0] : axis === "up" ? [0, -1, -start, 0] : [rtl ? 1 : -1, 0, 0, 1];
  return ANGLES.map((deg, i) => {
    const a = (deg * Math.PI) / 180;
    const px = R * (Math.cos(a) * ux + Math.sin(a) * vx);
    const py = R * (Math.cos(a) * uy + Math.sin(a) * vy);
    const { w, h, lw } = sizes[i];
    const side = axis === "down" ? "b" : axis === "up" ? "t" : px > 0 ? "r" : "l";
    const left = side === "r" ? px - PAD - ICON / 2 : side === "l" ? px + PAD + ICON / 2 - w : px - w / 2;
    const top = side === "b" ? py - 4 - ICON / 2 : side === "t" ? py + 4 + ICON / 2 - h : py - h / 2;
    return { left, top, w, h, side, px, py, vis: side === "b" || side === "t" ? Math.max(w, lw) : w };
  });
}

export function PetalFan({
  id,
  open,
  items,
  trigger,
  mode,
  onClose,
  room,
  avoid,
}: {
  id: string;
  open: boolean;
  items: FanItem[];
  trigger: RefObject<HTMLElement | null>;
  mode: "flow" | "fixed";
  onClose: (refocus: boolean) => void;
  room?: RefObject<HTMLElement | null>; // flow: the space under her line that grows to hold the fan
  avoid?: () => DOMRect | null; // fixed: what the fan should stay clear of (the conversation)
}) {
  const { dir } = useLang();
  const rtl = dir === "rtl";
  const ref = useRef<HTMLSpanElement>(null);
  const [size, setSize] = useState(iconSize);
  useEffect(() => {
    const mq = matchMedia("(min-width: 761px)");
    const on = () => setSize(iconSize());
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  // Placing: measured with the petals in their final size (closed they are only hidden and scaled down).
  useLayoutEffect(() => {
    const fan = ref.current;
    const t = trigger.current;
    if (!fan || !t || !open) {
      if (room?.current) room.current.style.height = "0px";
      return;
    }
    const btns = [...fan.querySelectorAll<HTMLButtonElement>(".pf-btn")];
    const ICON = iconSize();
    const icon = t.querySelector("svg") ?? t;
    const ir = icon.getBoundingClientRect();
    const o = { x: ir.left + ir.width / 2, y: ir.top + ir.height / 2 };
    // Which way each name reads depends only on the axis; the sizes are measured in that arrangement.
    const measure = (axis: Axis) => {
      const sides = layout(axis, rtl, btns.map(() => ({ w: 0, h: 0, lw: 0 })), ICON);
      btns.forEach((b, i) => (b.className = `pf-btn pf-${sides[i].side}`));
      return layout(axis, rtl, btns.map((b) => ({ w: b.offsetWidth, h: b.offsetHeight, lw: b.querySelector(".pf-label")!.scrollWidth })), ICON);
    };
    // Slide inward as a whole if any petal would leave the screen (fixed: also clear of the top bar).
    const slide = (boxes: Box[]) => {
      const minL = Math.min(...boxes.map((b) => o.x + b.left + (b.w - b.vis) / 2));
      const maxR = Math.max(...boxes.map((b) => o.x + b.left + (b.w + b.vis) / 2));
      const dx = minL < EDGE ? EDGE - minL : maxR > innerWidth - EDGE ? innerWidth - EDGE - maxR : 0;
      let dy = 0;
      if (mode === "fixed") {
        const minT = Math.min(...boxes.map((b) => o.y + b.top));
        const maxB = Math.max(...boxes.map((b) => o.y + b.top + b.h));
        dy = minT < 72 ? 72 - minT : maxB > innerHeight - EDGE ? innerHeight - EDGE - maxB : 0;
      }
      // Flow: the petals settle below her whole line (it may wrap beside her petal), into the room made for them.
      if (mode === "flow" && room?.current) {
        const line = room.current.getBoundingClientRect().top;
        const minT = Math.min(...boxes.map((b) => o.y + b.top));
        dy = Math.max(0, line + 2 - minT);
      }
      return { dx, dy };
    };
    const clear = (boxes: Box[], dx: number, dy: number) => {
      const a = avoid?.();
      return boxes.every((b) => {
        const l = o.x + b.left + dx, r = l + b.w, tp = o.y + b.top + dy, bt = tp + b.h;
        return !a || r <= a.left || l >= a.right || bt <= a.top || tp >= a.bottom;
      });
    };
    // The first side where the fan, once slid on screen, stays clear of the conversation.
    const axes: Axis[] = mode === "flow" ? ["down"] : ["out", "up", "down"];
    let pick: { boxes: Box[]; dx: number; dy: number } | null = null;
    for (const axis of axes) {
      const bx = measure(axis);
      const d = slide(bx);
      if (clear(bx, d.dx, d.dy)) {
        pick = { boxes: bx, ...d };
        break;
      }
      pick ??= { boxes: bx, ...d };
    }
    const { boxes, dx, dy } = pick!;
    btns.forEach((b, i) => (b.className = `pf-btn pf-${boxes[i].side}`));
    // The origin: the petal's centre, in the fan's own frame.
    if (mode === "fixed") {
      fan.style.left = `${o.x}px`;
      fan.style.top = `${o.y}px`;
    } else {
      const pr = (fan.offsetParent ?? document.body).getBoundingClientRect();
      fan.style.left = `${o.x - pr.left}px`;
      fan.style.top = `${o.y - pr.top}px`;
    }
    btns.forEach((b, i) => {
      const x = boxes[i];
      b.style.left = `${x.left + dx}px`;
      b.style.top = `${x.top + dy}px`;
      b.style.setProperty("--fx", `${-(x.px + dx)}px`);
      b.style.setProperty("--fy", `${-(x.py + dy)}px`);
      b.style.transformOrigin = `${x.px - x.left}px ${x.py - x.top}px`;
      b.style.setProperty("--rot", `${(Math.atan2(x.px, -x.py) * 180) / Math.PI}deg`); // its tip points away from her
    });
    // Flow: make room under her line for the lowest petal.
    const r = room?.current;
    if (r) {
      const lowest = Math.max(...boxes.map((b) => o.y + b.top + b.h + dy));
      const line = r.getBoundingClientRect().top; // the bottom of her line
      r.style.height = `${Math.max(0, Math.ceil(lowest - line + 6))}px`;
    }
  }, [open, rtl, mode, size, items.map((i) => i.label).join("|")]); // eslint-disable-line react-hooks/exhaustive-deps

  // Esc closes (focus back on her petal); so does a press anywhere outside the fan and its petal.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopImmediatePropagation();
      onClose(true);
    };
    const away = (e: PointerEvent) => {
      const n = e.target as Node;
      if (!ref.current?.contains(n) && !trigger.current?.contains(n)) onClose(false);
    };
    addEventListener("keydown", onKey, true);
    document.addEventListener("pointerdown", away);
    return () => {
      removeEventListener("keydown", onKey, true);
      document.removeEventListener("pointerdown", away);
    };
  }, [open, onClose, trigger]);

  return (
    <span ref={ref} id={id} className={`pfan ${mode}${open ? " open" : ""}`} role="group" aria-hidden={!open}>
      {items.map((it, i) => (
        <button
          key={it.key}
          type="button"
          className="pf-btn"
          style={{ ["--i" as string]: i }}
          aria-label={it.aria}
          tabIndex={open ? 0 : -1}
          onClick={() => {
            onClose(false);
            it.onPick();
          }}
        >
          <svg className="pf-icon" viewBox="-40 -40 80 80" width={size} height={size} aria-hidden="true" focusable="false">
            <path d="M0,-34 C17,-20 19,6 0,28 C-19,6 -17,-20 0,-34Z" vectorEffect="non-scaling-stroke" />
            <circle className="pf-heart" cy="2" r={(2 * 80) / size} />
          </svg>
          <span className="pf-label" dir="auto">
            {it.label}
          </span>
        </button>
      ))}
    </span>
  );
}
