export default function SearchLoading() {
  return (
    <div className="min-h-screen w-full bg-black p-4" aria-label="Loading search" role="status">
      <div className="h-7 w-28 rounded-full bg-white/[0.06]" />
      <div className="mt-4 h-11 w-full rounded-full bg-white/[0.06]" />
      <div className="mt-4 flex flex-col gap-3">
        <div className="h-28 rounded-2xl bg-white/[0.05]" />
        <div className="h-28 rounded-2xl bg-white/[0.05]" />
        <div className="h-28 rounded-2xl bg-white/[0.05]" />
      </div>
    </div>
  );
}
