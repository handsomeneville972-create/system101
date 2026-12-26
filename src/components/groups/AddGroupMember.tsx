"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { addGroupMember, type FormState } from "@/lib/actions/groups";

const initial: FormState = {};

function AddButton() {
  const { pending } = useFormStatus();
  return (
    <button
      disabled={pending}
      className="btn-pill shrink-0 bg-white px-4 py-2 text-sm font-medium text-black disabled:opacity-50"
    >
      {pending ? "Adding…" : "Add member"}
    </button>
  );
}

export function AddGroupMember({
  groupId,
  slug,
}: {
  groupId: string;
  slug: string;
}) {
  const [state, action] = useActionState(addGroupMember, initial);
  return (
    <div className="card p-6">
      <h2 className="text-sm font-medium">Add member</h2>
      <p className="mt-1 text-xs text-zinc-500">
        Add someone from the same interest by username. They join as a member.
      </p>
      <form action={action} className="mt-3 flex gap-2">
        <input type="hidden" name="group_id" value={groupId} />
        <input type="hidden" name="slug" value={slug} />
        <div className="relative min-w-0 flex-1">
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-zinc-500">
            @
          </span>
          <input
            name="username"
            placeholder="username"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={20}
            required
            className="w-full rounded-md border hairline bg-black py-2 pl-7 pr-3 text-sm lowercase"
          />
        </div>
        <AddButton />
      </form>
      {state.error && <p className="mt-2 text-xs text-red-400">{state.error}</p>}
      {state.ok && <p className="mt-2 text-xs text-emerald-400">Member added.</p>}
    </div>
  );
}
