import { mediaSrc, type Media } from "../data/projects";
import { UI } from "../data/ui";
import { useLang } from "../lib/i18n";
import { Icon } from "./icons/Icon";

/** A work image as responsive, lazy WebP, or an elegant placeholder naming the file still needed. */
export function WorkImage({
  media,
  colors,
  sizes = "(min-width: 1024px) 50vw, 100vw",
  eager = false,
  className = "",
}: {
  media: Media;
  colors?: [string, string];
  sizes?: string;
  eager?: boolean;
  className?: string;
}) {
  const { t } = useLang();

  if (!media.ready) {
    return (
      <div
        role="img"
        aria-label={t(media.alt)}
        className={`placeholder flex flex-col items-center justify-center gap-2 text-center ${className}`}
        style={{ aspectRatio: `${media.w} / ${media.h}`, ["--ph-deep" as string]: colors?.[0], ["--ph-accent" as string]: colors?.[1] }}
      >
        <Icon name="render" size={28} className="opacity-70" />
        <span className="text-xs text-muted">{t(UI.imagePending)}</span>
        <code className="mono rounded bg-bg/60 px-2 py-0.5 text-xs" dir="ltr">
          public/work/{media.file}.{media.ext}
        </code>
      </div>
    );
  }

  return (
    <img
      src={mediaSrc(media, 960)}
      srcSet={`${mediaSrc(media, 960)} 960w, ${mediaSrc(media, 1920)} 1920w`}
      sizes={sizes}
      width={media.w}
      height={media.h}
      alt={t(media.alt)}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      className={`h-auto w-full ${className}`}
    />
  );
}
