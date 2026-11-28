export default function Loading() {
  return (
    <main
      aria-busy="true"
      aria-label="Loading stories"
      className="mx-auto flex w-full max-w-6xl grow flex-col gap-10 px-4 py-8 sm:px-6 sm:py-10"
    >
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.7fr_1fr]">
        <div className="aspect-[4/5] animate-pulse rounded-sm bg-muted sm:aspect-[16/10]" />
        <div className="flex flex-col gap-5">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="flex flex-col gap-2">
              <div className="h-4 w-11/12 animate-pulse rounded-sm bg-muted" />
              <div className="h-4 w-2/3 animate-pulse rounded-sm bg-muted" />
              <div className="h-3 w-1/3 animate-pulse rounded-sm bg-muted/70" />
            </div>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="flex flex-col gap-3">
            <div className="aspect-video animate-pulse rounded-sm bg-muted" />
            <div className="h-4 w-5/6 animate-pulse rounded-sm bg-muted" />
            <div className="h-3 w-1/2 animate-pulse rounded-sm bg-muted/70" />
          </div>
        ))}
      </div>
    </main>
  );
}
