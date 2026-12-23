import type { Metadata } from "next";
import { redirect } from "next/navigation";
import NetworkClient from "@/components/network/workspace/NetworkClient";
import { networkPeople } from "@/lib/data/network";
import "./network.css";

export const instant = false;

export const metadata: Metadata = {
  title: "Network",
};

export default async function NetworkPage() {
  const { userId, connections, suggestions } = await networkPeople();
  if (!userId) redirect("/auth/sign-in?next=/network");

  return <NetworkClient connections={connections} suggestions={suggestions} />;
}
