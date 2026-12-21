'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { BrandCard } from '@/components/brand-card';
import { SponsoredBadge } from '@/components/sponsored-badge';

function SearchPageContent() {
  const searchParams = useSearchParams();
  const query = searchParams.get('q') || '';

  return (
    <main className="min-h-screen py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <nav className="mb-8">
          <a href="/" className="text-sm text-muted-foreground hover:underline">
            ← Back to Home
          </a>
        </nav>

        <div className="card p-6">
          <h1 className="text-2xl font-bold mb-4">Search Results</h1>
          <div className="mb-6">
            <label className="block text-sm font-medium mb-2">Search Query</label>
            <input
              type="text"
              defaultValue={query}
              className="input-field w-full"
              placeholder="Search brands, categories, tags..."
            />
          </div>

          {query ? (
            <>
              <div className="mb-6">
                <p className="text-sm text-muted-foreground">
                  Showing results for "{query}"
                </p>
              </div>

              {/* Sponsored Results */}
              <div className="mb-8">
                <div className="flex items-center gap-2 mb-3">
                  <SponsoredBadge />
                  <span className="text-xs font-mono text-muted-foreground">Sponsored Result</span>
                </div>
                <BrandCard
                  brand={{
                    brand_name: 'Featured Brand',
                    brand_slug: 'featured-brand',
                    short_description: 'This is a sponsored placement.',
                    is_verified: true,
                  }}
                  sponsored
                />
              </div>

              {/* Organic Results */}
              <h3 className="font-semibold mb-4">Organic Results</h3>
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <BrandCard
                    key={i}
                    brand={{
                      brand_name: `Organic Brand ${i}`,
                      brand_slug: `organic-brand-${i}`,
                      short_description: `Organic search result ${i}.`,
                      is_verified: i % 2 === 0,
                    }}
                  />
                ))}
              </div>
            </>
          ) : (
            <p className="text-muted-foreground">Enter a search query to find brands.</p>
          )}
        </div>
      </div>
    </main>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<main className="min-h-screen py-8 px-4" />}>
      <SearchPageContent />
    </Suspense>
  );
}