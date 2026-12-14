import type { ReactNode } from "react";

/** A page section. `id` matches the agent's SECTIONS ids so the query bar can scroll to it. */
export function Section({
  id,
  index,
  title,
  lead,
  children,
}: {
  id: string;
  index: string;
  title: string;
  lead?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} tabIndex={-1} aria-labelledby={`${id}-h`} data-inspect={`section:${id}`} className="cv-auto scroll-mt-16 py-16 outline-none md:py-24">
      <header className="mb-8 md:mb-12">
        <p className="mono mb-2 text-xs tracking-wide text-data" dir="ltr">
          <span className="text-muted">{index} /</span> #{id}
        </p>
        <h2 id={`${id}-h`} className="text-3xl leading-tight font-bold md:text-4xl">
          {title}
        </h2>
        {lead && <p className="mt-3 max-w-2xl text-muted">{lead}</p>}
      </header>
      {children}
    </section>
  );
}
