import type { Metadata } from "next";
import { NotFoundView } from "@/components/shell/NotFoundView";

/** 404s must never advertise themselves as indexable. */
export const metadata: Metadata = {
  title: "Not found",
  robots: {
    index: false,
    follow: false,
    googleBot: { index: false, follow: false },
  },
};

export default function NotFound() {
  return <NotFoundView />;
}
