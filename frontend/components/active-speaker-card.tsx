"use client"

import { motion } from 'framer-motion'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { WitnessComposureMeter } from './witness-composure-meter'
import type { Message } from '@/lib/types'

interface ActiveSpeakerCardProps {
  message: Message | null
  witnessName: string
  witnessRole: string
  composure: number
}

const speakerConfig = {
  witness: {
    borderColor: 'border-duo-border',
    bgColor: 'bg-white',
    avatarBg: 'bg-gray-400',
  },
  judge: {
    borderColor: 'border-duo-blue',
    bgColor: 'bg-duo-blue/5',
    avatarBg: 'bg-duo-blue',
  },
  opposing: {
    borderColor: 'border-duo-red',
    bgColor: 'bg-duo-red/5',
    avatarBg: 'bg-duo-red',
  },
  user: {
    borderColor: 'border-duo-green',
    bgColor: 'bg-duo-green/5',
    avatarBg: 'bg-duo-green',
  },
}

export function ActiveSpeakerCard({ message, witnessName, witnessRole, composure }: ActiveSpeakerCardProps) {
  if (!message || message.speaker === 'user') {
    // Show default witness card when no AI has spoken yet or last speaker was user
    return (
      <motion.div
        className="bg-white border-2 border-duo-border rounded-2xl p-4"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="flex items-center gap-4 mb-3">
          <Avatar className="h-12 w-12 border-2 border-duo-border">
            <AvatarFallback className="bg-gray-400 text-white font-bold">
              {witnessName[0]}
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="font-bold text-duo-navy">{witnessName}</p>
            <p className="text-sm text-muted-foreground">{witnessRole}</p>
          </div>
        </div>
        <WitnessComposureMeter composure={composure} />
      </motion.div>
    )
  }

  const config = speakerConfig[message.speaker]
  const speakerLabel = message.speaker === 'witness' ? witnessName : 
                        message.speaker === 'judge' ? 'Judge Morrison' : 'Opposing Counsel'
  const roleLabel = message.speaker === 'witness' ? witnessRole :
                    message.speaker === 'judge' ? 'Presiding' : 'Prosecution'

  return (
    <motion.div
      className={`border-2 rounded-2xl p-4 ${config.borderColor} ${config.bgColor}`}
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      key={message.id}
    >
      <div className="flex items-start gap-4">
        <Avatar className={`h-12 w-12 border-2 ${config.borderColor}`}>
          <AvatarFallback className={`${config.avatarBg} text-white font-bold`}>
            {speakerLabel[0]}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1">
          <div className="flex items-center justify-between mb-1">
            <p className="font-bold text-duo-navy">{speakerLabel}</p>
            <span className="text-xs text-muted-foreground">{roleLabel}</span>
          </div>
          <motion.div
            className="relative"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.1 }}
          >
            <p className="text-duo-navy leading-relaxed">{message.text}</p>
          </motion.div>
        </div>
      </div>
      
      {message.speaker === 'witness' && (
        <div className="mt-4">
          <WitnessComposureMeter composure={composure} />
        </div>
      )}
    </motion.div>
  )
}
