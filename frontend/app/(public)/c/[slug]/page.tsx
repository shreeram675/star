'use client';

import { motion } from 'framer-motion';
import { SponsoredBadge } from '@/components/sponsored-badge';
import { BrandCard } from '@/components/brand-card';
import { notFound } from 'next/navigation';

interface CategoryPageProps {
  params: { slug: string };
}

const VALID_CATEGORIES = ['ai', 'fashion', 'food', 'entertainment', 'automobiles'];

const CATEGORY_NAMES: Record<string, string> = {
  ai: 'Artificial Intelligence',
  fashion: 'Fashion & Apparel',
  food: 'Food & Beverage',
  entertainment: 'Entertainment',
  automobiles: 'Automobiles'
};

export default function CategoryPage({ params }: CategoryPageProps) {
  if (!VALID_CATEGORIES.includes(params.slug)) {
    notFound();
  }

  const categoryName = CATEGORY_NAMES[params.slug] || params.slug.toUpperCase();

  return (
    <main className="min-h-screen bg-zinc-950 text-white overflow-hidden">
      <div className="max-w-7xl mx-auto">
        {/* Animated Navigation */}
        <motion.nav 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-8"
        >
          <ol className="flex items-center gap-2 text-sm text-zinc-400">
            <li>
              <motion.a 
                href="/" 
                className="hover:underline hover:text-indigo-400"
                whileHover={{ x: -5 }}
              >
                Home
              </motion.a>
            </li>
            <li className="text-xs font-medium text-zinc-500">/</li>
            <motion.a 
              href={`/c/${params.slug}`} 
              className="hover:underline font-medium text-indigo-400"
              whileHover={{ scale: 1.05 }}
            >
              {categoryName}
            </motion.a>
          </ol>
        </motion.nav>

        {/* This Week Slot (Sponsored) - 3D Card Effect */}
        <motion.section 
          initial={{ opacity: 0, y: 30, rotateY: 5 }}
          animate={{ opacity: 1, y: 0, rotateY: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-8 card p-6 border-l-4 border-yellow-400 transform-gpu"
        >
          <div className="flex items-center gap-2 mb-4">
            <SponsoredBadge />
            <span className="text-xs font-mono font-bold text-yellow-800">This Week</span>
          </div>
          <motion.div 
            className="h-48 rounded-xl bg-gradient-to-br from-zinc-800 to-zinc-700 flex items-center justify-center mb-4"
            whileHover={{ scale: 1.02, rotateY: 2 }}
          >
            <span className="text-zinc-300">Featured Placement - This Week</span>
          </motion.div>
          <h3 className="font-semibold mb-2">Auction Open</h3>
          <p className="text-sm text-muted-foreground">
            Sealed bids accepted until Sunday 8:00 PM IST. Winning bid shown after close.
          </p>
        </motion.section>

        {/* Organic Leaderboard - Staggered Animation */}
        <motion.section 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          <h2 className="text-2xl font-bold mb-6">Organic Rankings</h2>
          <p className="text-sm text-zinc-400 mb-6">
            Rankings based on verified reviews and engagement. Paid placements do not affect organic order.
          </p>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-700">
                  <th className="pb-3 font-medium text-zinc-500">#</th>
                  <th className="pb-3 font-medium text-zinc-500">Brand</th>
                  <th className="pb-3 font-medium text-zinc-500">Score</th>
                </tr>
              </thead>
              <tbody>
                {[1, 2, 3, 4, 5].map((i) => (
                  <motion.tr
                    key={i}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.4, delay: 0.3 + i * 0.1 }}
                    className="border-b border-zinc-700 hover:bg-zinc-800/50 transition-colors"
                  >
                    <td className="py-3 pl-2 text-zinc-400">{i}</td>
                    <td className="py-3 font-medium">Brand {i}</td>
                    <td className="py-3">
                      <motion.span 
                        className="font-bold text-indigo-400"
                        whileHover={{ scale: 1.1 }}
                      >
                        98.{i}
                      </motion.span>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.section>
      </div>
    </main>
  );
}
