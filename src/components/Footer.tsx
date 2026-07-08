export function Footer() {
  return (
    <footer className="border-t bg-card">
      <div className="mx-auto max-w-7xl px-4 py-8 text-sm text-muted-foreground sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="font-semibold text-foreground">EduLink Eswatini</div>
            <div className="text-xs">Ministry of Education and Training</div>
          </div>
          <div className="text-xs">© {new Date().getFullYear()} Government of the Kingdom of Eswatini</div>
        </div>
      </div>
    </footer>
  );
}
