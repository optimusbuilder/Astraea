"use client"

import { motion } from 'framer-motion'

interface WitnessComposureMeterProps {
  composure: number
}

export function WitnessComposureMeter({ composure }: WitnessComposureMeterProps) {
  const getColor = () => {
    if (composure > 66) return 'bg-duo-green'
    if (composure > 33) return 'bg-duo-gold'
    return 'bg-duo-red'
  }

  const getLabel = () => {
    if (composure > 66) return 'Composed'
    if (composure > 33) return 'Nervous'
    return 'Breaking'
  }

  return (
    <div className="w-full">
      <div className="flex items-center justify-between text-xs mb-1">
        <span className="font-semibold text-muted-foreground">Witness Composure</span>
        <span className={`font-bold ${composure > 66 ? 'text-duo-green' : composure > 33 ? 'text-duo-gold' : 'text-duo-red'}`}>
          {getLabel()}
        </span>
      </div>
      <div className="h-2.5 bg-duo-border rounded-full overflow-hidden">
        <motion.div
          className={`h-full rounded-full ${getColor()}`}
          initial={{ width: '100%' }}
          animate={{ width: `${composure}%` }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        />
      </div>
    </div>
  )
}
