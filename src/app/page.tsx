export default function HomePage() {
  return (
    <main className="min-h-screen flex items-center justify-center p-8">
      <div className="max-w-xl w-full rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm space-y-4">
        <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
          Backend Ready · Person A Scaffold
        </div>
        <h1 className="text-2xl font-bold tracking-tight">
          AI Internship Navigator
        </h1>
        <p className="text-sm text-zinc-600">
          API routes are live and ready for the frontend UI (Person B):
        </p>
        <ul className="space-y-2 text-sm font-mono bg-zinc-50 p-4 rounded-xl border border-zinc-200">
          <li>GET  /api/health</li>
          <li>POST /api/navigate</li>
          <li>POST /api/tailor</li>
        </ul>
        <p className="text-xs text-zinc-500">
          Shared TypeScript contracts live in <code>src/lib/types.ts</code>.
        </p>
      </div>
    </main>
  );
}
