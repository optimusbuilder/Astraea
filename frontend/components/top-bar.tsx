"use client"

import { useApp } from '@/lib/app-context'
import { XPCounter } from './xp-counter'
import { HeartsDisplay } from './hearts-display'
import { StreakFlame } from './streak-flame'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'

export function TopBar() {
  const { xp, hearts, maxHearts, streak } = useApp()

  return (
    <header className="sticky top-0 z-50 bg-white border-b-2 border-duo-border">
      <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <XPCounter xp={xp} />
          <StreakFlame streak={streak} />
          <HeartsDisplay hearts={hearts} maxHearts={maxHearts} />
        </div>
        
        <Avatar className="h-10 w-10 border-2 border-duo-border">
          <AvatarFallback className="bg-duo-blue text-white font-bold">
            LC
          </AvatarFallback>
        </Avatar>
      </div>
    </header>
  )
}
