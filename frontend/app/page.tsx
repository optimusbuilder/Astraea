"use client"

import { AppProvider, useApp } from '@/lib/app-context'
import { HomeScreen } from '@/components/screens/home-screen'
import { CourtroomScreen } from '@/components/screens/courtroom-screen'
import { DebriefScreen } from '@/components/screens/debrief-screen'

function AppContent() {
  const { screen } = useApp()

  switch (screen) {
    case 'home':
      return <HomeScreen />
    case 'courtroom':
      return <CourtroomScreen />
    case 'debrief':
      return <DebriefScreen />
    default:
      return <HomeScreen />
  }
}

export default function Page() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  )
}
