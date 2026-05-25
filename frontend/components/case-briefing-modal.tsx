"use client"

import { motion, AnimatePresence } from 'framer-motion'
import { X, User, Star } from 'lucide-react'
import { DuoButton } from './duo-button'
import { Badge } from '@/components/ui/badge'
import type { Case, Difficulty } from '@/lib/types'

interface CaseBriefingModalProps {
  caseData: Case | null
  difficulty: Difficulty
  onDifficultyChange: (d: Difficulty) => void
  onStart: () => void
  onClose: () => void
}

const difficulties: Difficulty[] = ['Student', 'Associate', 'Partner']

export function CaseBriefingModal({ 
  caseData, 
  difficulty, 
  onDifficultyChange, 
  onStart, 
  onClose 
}: CaseBriefingModalProps) {
  if (!caseData) return null

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 bg-black/50 z-[60] flex items-end sm:items-center justify-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      >
        <motion.div
          className="bg-white rounded-t-3xl sm:rounded-3xl w-full max-w-lg max-h-[90vh] overflow-auto"
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', stiffness: 400, damping: 30 }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="sticky top-0 bg-white p-4 border-b border-duo-border flex items-center justify-between">
            <h2 className="text-xl font-bold text-duo-navy">{caseData.title}</h2>
            <button
              onClick={onClose}
              className="p-2 hover:bg-duo-gray rounded-full transition-colors"
            >
              <X size={20} className="text-muted-foreground" />
            </button>
          </div>
          
          <div className="p-6 space-y-6">
            {/* Charges */}
            <div>
              <p className="text-sm font-semibold text-muted-foreground mb-2">Charges</p>
              <div className="flex flex-wrap gap-2">
                {caseData.charges.map((charge) => (
                  <Badge 
                    key={charge} 
                    className="bg-duo-red/10 text-duo-red border-0 font-semibold px-3 py-1"
                  >
                    {charge}
                  </Badge>
                ))}
              </div>
            </div>
            
            {/* Summary */}
            <div>
              <p className="text-sm font-semibold text-muted-foreground mb-2">Case Summary</p>
              <p className="text-duo-navy leading-relaxed">{caseData.summary}</p>
            </div>
            
            {/* Witness Card */}
            <div className="bg-duo-gray rounded-2xl p-4">
              <p className="text-sm font-semibold text-muted-foreground mb-3">Witness</p>
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-duo-border flex items-center justify-center">
                  <User size={28} className="text-gray-500" />
                </div>
                <div>
                  <p className="font-bold text-duo-navy">{caseData.witness.name}</p>
                  <p className="text-sm text-muted-foreground">{caseData.witness.role}</p>
                </div>
              </div>
            </div>
            
            {/* Difficulty Selector */}
            <div>
              <p className="text-sm font-semibold text-muted-foreground mb-3">Difficulty</p>
              <div className="flex gap-2">
                {difficulties.map((d) => (
                  <button
                    key={d}
                    onClick={() => onDifficultyChange(d)}
                    className={`flex-1 py-3 px-4 rounded-xl font-bold text-sm transition-all ${
                      difficulty === d
                        ? 'bg-duo-blue text-white'
                        : 'bg-duo-gray text-duo-navy hover:bg-duo-border'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
              <div className="flex justify-center gap-1 mt-3">
                {Array.from({ length: difficulties.indexOf(difficulty) + 1 }).map((_, i) => (
                  <Star key={i} size={16} className="text-duo-gold fill-duo-gold" />
                ))}
              </div>
            </div>
          </div>
          
          <div className="p-6 pt-0">
            <DuoButton onClick={onStart} className="w-full" size="lg">
              Start Trial
            </DuoButton>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
