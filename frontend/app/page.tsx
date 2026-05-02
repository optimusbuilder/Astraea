"use client"

import { AnimatePresence, motion } from "framer-motion"
import { AppProvider, useApp } from "@/lib/app-context"
import { CaseBriefingScreen } from "@/components/screens/case-briefing"
import { CourtroomScreen } from "@/components/screens/courtroom"
import { DebriefScreen } from "@/components/screens/debrief"

function ScreenRouter() {
  const { state } = useApp()
  
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={state.screen}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.5 }}
      >
        {state.screen === "briefing" && <CaseBriefingScreen />}
        {state.screen === "courtroom" && <CourtroomScreen />}
        {state.screen === "debrief" && <DebriefScreen />}
      </motion.div>
    </AnimatePresence>
  )
}

export default function AstraeaApp() {
  return (
    <AppProvider>
      <main className="min-h-screen bg-background">
        <ScreenRouter />
      </main>
    </AppProvider>
  )
}
