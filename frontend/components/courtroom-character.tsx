"use client"

import { motion, AnimatePresence } from 'framer-motion'
import Image from 'next/image'
import type { Character, CharacterRole } from '@/lib/types'
import { cn } from '@/lib/utils'

interface CourtroomCharacterProps {
  character: Character
  isSpeaking?: boolean
  isActive?: boolean
  size?: 'sm' | 'md' | 'lg'
  showSpeechBubble?: boolean
  speechText?: string
  position?: 'left' | 'center' | 'right'
  composure?: number // For witness only
}

const roleColors: Record<CharacterRole, { bg: string; border: string; text: string }> = {
  judge: { bg: 'bg-duo-blue/10', border: 'border-duo-blue', text: 'text-duo-blue' },
  witness: { bg: 'bg-amber-50', border: 'border-amber-400', text: 'text-amber-700' },
  opposing: { bg: 'bg-duo-red/10', border: 'border-duo-red', text: 'text-duo-red' },
  bailiff: { bg: 'bg-slate-100', border: 'border-slate-400', text: 'text-slate-700' },
  user: { bg: 'bg-duo-green/10', border: 'border-duo-green', text: 'text-duo-green' },
}

const sizeClasses = {
  sm: { avatar: 'w-16 h-16', bubble: 'max-w-[200px]' },
  md: { avatar: 'w-24 h-24', bubble: 'max-w-[280px]' },
  lg: { avatar: 'w-32 h-32', bubble: 'max-w-[350px]' },
}

export function CourtroomCharacter({
  character,
  isSpeaking = false,
  isActive = false,
  size = 'md',
  showSpeechBubble = false,
  speechText = '',
  position = 'center',
  composure,
}: CourtroomCharacterProps) {
  const colors = roleColors[character.role]
  const sizes = sizeClasses[size]

  return (
    <div
      className={cn(
        "flex flex-col items-center gap-2",
        position === 'left' && 'items-start',
        position === 'right' && 'items-end'
      )}
    >
      {/* Speech Bubble */}
      <AnimatePresence>
        {showSpeechBubble && speechText && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.9 }}
            className={cn(
              "relative bg-white rounded-2xl p-4 shadow-lg border-2",
              colors.border,
              sizes.bubble
            )}
          >
            <p className="text-duo-navy text-sm leading-relaxed">{speechText}</p>
            {/* Bubble tail */}
            <div
              className={cn(
                "absolute -bottom-2 w-4 h-4 bg-white border-b-2 border-r-2 rotate-45",
                colors.border,
                position === 'left' && 'left-6',
                position === 'center' && 'left-1/2 -translate-x-1/2',
                position === 'right' && 'right-6'
              )}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Character Avatar */}
      <motion.div
        animate={
          isSpeaking
            ? {
                scale: [1, 1.05, 1],
                transition: { duration: 0.5, repeat: Infinity },
              }
            : { scale: 1 }
        }
        className={cn(
          "relative rounded-full overflow-hidden border-4 transition-all",
          isActive ? colors.border : 'border-duo-border',
          isActive && 'ring-4 ring-offset-2',
          isActive && character.role === 'judge' && 'ring-duo-blue/30',
          isActive && character.role === 'witness' && 'ring-amber-300/30',
          isActive && character.role === 'opposing' && 'ring-duo-red/30',
          sizes.avatar
        )}
      >
        <Image
          src={character.avatar.replace('.png', '.jpg')}
          alt={character.name}
          fill
          className="object-cover"
        />
        
        {/* Speaking indicator */}
        {isSpeaking && (
          <motion.div
            className="absolute inset-0 rounded-full border-4 border-duo-green"
            animate={{
              scale: [1, 1.1, 1],
              opacity: [1, 0.5, 1],
            }}
            transition={{ duration: 0.8, repeat: Infinity }}
          />
        )}
      </motion.div>

      {/* Character Info */}
      <div className={cn(
        "text-center",
        position === 'left' && 'text-left',
        position === 'right' && 'text-right'
      )}>
        <p className="font-bold text-duo-navy text-sm">{character.name}</p>
        <p className={cn("text-xs font-semibold", colors.text)}>{character.title}</p>
      </div>

      {/* Composure Bar for Witness */}
      {character.role === 'witness' && composure !== undefined && (
        <div className="w-full max-w-[120px] mt-1">
          <div className="h-2 bg-duo-border rounded-full overflow-hidden">
            <motion.div
              className={cn(
                "h-full rounded-full",
                composure > 60 ? 'bg-duo-green' : composure > 30 ? 'bg-duo-gold' : 'bg-duo-red'
              )}
              initial={{ width: '100%' }}
              animate={{ width: `${composure}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
          <p className="text-[10px] text-center text-muted-foreground mt-1">Composure</p>
        </div>
      )}
    </div>
  )
}
