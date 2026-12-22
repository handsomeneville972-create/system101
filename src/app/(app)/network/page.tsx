import type { Metadata } from "next";
import NetworkClient from "@/components/network/workspace/NetworkClient";
import "./network.css";

export const metadata: Metadata = {
  title: "Network",
};

export default function NetworkPage() {
  return <NetworkClient />;
}
