import { Bell, Check, Lightbulb, Star, UserPlus, Users } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import type { InboxItem } from "@/lib/inbox";

type BadgeKind = "join" | "signal" | "review" | "invite" | "member" | "check" | "other";

function badgeKind(kind: string): BadgeKind {
  if (kind === "join_request") return "join";
  if (kind === "review") return "review";
  if (kind.startsWith("suggy_")) return "signal";
  if (kind === "group_invite_accepted") return "invite";
  if (kind === "member_joined" || kind === "member_added") return "member";
  return "other";
}

function BadgeIcon({ kind }: { kind: BadgeKind }) {
  const cls = "ib-badge-icon";
  switch (kind) {
    case "join":
      return <UserPlus className={cls} strokeWidth={2.4} aria-hidden />;
    case "signal":
      return <Lightbulb className={cls} strokeWidth={2.4} aria-hidden />;
    case "review":
      return <Star className={cls} strokeWidth={2} fill="currentColor" aria-hidden />;
    case "invite":
    case "check":
      return <Check className={cls} strokeWidth={3} aria-hidden />;
    case "member":
      return <Users className={cls} strokeWidth={2.4} aria-hidden />;
    default:
      return <Bell className={cls} strokeWidth={2.4} aria-hidden />;
  }
}

/** Actor avatar (or rounded system glyph) with a small round type badge on its corner. */
export function InboxAvatar({
  item,
  approved = false,
}: {
  item: InboxItem;
  approved?: boolean;
}) {
  const badge: BadgeKind = approved ? "check" : badgeKind(item.kind);
  const glyph =
    item.kind.startsWith("suggy_") ? (
      <Lightbulb className="h-5 w-5" strokeWidth={1.8} aria-hidden />
    ) : (
      <Bell className="h-5 w-5" strokeWidth={1.8} aria-hidden />
    );

  return (
    <span className="ib-avatar" aria-hidden="true">
      {item.actor ? (
        <Avatar
          name={item.actor.name}
          src={item.actor.avatarUrl}
          alt=""
          size={44}
        />
      ) : (
        <span className="ib-avatar-glyph rounded-[12px]">{glyph}</span>
      )}
      <span className="ib-badge">
        <BadgeIcon kind={badge} />
      </span>
    </span>
  );
}
