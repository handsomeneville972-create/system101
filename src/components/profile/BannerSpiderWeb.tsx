import { bannerSpiderWebUrl } from "@/lib/media-url";

/**
 * Silver spider-web branding overlay for profile banners. The asset lives in
 * the public `avatars` bucket and is served through the Cloudflare media
 * Worker/cache so it stays available as a stable CDN image.
 */
export function BannerSpiderWeb({
  opacity = 0.4,
  className = "",
}: {
  opacity?: number;
  className?: string;
}) {
  const src = bannerSpiderWebUrl();
  if (!src) return null;
  return (
    // Brand overlay image from the Cloudflare media CDN; plain <img> keeps it
    // independent of the dynamic banner image source.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      aria-hidden="true"
      draggable={false}
      loading="eager"
      decoding="async"
      className={`pointer-events-none absolute inset-0 h-full w-full select-none object-cover ${className}`}
      style={{ opacity }}
    />
  );
}

export default BannerSpiderWeb;
