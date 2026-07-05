export function TaskListSkeleton() {
  return (
    <div className="space-y-1 px-3 py-2">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-md px-3 py-2.5">
          <div className="h-[18px] w-[18px] shrink-0 animate-pulse rounded-[5px] bg-[var(--color-elevated)]" />
          <div className="flex-1 space-y-1.5">
            <div
              className="h-3.5 animate-pulse rounded bg-[var(--color-elevated)]"
              style={{ width: `${55 - i * 5}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
