import type { ReactNode } from "react";
import { WebGraphic } from "./profileShared";

/**
 * Profile banner from the reference: charcoal gradient, web treatment,
 * octagonal shade shapes and a bottom fade into the page background.
 */
export function ProfileBanner({ children }: { children?: ReactNode }) {
  return (
    <div
      className="relative h-[190px] overflow-hidden rounded-[24px] sm:h-[220px]"
      style={{
        background: "linear-gradient(135deg,#26262e,#101013 55%,#1b1b20)",
      }}
    >
      <div className="absolute -right-8 -top-10 opacity-70">
        <WebGraphic size={260} />
      </div>
      <div className="oct absolute left-[8%] top-[18%] h-24 w-24 bg-white/[0.05]" />
      <div className="oct absolute left-[22%] top-[46%] h-14 w-14 bg-white/[0.07]" />
      <div className="oct absolute right-[26%] top-[12%] h-16 w-16 bg-black/30" />
      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#050505] to-transparent" />
      {children}
    </div>
  );
}

export default ProfileBanner;
