import type { Metadata } from "next";
import MessagesClient from "@/components/messages/workspace/MessagesClient";
import "./messages.css";

export const metadata: Metadata = {
  title: "Messages",
};

export default function MessagesPage() {
  return <MessagesClient />;
}
