// «الشهادات والتطوع»: five simple cards that rise in one after another (design/prototype-v3.html).
// The SDAIA and data science certificates link to their PDFs with a first-page preview.

import type { CSSProperties } from "react";
import { CREDENTIALS } from "../data/certificates";
import { useLang } from "../lib/i18n";

export function Credentials() {
  const { s } = useLang();
  return (
    <section id="certs" data-s="certs" className="sec sec-certs" aria-labelledby="certs-h" tabIndex={-1}>
      <div className="rv">
        <span className="k">{s.certs.code}</span>
      </div>
      <h2 id="certs-h" className="rv">{s.certs.title}</h2>
      <div className="certs">
        {CREDENTIALS.map((c, i) => {
          const tx = s.certs.items[c.id];
          return (
            <article key={c.id} className="cert" style={{ "--hue": c.hue, transitionDelay: `${i * 0.1}s` } as CSSProperties}>
              <small>{tx.small}</small>
              <h3>{tx.title}</h3>
              <p>{tx.body}</p>
              {c.file && "link" in tx && (
                <>
                  {c.preview && "previewAlt" in tx && (
                    <a href={c.file} target="_blank" rel="noopener" className="cert-preview">
                      <img
                        src={`${c.preview.src}-960.webp`}
                        srcSet={`${c.preview.src}-960.webp 960w, ${c.preview.src}-1920.webp 1920w`}
                        sizes="(min-width: 760px) 360px, 90vw"
                        width={c.preview.w}
                        height={c.preview.h}
                        alt={tx.previewAlt}
                        loading="lazy"
                        decoding="async"
                      />
                    </a>
                  )}
                  <a href={c.file} target="_blank" rel="noopener">
                    {tx.link}
                  </a>
                </>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
