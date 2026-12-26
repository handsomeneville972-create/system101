"use client";

import { useRouter } from "next/navigation";
import { HomePage, type HomePageProps } from "./HomePage";

export function HomeRoute({
  myProfileHref,
  ...props
}: Omit<HomePageProps, "onNavigate"> & { myProfileHref: string }) {
  const router = useRouter();

  const navigate = (section: HomePageProps["onNavigate"] extends (s: infer S) => void ? S : never) => {
    if (section === "profile") {
      router.push(myProfileHref);
      return;
    }
    router.push("/suggy");
  };

  return <HomePage {...props} onNavigate={navigate} />;
}
