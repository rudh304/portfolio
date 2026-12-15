// Sana's box in the hero, styled after design/prototype-v3.html: her spark and first line, the line on where her
// idea came from, a field and three suggestions. Asking here opens her chat panel (src/components/SanaPanel.tsx)
// with the question, so every conversation lives in one place. The spark gives its first flash as the box appears.

import { useRef, useState, type FormEvent } from "react";
import { useLang } from "../lib/i18n";
import { openSana } from "../lib/sana";
import { Spark } from "./Spark";

export function SanaBox({ visible = true }: { visible?: boolean }) {
  const { s, dir } = useLang();
  const [q, setQ] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const go = (text: string, from: HTMLElement | null) => {
    const t = text.trim().slice(0, 300);
    if (!t) return;
    setQ("");
    openSana({ q: t }, from);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    go(q, inputRef.current);
  };

  const line = s.sana.line;
  const nameAt = line.indexOf(s.sana.lineName);

  return (
    <div className={visible ? "ask on" : "ask"} role="search">
      <label htmlFor="sana-q">
        <Spark size={18} />
        <span>
          {nameAt < 0 ? line : (
            <>
              {line.slice(0, nameAt)}
              <b>{s.sana.lineName}</b>
              {line.slice(nameAt + s.sana.lineName.length)}
            </>
          )}
        </span>
      </label>
      <p className="inspired">{s.sana.inspired}</p>
      <form onSubmit={onSubmit}>
        <input
          id="sana-q"
          ref={inputRef}
          autoComplete="off"
          maxLength={300}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={s.sana.placeholder}
        />
        <button type="submit" aria-label={s.sana.send}>
          {dir === "rtl" ? "←" : "→"}
        </button>
      </form>
      <div className="chips">
        {s.sana.chips.map((c) => (
          <button key={c} type="button" onClick={(e) => go(c, e.currentTarget)}>
            {c}
          </button>
        ))}
      </div>
    </div>
  );
}
