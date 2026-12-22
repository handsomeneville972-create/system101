"use client";

import { useActionState, useState } from "react";
import { LogOut, X } from "lucide-react";
import type { FormState } from "@/lib/actions/groups";
import type { GroupChatGroup, GroupChatMember } from "@/lib/data/group-chat";
import { BottomSheet } from "./BottomSheet";
import { GroupAvatar, Honeycomb, OctAvatar, OnlineWeb } from "./group-ui";

function roleLabel(role: string): string {
  return role.replace(/[_-]+/g, " ").trim() || "member";
}

export function GroupInfoSheet({
  group,
  members,
  meId,
  onlineIds,
  onClose,
  leaveAction,
}: {
  group: GroupChatGroup;
  members: GroupChatMember[];
  meId: string;
  onlineIds: Set<string>;
  onClose: () => void;
  leaveAction: (prev: FormState, formData: FormData) => Promise<FormState>;
}) {
  const [state, formAction, leaving] = useActionState(leaveAction, {});
  const [confirming, setConfirming] = useState(false);

  const onlineCount = members.filter(
    (member) => member.id !== meId && onlineIds.has(member.id)
  ).length;
  const admins = members.filter((member) => {
    const role = member.role.toLowerCase();
    return role === "leader" || role === "admin" || role === "owner";
  });
  const rules = (group.rules ?? "")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.replace(/^\s*(?:\d+[.)]|[-*])\s*/, "").trim())
    .filter(Boolean);

  return (
    <BottomSheet kind="group" titleId="gc-group-info-title" onClose={onClose}>
      <div className="flex flex-col gap-5">
        <div className="relative -mx-5 -mt-3 overflow-hidden px-5 pb-1 pt-4">
          <Honeycomb
            from="right"
            className="pointer-events-none absolute right-0 top-0 h-full w-64 opacity-30"
          />
          <div className="relative flex items-center gap-3.5">
            <GroupAvatar size={62} />
            <div className="min-w-0">
              <h2
                id="gc-group-info-title"
                className="truncate text-[20px] font-bold text-white"
              >
                {group.name}
              </h2>
              <p className="mt-0.5 flex items-center gap-1.5 text-[13px] text-[#a3a3a3]">
                <span className="shrink-0">
                  {members.length} {members.length === 1 ? "member" : "members"} ·
                </span>
                {onlineCount > 0 ? (
                  <>
                    <OnlineWeb size={13} />
                    <span className="shrink-0">{onlineCount} online</span>
                  </>
                ) : (
                  <span className="shrink-0">0 online</span>
                )}
              </p>
            </div>
            <button
              type="button"
              aria-label="Close group info"
              onClick={onClose}
              className="ml-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[rgba(235,235,235,0.38)] text-white active:scale-95"
            >
              <X size={17} />
            </button>
          </div>
        </div>

        <p className="text-[14.5px] leading-relaxed text-[#a3a3a3]">
          {group.interest?.trim()
            ? `A group focused on ${group.interest.trim()}.`
            : "A space for members to chat, vote on signals and share books."}
        </p>

        <section>
          <h3 className="mb-2.5 text-[13px] font-bold uppercase tracking-[0.14em] text-[#a3a3a3]">
            Rules
          </h3>
          {rules.length > 0 ? (
            <ul className="flex flex-col gap-2 text-[14.5px] text-[#f5f5f4]">
              {rules.map((rule, index) => (
                <li
                  key={`${index}-${rule}`}
                  className="flex gap-3 rounded-[12px] bg-[#171717] px-3.5 py-3"
                >
                  <span className="shrink-0 font-bold text-[#a3a3a3]">
                    {index + 1}
                  </span>
                  <span className="min-w-0 [overflow-wrap:anywhere]">{rule}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-[12px] bg-[#171717] px-3.5 py-3 text-[13.5px] text-[#a3a3a3]">
              This group has not listed rules yet.
            </p>
          )}
        </section>

        <section>
          <h3 className="mb-2.5 text-[13px] font-bold uppercase tracking-[0.14em] text-[#a3a3a3]">
            Admins
          </h3>
          {admins.length > 0 ? (
            <div className="flex flex-col gap-2">
              {admins.map((member) => (
                <div
                  key={member.id}
                  className="flex items-center gap-3 rounded-[14px] bg-[#171717] px-3.5 py-3"
                >
                  <OctAvatar
                    name={member.name}
                    size={44}
                    online={member.id !== meId && onlineIds.has(member.id)}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-bold text-white">
                      {member.name}
                    </p>
                    <p className="truncate text-[12.5px] text-[#a3a3a3]">
                      {member.handle}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full border border-[rgba(235,235,235,0.38)] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#a3a3a3]">
                    {roleLabel(member.role)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="rounded-[12px] bg-[#171717] px-3.5 py-3 text-[13.5px] text-[#a3a3a3]">
              No admins are listed.
            </p>
          )}
        </section>

        <section>
          <h3 className="mb-2.5 text-[13px] font-bold uppercase tracking-[0.14em] text-[#a3a3a3]">
            Membership
          </h3>
          {state.error ? (
            <p
              role="alert"
              className="mb-2.5 rounded-[12px] border border-[rgba(248,113,113,0.4)] bg-[rgba(127,29,29,0.25)] px-3.5 py-2.5 text-[13px] text-[#fecaca]"
            >
              {state.error}
            </p>
          ) : null}
          {confirming ? (
            <div className="rounded-[14px] border border-[rgba(235,235,235,0.38)] bg-[#171717] p-4">
              <p className="text-[14px] leading-relaxed text-white">
                Leave {group.name}? You will lose access to this chat, its
                signals and the group shelf.
              </p>
              <div className="mt-3 flex gap-2.5">
                <button
                  type="button"
                  disabled={leaving}
                  onClick={() => setConfirming(false)}
                  className="flex-1 rounded-full border border-[rgba(235,235,235,0.38)] py-2.5 text-[13.5px] font-bold text-white active:scale-[0.98] disabled:opacity-50"
                >
                  Stay
                </button>
                <form action={formAction} className="flex-1">
                  <input type="hidden" name="group_id" value={group.id} />
                  <button
                    type="submit"
                    disabled={leaving}
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-white py-2.5 text-[13.5px] font-bold text-black active:scale-[0.98] disabled:opacity-50"
                  >
                    {leaving ? (
                      <span
                        className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-black border-t-transparent"
                        aria-hidden
                      />
                    ) : null}
                    {leaving ? "Leaving…" : "Leave group"}
                  </button>
                </form>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="flex w-full items-center justify-center gap-2 rounded-full border border-[rgba(235,235,235,0.38)] px-5 py-3.5 text-[14.5px] font-bold text-white active:scale-[0.98]"
            >
              <LogOut size={17} aria-hidden /> Leave group
            </button>
          )}
        </section>
      </div>
    </BottomSheet>
  );
}
