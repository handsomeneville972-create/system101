"use client";

import type { ComponentType } from "react";
import dynamic from "next/dynamic";
import type { NetworkPerson } from "@/lib/data/network";

type WorkspaceProps = {
  connections: NetworkPerson[];
  suggestions: NetworkPerson[];
};

const NetworkWorkspace = dynamic(() => import("./NetworkWorkspace"), {
  ssr: false,
}) as unknown as ComponentType<WorkspaceProps>;

export default function NetworkClient({ connections, suggestions }: WorkspaceProps) {
  return <NetworkWorkspace connections={connections} suggestions={suggestions} />;
}
