export default function ATHLeaderboardPage() {
  return (
    <main className="min-h-screen py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <nav className="mb-8">
          <a href="/" className="text-sm text-muted-foreground hover:underline">
            ← Back to Home
          </a>
        </nav>

        <div className="card p-6">
          <h1 className="text-2xl font-bold mb-6">All-Time High (ATH) History</h1>
          <p className="text-muted-foreground mb-6">
            The ATH slot is held by the advertiser with the highest winning weekly bid ever recorded.
            Once set, it remains until a higher clearing price wins a weekly auction.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b">
                  <th className="pb-3 font-medium text-muted-foreground">Date</th>
                  <th className="pb-3 font-medium text-muted-foreground">Brand</th>
                  <th className="pb-3 font-medium text-muted-foreground">Amount</th>
                  <th className="pb-3 font-medium text-muted-foreground">Week</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b">
                  <td className="py-3">No ATH holder yet</td>
                  <td className="py-3">—</td>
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