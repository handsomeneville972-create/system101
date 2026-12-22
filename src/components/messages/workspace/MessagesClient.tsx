"use client";

import dynamic from "next/dynamic";

// The workspace depends on window.innerWidth for its desktop/mobile layout and
// holds a large seeded prototype state. Render it client-side only so the first
// render already knows the viewport and never hydrates a mismatched shell.
const MessagesWorkspace = dynamic(() => import("./MessagesWorkspace"), {
  ssr: false,
  loading: () => <div className="min-h-[100dvh] bg-black" />,
});

export default function MessagesClient() {
  return <MessagesWorkspace />;
}
