"use client";

import { useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { MobileHome, type MobileHomeProps } from "@/components/mobile/MobileHome";
import { HomePage, type HomePageProps } from "./HomePage";

const MOBILE_QUERY = "(max-width: 767px)";

function subscribeMobile(onChange: () => void) {
  const query = window.matchMedia(MOBILE_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function isMobileSnapshot() {
  return window.matchMedia(MOBILE_QUERY).matches;
}

function mobileServerSnapshot() {
  return false;
}

export function HomeRoute({
  myProfileHref,
  mobile,
  ...props
}: Omit<HomePageProps, "onNavigate"> & {
  myProfileHref: string;
  mobile: Omit<MobileHomeProps, "initialFeed" | "homeAd">;
}) {
  const router = useRouter();
  const isMobile = useSyncExternalStore(
    subscribeMobile,
    isMobileSnapshot,
    mobileServerSnapshot,
  );

  const navigate = (
    section: HomePageProps["onNavigate"] extends (s: infer S) => void ? S : never,
  ) => {
    if (section === "profile") {
      router.push(myProfileHref);
      return;
    }
    router.push("/suggy");
  };

  return (
    <>
      <div className="hidden md:block">
        <HomePage {...props} onNavigate={navigate} />
      </div>
      {isMobile ? (
        <MobileHome
          {...mobile}
          initialFeed={props.initialFeed}
          homeAd={props.homeAd ?? null}
        />
      ) : null}
    </>
  );
}

export default HomeRoute;
