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
}: {
  groupId: string;
  slug: string;
  name: string;
  rules: string | null;
  membersCanAdd: boolean;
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
      {state.error && <p className="text-xs text-red-400">{state.error}</p>}
      {state.ok && <p className="text-xs text-zinc-400">Saved.</p>}
      <Save />
    </form>
  );
}
