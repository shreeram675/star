import { SponsoredBadge } from '@/components/sponsored-badge';

interface BrandPageProps {
  params: { slug: string };
}

export default function BrandPage({ params }: BrandPageProps) {
  return (
    <main className="min-h-screen py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <nav className="mb-8">
          <a href="/" className="text-sm text-muted-foreground hover:underline">
            ← Back to Home
          </a>
        </nav>

        <div className="card p-6">
          <div className="flex flex-col md:flex-row gap-6">
            <div className="w-24 h-24 rounded-lg bg-border flex-shrink-0 flex items-center justify-center">
              <span className="text-muted-foreground text-xl">Logo</span>
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-2xl font-bold">Brand Name</h1>
                <span className="px-2 py-0.5 rounded-full bg-green-100 text-green-700 text-xs font-semibold border border-green-200">
                  Verified
                </span>
              </div>
              <p className="text-muted-foreground">
                Brand short description goes here. This describes what the brand does and its value proposition.
              </p>
              <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
                <span>Bangalore, Karnataka</span>
                <span>·</span>
                <span>Category: AI</span>
              </div>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h3 className="font-semibold">Description</h3>
              <p className="text-muted-foreground">
                Long description about the brand, its history, mission, and what makes it unique in the Indian market.
              </p>
            </div>
            <div className="space-y-4">
              <h3 className="font-semibold">Links</h3>
              <a href="#" className="text-primary hover:underline">Website</a>
              <a href="#" className="text-primary hover:underline">Social Media</a>
            </div>
          </div>

          <div className="mt-8">
            <h3 className="font-semibold mb-4">Reviews</h3>
            <div className="space-y-4">
              <div className="border-b pb-4">
                <div className="flex justify-between items-start mb-2">
                  <span className="font-medium">Customer Name</span>
                  <span className="text-sm text-yellow-500">★★★★☆</span>
                </div>
                <p className="text-sm text-muted-foreground">Great service and quality products!</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}