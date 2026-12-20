export default function TaskHeader() {
  return (
    <header className="flex items-center justify-between gap-3 px-4 pb-3 pt-4 sm:px-6 md:col-start-2 md:row-start-1 lg:px-8 lg:pb-4 lg:pt-6">
      <div className="min-w-0">
        <p className="hidden text-xs font-medium text-muted sm:block">Welcome</p>
        <h1 className="truncate text-xl font-bold tracking-[-0.035em] text-ink sm:text-2xl">
          Gotta-do list
        </h1>
      </div>
    </header>
  );
}
