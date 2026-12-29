"use client";

export function SignalTags({
  hashtags,
  onTag,
}: {
  hashtags: string[];
  onTag: (tag: string) => void;
}) {
  if (hashtags.length === 0) return null;

  return (
    <div className="sgl-tags" data-signal-no-open>
      {hashtags.map((tag) => (
        <button
          key={tag}
          type="button"
          className="sgl-tag"
          onClick={(event) => {
            event.stopPropagation();
            onTag(tag);
          }}
        >
          #{tag}
        </button>
      ))}
    </div>
  );
}
