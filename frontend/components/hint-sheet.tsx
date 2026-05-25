"use client"

import { motion, AnimatePresence } from 'framer-motion'
import { Lightbulb, X } from 'lucide-react'
import { DuoButton } from './duo-button'

interface HintSheetProps {
  visible: boolean
  hint: string
  onClose: () => void
}

export function HintSheet({ visible, hint, onClose }: HintSheetProps) {
  return (
    <AnimatePresence>
      {visible && (
        <>
          <motion.div
            className="fixed inset-0 bg-black/30 z-[80]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            className="fixed bottom-0 left-0 right-0 z-[85] bg-white rounded-t-3xl p-6 pb-8"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-duo-gold/20 flex items-center justify-center">
                  <Lightbulb size={24} className="text-duo-gold" />
                </div>
                <div>
                  <h3 className="font-bold text-duo-navy text-lg">Hint</h3>
                  <p className="text-sm text-muted-foreground">Strategic suggestion</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 hover:bg-duo-gray rounded-full transition-colors"
              >
                <X size={20} className="text-muted-foreground" />
              </button>
            </div>
            
            <p className="text-duo-navy leading-relaxed mb-6">{hint}</p>
            
            <DuoButton onClick={onClose} className="w-full">
              Got it
            </DuoButton>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
