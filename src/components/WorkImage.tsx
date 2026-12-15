import { mediaSrc, type Media } from "../data/projects";

/** A work image as responsive WebP (960 / 1920), lazy by default; the original file when there's no WebP yet. */
export function WorkImage({
  media,
  alt,
  sizes = "(min-width: 1024px) 50vw, 100vw",
  eager = false,
  className = "",
}: {
  media: Media;
  alt: string;
  sizes?: string;
  eager?: boolean;
  className?: string;
}) {
  const webp = media.webp !== false;
  return (
    <img
      src={mediaSrc(media, 960)}
      srcSet={webp ? `${mediaSrc(media, 960)} 960w, ${mediaSrc(media, 1920)} 1920w` : undefined}
      sizes={webp ? sizes : undefined}
      width={media.w}
      height={media.h}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      className={className}
    />
  );
}
