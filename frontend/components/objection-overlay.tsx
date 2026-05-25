"use client"

import { motion, AnimatePresence } from 'framer-motion'
import { AlertTriangle, Check, X, BookOpen } from 'lucide-react'
import type { RulingDetail } from '@/lib/types'

interface ObjectionOverlayProps {
  visible: boolean
  ruling?: 'sustained' | 'overruled'
  rulingDetail?: RulingDetail | null
  onClose: () => void
}

export function ObjectionOverlay({ visible, ruling, rulingDetail, onClose }: ObjectionOverlayProps) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="text-center max-w-md mx-4"
            initial={{ scale: 0.5, rotate: -10 }}
            animate={{ scale: 1, rotate: 0 }}
            exit={{ scale: 0.5, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 400, damping: 25 }}
          >
            {!ruling ? (
              <motion.div
                className="flex flex-col items-center gap-4"
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ duration: 0.5, repeat: 2 }}
              >
                <AlertTriangle size={80} className="text-duo-gold" />
                <h1 className="text-5xl md:text-7xl font-black text-white tracking-wider">
                  OBJECTION!
                </h1>
              </motion.div>
            ) : (
              <motion.div
                className="flex flex-col items-center gap-4"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.3, type: 'spring' }}
              >
                {ruling === 'sustained' ? (
                  <>
                    <div className="w-24 h-24 rounded-full bg-duo-green flex items-center justify-center">
                      <Check size={48} className="text-white" />
                    </div>
                    <h2 className="text-4xl md:text-5xl font-black text-duo-green">
                      SUSTAINED
                    </h2>
                    <p className="text-xl text-white/80">+25 XP</p>
                  </>
                ) : (
                  <>
                    <div className="w-24 h-24 rounded-full bg-duo-red flex items-center justify-center">
                      <X size={48} className="text-white" />
                    </div>
                    <h2 className="text-4xl md:text-5xl font-black text-duo-red">
                      OVERRULED
                    </h2>
                    <p className="text-xl text-white/80">-1 Heart</p>
                  </>
                )}

                {/* Rule citation and teaching feedback */}
                {rulingDetail && (
                  <motion.div
                    className="mt-2 bg-white/10 backdrop-blur-sm rounded-2xl p-4 text-left w-full"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.6 }}
                  >
                    {rulingDetail.ruleCited && (
                      <div className="flex items-center gap-2 mb-2">
                        <BookOpen size={14} className="text-duo-gold flex-shrink-0" />
                        <span className="text-duo-gold font-bold text-sm">
                          {rulingDetail.ruleCited}
                        </span>
                      </div>
                    )}

                    {rulingDetail.explanation && (
                      <p className="text-white/90 text-sm leading-relaxed mb-2">
                        {rulingDetail.explanation}
                      </p>
                    )}

                    {ruling === 'overruled' && rulingDetail.whatWouldWork && (
                      <div className="mt-2 pt-2 border-t border-white/20">
                        <p className="text-duo-gold text-xs font-bold uppercase mb-1">
                          What would have worked:
                        </p>
                        <p className="text-white/80 text-sm leading-relaxed">
                          {rulingDetail.whatWouldWork}
                        </p>
                      </div>
                    )}
                  </motion.div>
                )}
              </motion.div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
