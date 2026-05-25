"use client"

import { useState } from 'react'
import { motion } from 'framer-motion'
import { Clock, Target, Scale, Sparkles, Loader2 } from 'lucide-react'
import { useApp } from '@/lib/app-context'
import { mockCases, dailyChallenge, dailyChallengeCase } from '@/lib/mock-data'
import { TopBar } from '@/components/top-bar'
import { CaseNode } from '@/components/case-node'
import { CaseBriefingModal } from '@/components/case-briefing-modal'
import { DuoButton } from '@/components/duo-button'
import type { Case, Difficulty } from '@/lib/types'

export function HomeScreen() {
  const {
    setScreen,
    setCurrentCase,
    setDifficulty,
    difficulty,
    resetSession,
    generateNewCase,
    loadCaseFromLibrary,
    libraryCases,
    isLoading,
  } = useApp()
  const [selectedCase, setSelectedCase] = useState<Case | null>(null)
  const [generatingCase, setGeneratingCase] = useState(false)

  const handleCaseClick = (caseData: Case) => {
    if (caseData.locked) return
    setSelectedCase(caseData)
  }

  const handleStartTrial = async () => {
    if (!selectedCase) return

    // If it's a library case with an API id, load full details
    if (selectedCase.generationSource === 'library' || selectedCase.id.startsWith('criminal-')) {
      await loadCaseFromLibrary(selectedCase.id)
    } else {
      setCurrentCase(selectedCase)
    }
    resetSession()
    setScreen('courtroom')
  }

  const handleDifficultyChange = (d: Difficulty) => {
    setDifficulty(d)
  }

  const handleDailyChallenge = () => {
    setCurrentCase(dailyChallengeCase)
    resetSession()
    setScreen('courtroom')
  }

  const handleGenerateCase = async () => {
    setGeneratingCase(true)
    await generateNewCase()
    setGeneratingCase(false)
    resetSession()
    setScreen('courtroom')
  }

  // Combine mock cases with library cases
  const allCases = [...mockCases]

  // Add library cases that aren't already in mock
  for (const lc of libraryCases) {
    if (!allCases.find(mc => mc.title === lc.title)) {
      allCases.push(lc)
    }
  }

  const activeIndex = allCases.findIndex(c => !c.completed && !c.locked)

  return (
    <div className="min-h-screen bg-duo-gray">
      <TopBar />

      <main className="max-w-4xl mx-auto px-4 py-8">
        {/* Mascot Header */}
        <motion.div
          className="text-center mb-8"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="inline-flex items-center justify-center w-20 h-20 bg-duo-blue rounded-full mb-4">
            <Scale size={40} className="text-white" />
          </div>
          <h1 className="text-2xl font-black text-duo-navy mb-2">First Chair</h1>
          <p className="text-muted-foreground">Master the art of cross-examination</p>
        </motion.div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Learning Path */}
          <div className="lg:col-span-2">
            <motion.div
              className="bg-white rounded-3xl p-8 border-2 border-duo-border"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <h2 className="text-lg font-bold text-duo-navy mb-6">Case Path</h2>

              <div className="relative">
                <div className="relative grid grid-cols-3 gap-y-8 gap-x-4">
                  {allCases.map((caseData, index) => {
                    const row = Math.floor(index / 3)
                    const col = row % 2 === 0 ? index % 3 : 2 - (index % 3)

                    return (
                      <div
                        key={caseData.id}
                        className="flex justify-center"
                        style={{
                          gridColumn: col + 1,
                          gridRow: Math.floor(index / 3) + 1,
                        }}
                      >
                        <CaseNode
                          caseData={caseData}
                          isActive={index === activeIndex}
                          onClick={() => handleCaseClick(caseData)}
                          index={index}
                        />
                      </div>
                    )
                  })}
                </div>
              </div>
            </motion.div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Generate New Case */}
            <motion.div
              className="bg-gradient-to-br from-duo-blue to-blue-600 rounded-3xl p-6 text-white"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.15 }}
            >
              <div className="flex items-center gap-2 mb-3">
                <Sparkles size={20} />
                <span className="font-bold text-sm uppercase tracking-wide">AI Generated</span>
              </div>
              <h3 className="text-lg font-black mb-2">Random Case</h3>
              <p className="text-sm opacity-80 mb-4">
                Get a brand-new case scenario generated by Gemma 4
              </p>
              <DuoButton
                variant="secondary"
                size="sm"
                className="w-full"
                onClick={handleGenerateCase}
                disabled={generatingCase || isLoading}
              >
                {generatingCase ? (
                  <span className="flex items-center gap-2">
                    <Loader2 size={16} className="animate-spin" />
                    Generating...
                  </span>
                ) : (
                  'Generate Case'
                )}
              </DuoButton>
            </motion.div>

            {/* Daily Challenge */}
            <motion.div
              className="bg-gradient-to-br from-duo-gold to-yellow-500 rounded-3xl p-6 text-duo-navy"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
            >
              <div className="flex items-center gap-2 mb-3">
                <Clock size={20} />
                <span className="font-bold text-sm uppercase tracking-wide">Daily Challenge</span>
              </div>
              <h3 className="text-lg font-black mb-2">{dailyChallenge.title}</h3>
              <p className="text-sm opacity-80 mb-4">{dailyChallenge.description}</p>
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm font-bold">+{dailyChallenge.xpReward} XP</span>
                <span className="text-sm font-semibold bg-white/30 px-3 py-1 rounded-full">
                  {dailyChallenge.timeLimit}
                </span>
              </div>
              <DuoButton variant="secondary" size="sm" className="w-full" onClick={handleDailyChallenge}>
                Accept Challenge
              </DuoButton>
            </motion.div>

            {/* Practice Weak Skills */}
            <motion.div
              className="bg-white rounded-3xl p-6 border-2 border-duo-border"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
            >
              <div className="flex items-center gap-2 mb-3">
                <Target size={20} className="text-duo-blue" />
                <span className="font-bold text-sm uppercase tracking-wide text-duo-navy">Practice</span>
              </div>
              <h3 className="text-lg font-bold text-duo-navy mb-2">Weak Skills</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Focus on areas that need improvement
              </p>
              <div className="space-y-2 mb-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-duo-navy">Objections</span>
                  <span className="text-duo-red font-semibold">68%</span>
                </div>
                <div className="h-2 bg-duo-gray rounded-full overflow-hidden">
                  <div className="h-full w-[68%] bg-duo-red rounded-full" />
                </div>
              </div>
              <DuoButton variant="secondary" size="sm" className="w-full">
                Practice Now
              </DuoButton>
            </motion.div>
          </div>
        </div>
      </main>

      {/* Case Briefing Modal */}
      {selectedCase && (
        <CaseBriefingModal
          caseData={selectedCase}
          difficulty={difficulty}
          onDifficultyChange={handleDifficultyChange}
          onStart={handleStartTrial}
          onClose={() => setSelectedCase(null)}
        />
      )}
    </div>
  )
}
