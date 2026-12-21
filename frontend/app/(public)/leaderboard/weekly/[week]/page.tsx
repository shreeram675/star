interface WeeklyLeaderboardProps {
  params: { week: string };
}

export default function WeeklyLeaderboardPage({ params }: WeeklyLeaderboardProps) {
  return (
    <main className="min-h-screen py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <nav className="mb-8">
          <a href="/" className="text-sm text-muted-foreground hover:underline">
            ← Back to Home
          </a>
        </nav>

        <div className="card p-6">
          <h1 className="text-2xl font-bold mb-4">Weekly Winners - {params.week}</h1>
          <p className="text-muted-foreground mb-6">
            Winners of the weekly sealed-bid auctions for this week.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b">
                  <th className="pb-3 font-medium text-muted-foreground">Category</th>
                  <th className="pb-3 font-medium text-muted-foreground">Winner</th>
                  <th className="pb-3 font-medium text-muted-foreground">Clearing Price</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b">
                  <td className="py-3">No winners yet</td>
                  <td className="py-3">—</td>
                  <td className="py-3">—</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </main>
  );
}