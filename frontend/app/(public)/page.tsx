'use client';

import { motion } from 'framer-motion';

export default function HomePage() {
  return (
    <main className="min-h-screen bg-zinc-950 text-white overflow-hidden">
      {/* Hero Section */}
      <section className="h-screen flex items-center justify-center relative px-4">
        {/* Animated gradient background elements */}
        <div className="absolute inset-0 z-0 overflow-hidden">
          <motion.div 
            className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-indigo-600/20"
            animate={{ 
              rotate: 360,
              scale: [1, 1.2, 1]
            }}
            transition={{ 
              duration: 20,
              repeat: Infinity,
              ease: "linear"
            }}
          />
          <motion.div 
            className="absolute -bottom-40 -left-40 w-96 h-96 rounded-full bg-purple-600/20"
            animate={{ 
              rotate: -360,
              scale: [1.2, 1, 1.2]
            }}
            transition={{ 
              duration: 25,
              repeat: Infinity,
              ease: "linear"
            }}
          />
        </div>
        
        <motion.div 
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="relative z-10 text-center"
        >
          <h1 className="text-5xl md:text-8xl font-black mb-6 bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-purple-400">
            Brand Visibility
          </h1>
          <p className="text-xl text-zinc-400 mb-8 max-w-xl mx-auto">
            Buy premium visibility in your industry category through weekly sealed-bid auctions.
          </p>
          <motion.button 
            whileHover={{ scale: 1.05, boxShadow: '0px 0px 30px rgba(99, 102, 241, 0.4)' }}
            whileTap={{ scale: 0.95 }}
            className="px-8 py-4 bg-indigo-600 rounded-full font-bold text-lg hover:bg-indigo-500 transition-all"
          >
            Advertise Now
          </motion.button>
        </motion.div>
      </section>

      {/* Categories Section with animated grid */}
      <motion.section 
        initial={{ opacity: 0, y: 50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.3 }}
        className="py-20 px-4 bg-zinc-900"
      >
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-12">Industry Categories</h2>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
            {['AI', 'Fashion', 'Food', 'Entertainment', 'Automobiles'].map((category, i) => (
              <motion.a
                key={category}
                href={`/c/${category.toLowerCase()}`}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, delay: 0.3 + i * 0.1 }}
                whileHover={{ scale: 1.05 }}
                className="bg-zinc-800 rounded-xl p-6 text-center hover:bg-zinc-700 transition-colors"
              >
                <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-indigo-600 flex items-center justify-center">
                  <span className="text-xl font-bold">{category[0]}</span>
                </div>
                <h3 className="font-semibold">{category}</h3>
              </motion.a>
            ))}
          </div>
        </div>
      </motion.section>

      {/* Footer */}
      <footer className="py-8 text-center text-zinc-500">
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
        >
          © 2024 Brand Visibility Platform
        </motion.p>
      </footer>
    </main>
  );
}
