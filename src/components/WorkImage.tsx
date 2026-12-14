import { COURSES, KINDS, mediaSrc, type Media, type Work } from "../data/projects";
import { useLang } from "../lib/i18n";

/** A work image as responsive, lazy WebP, or — while the image doesn't exist yet — a cover designed from text. */
export function WorkImage({
  media,
  work,
  sizes = "(min-width: 1024px) 50vw, 100vw",
  eager = false,
  className = "",
}: {
  media: Media;
  work?: Work;
  sizes?: string;
  eager?: boolean;
  className?: string;
}) {
  const { t } = useLang();

  if (!media.ready) return work ? <TextCover work={work} className={className} /> : null;

  const webp = media.webp !== false;
  return (
    <img
      src={mediaSrc(media, 960)}
      srcSet={webp ? `${mediaSrc(media, 960)} 960w, ${mediaSrc(media, 1920)} 1920w` : undefined}
      sizes={webp ? sizes : undefined}
      width={media.w}
      height={media.h}
      alt={t(media.alt)}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      className={`h-auto w-full ${className}`}
    />
  );
}

/**
 * Cover built from the work's own data: its name, type, course, and first three real numbers,
 * on its colours, with a small timeline of bars as a nod to WBS / critical-path planning.
 */
function TextCover({ work: w, className }: { work: Work; className: string }) {
  const { t, lang } = useLang();
  const figures = w.metrics.slice(0, 3);
  const label = `${t(w.name)}: ${figures.map((m) => `${m.value} ${t(m.label)}`).join(lang === "ar" ? "، " : ", ")}`;
  return (
    <div
      role="img"
      aria-label={label}
      className={`relative flex flex-col justify-between overflow-hidden p-4 text-paper sm:p-5 ${className}`}
      style={{
        aspectRatio: "16 / 10",
        // Same in both themes, like a real image: grid + accent glow on the work's deep colour.
        background: `linear-gradient(rgb(255 255 255 / .06) 1px, transparent 1px) 0 0 / 24px 24px,
          linear-gradient(90deg, rgb(255 255 255 / .06) 1px, transparent 1px) 0 0 / 24px 24px,
          radial-gradient(120% 90% at 85% 0%, color-mix(in srgb, ${w.colors[1]} 30%, transparent), transparent 60%),
          linear-gradient(160deg, ${w.colors[0]}, color-mix(in srgb, ${w.colors[0]} 55%, #0E1116))`,
      }}
    >
      <p className="text-xs opacity-85" aria-hidden="true">
        {t(KINDS[w.kind])}
        {w.course && ` · ${t(COURSES[w.course])}`}
      </p>

      {/* Decorative timeline: staggered bars like a Gantt / critical path */}
      <svg viewBox="0 0 200 44" className="h-8 w-3/5 opacity-40 sm:h-10" aria-hidden="true" preserveAspectRatio="none">
        {[
          [0, 70],
          [40, 60],
          [70, 80],
          [120, 50],
          [150, 50],
        ].map(([x, len], i) => (
          <rect key={i} x={x} y={i * 9} width={len} height="5" rx="2.5" fill={i === 2 ? w.colors[1] : "currentColor"} />
        ))}
      </svg>

      <div className="relative" aria-hidden="true">
        <p className="text-2xl leading-tight font-bold sm:text-3xl">{t(w.name)}</p>
        <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
          {figures.map((m) => (
            <div key={m.label.en} className="flex flex-col-reverse">
              <dt className="text-[11px] opacity-80">{t(m.label)}</dt>
              <dd className="num text-start text-lg font-semibold" style={{ color: w.colors[1] }}>
                {m.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
