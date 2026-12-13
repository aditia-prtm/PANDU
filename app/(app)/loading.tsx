export default function AppLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-36 w-full rounded-3xl bg-muted/70" />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="h-32 rounded-2xl bg-muted/60" />
        <div className="h-32 rounded-2xl bg-muted/60" />
      </div>
    </div>
  );
}
