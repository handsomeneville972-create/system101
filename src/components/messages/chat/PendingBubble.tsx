import type { PendingSend } from "./chat-ui";

export function PendingBubble({ item }: { item: PendingSend }) {
  return (
    <div className="mt-4 flex justify-end">
      <div className="flex max-w-[85%] flex-col items-end sm:max-w-[75%]">
        <div className="overflow-hidden rounded-2xl rounded-br-md bg-[#F4F4F5] text-[#09090B] opacity-70">
          {item.previewUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.previewUrl}
              alt=""
              className="block h-auto max-h-[400px] w-auto max-w-[320px] object-contain"
            />
          )}
          {item.body && (
            <p className="whitespace-pre-wrap break-words px-3.5 py-2.5 text-[14px] leading-[1.5]">
              {item.body}
            </p>
          )}
        </div>
        <p className="mt-1 px-1 text-[10px] text-[#71717A]">Sending…</p>
      </div>
    </div>
  );
}
