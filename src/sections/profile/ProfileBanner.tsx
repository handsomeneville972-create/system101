import type { ReactNode } from "react";
import { BannerSpiderWeb } from "@/components/profile/BannerSpiderWeb";

/**
 * Profile banner: uploaded image (served through the Cloudflare media CDN)
 * with the spider-web branding overlay always on top; charcoal fallback when
 * no image is set.
 */
export function ProfileBanner({
  imageUrl,
  children,
}: {
  imageUrl?: string | null;
  children?: ReactNode;
}) {
  return (
    <div
      className="relative h-[190px] overflow-hidden rounded-[24px] sm:h-[220px]"
      style={{
        background: "linear-gradient(135deg,#26262e,#101013 55%,#1b1b20)",
      }}
    >
      {imageUrl ? (
        <>
          {/* Uploaded banners resolve to the media CDN; signed legacy URLs can
              expire, so a plain <img> is the right fit here. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt="Profile banner"
            className="absolute inset-0 h-full w-full object-cover"
          />
        </>
      ) : (
        <>
          <div className="oct absolute left-[8%] top-[18%] h-24 w-24 bg-white/[0.05]" />
          <div className="oct absolute left-[22%] top-[46%] h-14 w-14 bg-white/[0.07]" />
          <div className="oct absolute right-[26%] top-[12%] h-16 w-16 bg-black/30" />
        </>
      )}
      <BannerSpiderWeb opacity={imageUrl ? 0.4 : 0.5} />
      {imageUrl ? (
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
      ) : (
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#050505] to-transparent" />
      )}
      {children}
    </div>
  );
}

export default ProfileBanner;
