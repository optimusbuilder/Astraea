"use client"

import { motion, AnimatePresence } from 'framer-motion'
import { Heart } from 'lucide-react'

interface HeartsDisplayProps {
  hearts: number
  maxHearts: number
}

export function HeartsDisplay({ hearts, maxHearts }: HeartsDisplayProps) {
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: maxHearts }).map((_, i) => (
        <AnimatePresence key={i} mode="wait">
          {i < hearts ? (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0, rotate: -45 }}
              transition={{ type: 'spring', stiffness: 500, damping: 25 }}
            >
              <Heart 
                size={22} 
                className="text-duo-red fill-duo-red" 
              />
            </motion.div>
          ) : (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
            >
              <Heart 
                size={22} 
                className="text-duo-border" 
              />
            </motion.div>
          )}
        </AnimatePresence>
      ))}
    </div>
  )
}
