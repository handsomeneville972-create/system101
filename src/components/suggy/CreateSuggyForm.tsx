"use client";

import { useState } from "react";
import { useActionState } from "react";
import { createSuggy, type FormState } from "@/lib/actions/suggy";
import { MediaUploader } from "@/components/media/MediaUploader";

const initial: FormState = {};

export function CreateSuggyForm({
  groupId,
  slug,
  userId,
}: {
  groupId: string;
  slug: string;
  userId: string;
}) {
  const [state, action, pending] = useActionState(createSuggy, initial);
  const [mediaPaths, setMediaPaths] = useState<string[]>([]);
  const [uploadKey] = useState(0);
  const [uploading, setUploading] = useState(false);

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="group_id" value={groupId} />
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="media_paths" value={JSON.stringify(mediaPaths)} />
      <input
        name="title"
        required
        placeholder="Signal title"
        className="w-full rounded-md border hairline bg-black px-3 py-2 text-sm"
      />
      <textarea
        name="description"
        rows={2}
        placeholder="Description"
        className="w-full rounded-md border hairline bg-black px-3 py-2 text-sm"
      />
      <input
        name="hashtags"
        placeholder="Hashtags (space separated)"
        className="w-full rounded-md border hairline bg-black px-3 py-2 text-sm"
      />
      {userId ? (
        <div>
          <p className="mb-1.5 text-xs text-zinc-400">
            Images · {mediaPaths.length}/4
          </p>
          <MediaUploader
            key={uploadKey}
            userId={userId}
            variant="slots"
            disabled={pending}
            onChange={(paths) => setMediaPaths(paths)}
            onBusyChange={setUploading}
          />
        </div>
      ) : null}
      {state.error && <p className="text-xs text-red-400">{state.error}</p>}
      {state.ok && <p className="text-xs text-zinc-400">Posted. Members vote for 48h.</p>}
      <button
        type="submit"
        disabled={pending || uploading}
        className="btn-pill bg-white px-6 py-2.5 text-sm font-medium text-black disabled:opacity-50"
      >
        {pending ? "Posting…" : "Post signal"}
      </button>
    </form>
  );
}
