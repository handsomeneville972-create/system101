import { FileText } from "lucide-react";
import type { ChatMsg } from "@/lib/messages-reference";
import { CallHistoryCard } from "@/components/calls/CallHistoryCard";
import { OctAvatar } from "@/components/messages/messages-ui";

export function MessageBubble({
  msg,
  viewerId,
  peerId,
}: {
  msg: ChatMsg;
  viewerId?: string;
  peerId?: string | null;
}) {
  if (msg.kind === "call" && viewerId) {
    return (
      <div className="flex justify-center">
        <CallHistoryCard
          meta={msg.meta}
          viewerId={viewerId}
          conversationId={msg.conversationId}
          peerId={peerId ?? msg.peerId ?? null}
          participantCount={1}
        />
      </div>
    );
  }
  const hasMedia =
    (msg.kind === "image" || msg.kind === "gif") && Boolean(msg.attachmentUrl);
  const hasPdf = msg.kind === "pdf";
  const isMediaOnly = (hasMedia || hasPdf) && !msg.text.trim();

  return (
    <div
      className={`flex min-w-0 max-w-full items-start gap-2.5 ${
        msg.own ? "flex-row-reverse" : ""
      }`}
    >
      <OctAvatar src={msg.avatar} name={msg.name} size={36} />
      <div
        className={`min-w-0 max-w-[78%] sm:max-w-[68%] ${
          msg.own ? "text-right" : "text-left"
        }`}
      >
        {msg.replyTo ? (
          <p className="mb-1 truncate rounded-xl border border-[var(--line)] bg-black/40 px-3 py-1.5 text-left text-[12px] text-[var(--muted)]">
            Replying to: {msg.replyTo}
          </p>
        ) : null}
        <div
          className={`relative inline-block max-w-full break-words rounded-[20px] text-left align-top text-[15px] leading-relaxed [overflow-wrap:anywhere] ${
            isMediaOnly ? "p-1.5" : "px-4 py-2.5"
          } ${
            msg.own
              ? "bubble-own rounded-br-md border border-zinc-300/70 text-white"
              : "bubble-other rounded-bl-md border border-[var(--line)] text-zinc-100"
          } ${msg.failed ? "opacity-60" : ""}`}
        >
          {hasMedia ? (
            // Signed Supabase URLs and local blob previews are short-lived.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={msg.attachmentUrl ?? undefined}
              alt={msg.kind === "gif" ? "GIF" : "Shared image"}
              loading="lazy"
              draggable={false}
              className="block max-h-[320px] max-w-full rounded-[14px] object-cover"
            />
          ) : null}
          {hasPdf ? (
            msg.attachmentUrl ? (
              <a
                href={msg.attachmentUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 rounded-[12px] px-1 py-1 text-[14px] font-medium text-zinc-100 underline-offset-4 hover:underline"
              >
                <FileText size={16} className="shrink-0" aria-hidden="true" />
                <span className="min-w-0 truncate">{msg.filename ?? "PDF"}</span>
              </a>
            ) : (
              <span className="flex items-center gap-2 px-1 py-1 text-[14px] font-medium text-zinc-100">
                <FileText size={16} className="shrink-0" aria-hidden="true" />
                <span className="min-w-0 truncate">{msg.filename ?? "PDF"}</span>
              </span>
            )
          ) : null}
          {msg.text.trim() ? (
            <p
              className={`${
                hasMedia || hasPdf ? "mt-2 px-1" : ""
              } whitespace-pre-wrap`}
            >
              {msg.text}
            </p>
          ) : null}
          {msg.reaction ? (
            <span className="absolute -bottom-3 right-2 rounded-full border border-[var(--line-strong)] bg-[#1c1c20] px-1.5 py-0.5 text-[12px] leading-none">
              {msg.reaction}
            </span>
          ) : null}
        </div>
        <p className="mt-1 px-1 text-[11px] text-[var(--muted)]">
          {msg.failed ? "Not sent · " : ""}
          {msg.time}
        </p>
      </div>
    </div>
  );
}
