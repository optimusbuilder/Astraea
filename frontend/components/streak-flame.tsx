"use client"

import { motion } from 'framer-motion'
import { Flame } from 'lucide-react'

interface StreakFlameProps {
  streak: number
}

export function StreakFlame({ streak }: StreakFlameProps) {
  return (
    <motion.div 
      className="flex items-center gap-1 font-bold text-orange-500"
      whileHover={{ scale: 1.05 }}
    >
      <motion.div
        animate={{ 
          y: [0, -2, 0],
          scale: [1, 1.1, 1],
        }}
        transition={{ 
          duration: 1.5, 
          repeat: Infinity,
          ease: 'easeInOut'
        }}
      >
        <Flame size={22} className="fill-orange-500" />
      </motion.div>
      <span>{streak}</span>
    </motion.div>
  )
}
