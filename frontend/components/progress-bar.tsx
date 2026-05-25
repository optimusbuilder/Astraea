"use client"

import { motion } from 'framer-motion'

interface ProgressBarProps {
  progress: number
  color?: 'green' | 'blue' | 'gold'
}

const colorStyles = {
  green: 'bg-duo-green',
  blue: 'bg-duo-blue',
  gold: 'bg-duo-gold',
}

export function ProgressBar({ progress, color = 'green' }: ProgressBarProps) {
  const clampedProgress = Math.min(100, Math.max(0, progress))
  
  return (
    <div className="w-full h-3 bg-duo-border rounded-full overflow-hidden">
      <motion.div
        className={`h-full rounded-full ${colorStyles[color]}`}
        initial={{ width: 0 }}
        animate={{ width: `${clampedProgress}%` }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
      />
    </div>
  )
}
