"use client"

import { motion } from 'framer-motion'
import { Zap } from 'lucide-react'

interface XPCounterProps {
  xp: number
  showIcon?: boolean
  size?: 'sm' | 'md' | 'lg'
}

export function XPCounter({ xp, showIcon = true, size = 'md' }: XPCounterProps) {
  const sizeStyles = {
    sm: 'text-sm gap-1',
    md: 'text-base gap-1.5',
    lg: 'text-xl gap-2',
  }

  const iconSizes = {
    sm: 14,
    md: 18,
    lg: 24,
  }

  return (
    <motion.div 
      className={`flex items-center font-bold text-duo-gold ${sizeStyles[size]}`}
      initial={{ scale: 1 }}
      whileHover={{ scale: 1.05 }}
    >
      {showIcon && <Zap size={iconSizes[size]} fill="currentColor" />}
      <span>{xp.toLocaleString()}</span>
    </motion.div>
  )
}
