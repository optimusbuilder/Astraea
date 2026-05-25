"use client"

import { motion } from 'framer-motion'
import { Check, Lock, Star } from 'lucide-react'
import type { Case } from '@/lib/types'

interface CaseNodeProps {
  caseData: Case
  isActive: boolean
  onClick: () => void
  index: number
}

export function CaseNode({ caseData, isActive, onClick, index }: CaseNodeProps) {
  const isCompleted = caseData.completed
  const isLocked = caseData.locked

  const getNodeStyle = () => {
    if (isCompleted) return 'bg-duo-green border-duo-green-dark'
    if (isLocked) return 'bg-duo-border border-duo-border cursor-not-allowed'
    if (isActive) return 'bg-duo-blue border-duo-blue ring-4 ring-duo-blue/30'
    return 'bg-white border-duo-border hover:border-duo-blue'
  }

  const getIconColor = () => {
    if (isCompleted) return 'text-white'
    if (isLocked) return 'text-gray-400'
    return 'text-duo-navy'
  }

  return (
    <motion.div
      className="flex flex-col items-center gap-2"
      initial={{ opacity: 0, scale: 0 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: index * 0.1, type: 'spring', stiffness: 400 }}
    >
      <motion.button
        onClick={isLocked ? undefined : onClick}
        className={`w-16 h-16 rounded-full border-4 flex items-center justify-center transition-all ${getNodeStyle()}`}
        whileHover={!isLocked ? { scale: 1.1 } : undefined}
        whileTap={!isLocked ? { scale: 0.95 } : undefined}
        animate={isActive ? { 
          boxShadow: ['0 0 0 0 rgba(28, 176, 246, 0.4)', '0 0 0 12px rgba(28, 176, 246, 0)', '0 0 0 0 rgba(28, 176, 246, 0.4)']
        } : undefined}
        transition={isActive ? { duration: 2, repeat: Infinity } : undefined}
      >
        {isCompleted && <Check size={28} className="text-white" strokeWidth={3} />}
        {isLocked && <Lock size={24} className="text-gray-400" />}
        {!isCompleted && !isLocked && (
          <span className={`text-xl font-black ${getIconColor()}`}>
            {index + 1}
          </span>
        )}
      </motion.button>
      
      <div className="flex gap-0.5">
        {Array.from({ length: caseData.difficulty }).map((_, i) => (
          <Star 
            key={i} 
            size={12} 
            className={isCompleted ? 'text-duo-gold fill-duo-gold' : 'text-duo-border fill-duo-border'} 
          />
        ))}
      </div>
      
      <p className={`text-xs font-semibold text-center max-w-20 leading-tight ${isLocked ? 'text-gray-400' : 'text-duo-navy'}`}>
        {caseData.title.split(' v. ')[1] || caseData.title}
      </p>
    </motion.div>
  )
}
