import type { ReactNode } from "react";
import { WebGraphic } from "./profileShared";

/**
 * Profile banner: real uploaded image when present, otherwise the charcoal
 * web/octagon fallback from the reference.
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
          {/* Signed Supabase URLs are short-lived, so next/image is not a fit. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt="Profile banner"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
        </>
      ) : (
        <>
          <div className="absolute -right-8 -top-10 opacity-70">
            <WebGraphic size={260} />
          </div>
          <div className="oct absolute left-[8%] top-[18%] h-24 w-24 bg-white/[0.05]" />
          <div className="oct absolute left-[22%] top-[46%] h-14 w-14 bg-white/[0.07]" />
          <div className="oct absolute right-[26%] top-[12%] h-16 w-16 bg-black/30" />
          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#050505] to-transparent" />
        </>
      )}
      {children}
    </div>
  );
}

export default ProfileBanner;
