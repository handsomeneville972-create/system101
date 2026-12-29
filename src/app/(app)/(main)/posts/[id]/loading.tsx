export default function PostLoading() {
  return (
    <div className="sp-conv-page" aria-label="Loading conversation" role="status">
      <div className="sp-conv-header">
        <span className="sp-skeleton h-9 w-9 rounded-full" />
        <div className="flex flex-1 flex-col gap-2">
          <span className="sp-skeleton h-3.5 w-28" />
          <span className="sp-skeleton h-2.5 w-16" />
        </div>
      </div>
      <div className="sp-detail-card">
        <span className="sp-skeleton h-12 w-12 rounded-2xl" />
        <div className="flex flex-1 flex-col gap-3">
          <span className="sp-skeleton h-3 w-36" />
          <span className="sp-skeleton h-4 w-full" />
          <span className="sp-skeleton h-4 w-4/5" />
        </div>
      </div>
      <div className="sp-thread-skeleton">
        <span className="sp-skeleton sp-thread-skeleton-circle" />
        <div className="sp-thread-skeleton-lines">
          <span className="sp-skeleton sp-thread-skeleton-line is-name" />
          <span className="sp-skeleton sp-thread-skeleton-line" />
          <span className="sp-skeleton sp-thread-skeleton-line is-short" />
        </div>
      </div>
    </div>
  );
}
