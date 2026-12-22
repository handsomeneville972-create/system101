"use client";

import dynamic from "next/dynamic";

const NetworkWorkspace = dynamic(
  () => import("./NetworkWorkspace"),
  { ssr: false }
);

export default function NetworkClient() {
  return <NetworkWorkspace />;
}
