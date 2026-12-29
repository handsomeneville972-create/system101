"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { updateGroup, type FormState } from "@/lib/actions/groups";

const initial: FormState = {};

function Save() {
  const { pending } = useFormStatus();
  return (
    <button
      disabled={pending}
      className="btn-pill bg-white px-5 py-2 text-xs font-medium text-black disabled:opacity-50"
    >
      {pending ? "Saving…" : "Save group"}
    </button>
  );
}

export function GroupSettings({
  groupId,
  slug,
  name,
  rules,
  membersCanAdd,
  isPrivate = false,
  priceCents = 0,
  canUsePrivatePaid = false,
}: {
  groupId: string;
  slug: string;
  name: string;
  rules: string | null;
  membersCanAdd: boolean;
  isPrivate?: boolean;
  priceCents?: number;
  canUsePrivatePaid?: boolean;
}) {
  const [state, action] = useActionState(updateGroup, initial);

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="group_id" value={groupId} />
      <input type="hidden" name="slug" value={slug} />
      <input
        name="name"
        defaultValue={name}
        required
        className="w-full rounded-md border hairline bg-black px-3 py-2 text-sm"
      />
      <textarea
        name="rules"
        defaultValue={rules ?? ""}
        rows={4}
        placeholder="Group rules"
        className="w-full rounded-md border hairline bg-black px-3 py-2 text-sm"
      />
      <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border hairline p-3">
        <input
          type="checkbox"
          name="members_can_add_members"
          defaultChecked={membersCanAdd}
          className="mt-0.5 h-4 w-4 accent-white"
        />
        <span>
          <span className="block text-sm font-medium text-zinc-200">
            Members can add people
          </span>
          <span className="mt-0.5 block text-xs text-zinc-500">
            When on, any member can add people from the same interest. Founder
            and admins can always add people.
          </span>
        </span>
      </label>
      <div className="rounded-lg border hairline p-3">
        <p className="text-sm font-medium text-zinc-200">Private / paid Guild</p>
        <p className="mt-0.5 text-xs text-zinc-500">
          {canUsePrivatePaid
            ? "Make this Guild private or set a membership price in USD cents."
            : "Private and paid Guilds require Plus."}
        </p>
        <label className="mt-2 flex items-center gap-2 text-xs text-zinc-300">
          <input
            type="checkbox"
            name="is_private"
            defaultChecked={Boolean(isPrivate || priceCents > 0)}
            disabled={!canUsePrivatePaid}
            className="h-4 w-4 accent-white"
          />
          Private Guild
        </label>
        <label className="mt-2 flex items-center gap-2 text-xs text-zinc-300">
          Price (cents)
          <input
            type="number"
            name="price_cents"
            min={0}
            max={100000}
            defaultValue={priceCents}
            disabled={!canUsePrivatePaid}
            className="w-28 rounded-md border hairline bg-black px-2 py-1 text-xs disabled:opacity-40"
          />
        </label>
      </div>
      {state.error && <p className="text-xs text-red-400">{state.error}</p>}
      {state.ok && <p className="text-xs text-zinc-400">Saved.</p>}
      <Save />
    </form>
  );
}
