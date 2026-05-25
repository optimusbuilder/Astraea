"use client"

import { motion } from 'framer-motion'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import type { Message } from '@/lib/types'

interface SpeakerBubbleProps {
  message: Message
}

const speakerConfig = {
  user: {
    label: 'You',
    bgColor: 'bg-duo-green',
    textColor: 'text-white',
    borderColor: 'border-duo-green-dark',
    avatarBg: 'bg-duo-green',
    align: 'self-end',
  },
  witness: {
    label: 'Witness',
    bgColor: 'bg-white',
    textColor: 'text-duo-navy',
    borderColor: 'border-duo-border',
    avatarBg: 'bg-gray-400',
    align: 'self-start',
  },
  judge: {
    label: 'Judge',
    bgColor: 'bg-duo-blue/10',
    textColor: 'text-duo-navy',
    borderColor: 'border-duo-blue',
    avatarBg: 'bg-duo-blue',
    align: 'self-start',
  },
  opposing: {
    label: 'Opposing Counsel',
    bgColor: 'bg-duo-red/10',
    textColor: 'text-duo-navy',
    borderColor: 'border-duo-red',
    avatarBg: 'bg-duo-red',
    align: 'self-start',
  },
}

export function SpeakerBubble({ message }: SpeakerBubbleProps) {
  const config = speakerConfig[message.speaker]
  const isUser = message.speaker === 'user'

  return (
    <motion.div
      className={`flex gap-3 max-w-[85%] ${config.align} ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
    >
      {!isUser && (
        <Avatar className="h-8 w-8 flex-shrink-0">
          <AvatarFallback className={`${config.avatarBg} text-white text-xs font-bold`}>
            {config.label[0]}
          </AvatarFallback>
        </Avatar>
      )}
      
      <div className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
        {!isUser && (
          <span className="text-xs font-semibold text-muted-foreground mb-1 px-1">
            {config.label}
          </span>
        )}
        <div
          className={`px-4 py-3 rounded-2xl border-2 ${config.bgColor} ${config.textColor} ${config.borderColor}`}
        >
          <p className="text-sm leading-relaxed">{message.text}</p>
        </div>
      </div>
    </motion.div>
  )
}
