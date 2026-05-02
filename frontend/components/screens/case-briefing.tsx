"use client"

import { motion } from "framer-motion"
import { useApp, type CaseTab, type Difficulty } from "@/lib/app-context"
import { FileText, Video, Users, Gavel, Scale, Loader2 } from "lucide-react"
import { useEffect, useState } from "react"

function CountdownClock() {
  const [timeLeft, setTimeLeft] = useState(272) // 4:32 in seconds
  
  useEffect(() => {
    const interval = setInterval(() => {
      setTimeLeft(prev => Math.max(0, prev - 1))
    }, 1000)
    return () => clearInterval(interval)
  }, [])
  
  const minutes = Math.floor(timeLeft / 60)
  const seconds = timeLeft % 60
  
  // Calculate clock hand angles
  const minuteAngle = (minutes / 60) * 360 - 90
  const secondAngle = (seconds / 60) * 360 - 90
  
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative w-32 h-32 clock-face rounded-full flex items-center justify-center">
        {/* Clock markers */}
        {[...Array(12)].map((_, i) => (
          <div
            key={i}
            className="absolute w-1 h-3 bg-brass"
            style={{
              transform: `rotate(${i * 30}deg) translateY(-52px)`,
              transformOrigin: 'center center'
            }}
          />
        ))}
        {/* Minute hand */}
        <motion.div
          className="absolute w-1 h-10 bg-parchment rounded-full origin-bottom"
          style={{ 
            bottom: '50%',
            rotate: minuteAngle
          }}
          animate={{ rotate: minuteAngle }}
          transition={{ duration: 0.5 }}
        />
        {/* Second hand */}
        <motion.div
          className="absolute w-0.5 h-12 bg-brass rounded-full origin-bottom"
          style={{ bottom: '50%' }}
          animate={{ rotate: secondAngle }}
          transition={{ duration: 0.3, ease: "linear" }}
        />
        {/* Center dot */}
        <div className="absolute w-3 h-3 bg-brass rounded-full" />
      </div>
      <div className="text-center">
        <p className="text-aged-paper text-sm uppercase tracking-wider">Trial Begins In</p>
        <p className="font-serif text-3xl text-parchment">
          {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
        </p>
      </div>
    </div>
  )
}

function DifficultySelector() {
  const { state, setDifficulty } = useApp()
  const difficulties: Difficulty[] = ["STUDENT", "ASSOCIATE", "PARTNER"]
  
  return (
    <div className="flex gap-2">
      {difficulties.map((diff) => (
        <button
          key={diff}
          onClick={() => setDifficulty(diff)}
          className={`
            px-6 py-3 font-serif text-sm tracking-wider transition-all duration-300
            ${state.difficulty === diff 
              ? 'brass-embossed text-background' 
              : 'bg-surface border border-border text-aged-paper hover:border-brass-muted hover:text-parchment'
            }
          `}
        >
          {diff}
        </button>
      ))}
    </div>
  )
}

function CaseFilePanel() {
  const { state, setCaseTab } = useApp()
  const { caseDetails } = state
  const tabs: CaseTab[] = ["facts", "evidence", "witnesses"]
  
  if (!caseDetails) return null

  return (
    <div className="h-full flex flex-col legal-document rounded-lg overflow-hidden">
      {/* Document Header */}
      <div className="p-6 border-b border-border">
        <div className="text-center space-y-2">
          <p className="text-aged-paper text-xs tracking-[0.3em] uppercase">
            {caseDetails.court}
          </p>
          <div className="h-px bg-brass/30 my-3" />
          <h2 className="font-serif text-2xl text-parchment">
            {caseDetails.title}
          </h2>
          <p className="font-serif text-xl text-brass">
            v.
          </p>
          <h2 className="font-serif text-2xl text-parchment">
            {caseDetails.defendant}
          </h2>
          <div className="h-px bg-brass/30 my-3" />
          <p className="text-aged-paper text-xs tracking-wider">
            Case No. {caseDetails.caseNumber}
          </p>
          <p className="text-aged-paper text-xs">
            Before {caseDetails.judge}
          </p>
        </div>
      </div>
      
      {/* Tabs */}
      <div className="flex border-b border-border">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setCaseTab(tab)}
            className={`
              flex-1 px-4 py-3 text-sm uppercase tracking-wider transition-all
              ${state.caseTab === tab 
                ? 'text-brass border-b-2 border-brass bg-surface-elevated' 
                : 'text-aged-paper hover:text-parchment'
              }
            `}
          >
            {tab}
          </button>
        ))}
      </div>
      
      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {state.caseTab === "facts" && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            <h3 className="text-brass font-serif uppercase tracking-widest text-xs">Summary of Charges</h3>
            <div className="flex flex-wrap gap-2 mb-4">
              {caseDetails.charges.map((charge, i) => (
                <span key={i} className="px-2 py-1 bg-crimson/10 text-crimson-light text-[10px] uppercase tracking-tighter border border-crimson/20">
                  {charge}
                </span>
              ))}
            </div>
            <p className="text-parchment/90 leading-relaxed text-sm">
              {caseDetails.summary}
            </p>
            <div className="h-px bg-brass/10 my-4" />
            <h3 className="text-brass font-serif uppercase tracking-widest text-xs">Officer's Report</h3>
            <p className="text-parchment/90 leading-relaxed text-sm italic">
              {caseDetails.policeReport}
            </p>
          </motion.div>
        )}
        
        {state.caseTab === "evidence" && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-3"
          >
            {[
              { id: "A", name: "Police Report #24-08472", type: "document", status: "ADMISSIBLE" as const },
              { id: "B", name: "CCTV Footage Timestamp Analysis", type: "video", status: "CONTESTED" as const },
              { id: "C", name: "Witness Statement", type: "document", status: "ADMISSIBLE" as const },
            ].map((item) => (
              <div 
                key={item.id}
                className="flex items-center gap-4 p-4 bg-surface-elevated rounded border border-border hover:border-brass-muted transition-colors"
              >
                <div className="w-12 h-12 bg-surface rounded flex items-center justify-center">
                  {item.type === "video" ? (
                    <Video className="w-5 h-5 text-brass" />
                  ) : (
                    <FileText className="w-5 h-5 text-brass" />
                  )}
                </div>
                <div className="flex-1">
                  <p className="text-parchment font-medium">Exhibit {item.id}</p>
                  <p className="text-aged-paper text-sm">{item.name}</p>
                </div>
                <span className={`
                  px-3 py-1 text-xs tracking-wider rounded
                  ${item.status === "ADMISSIBLE" 
                    ? 'bg-success/20 text-success-light' 
                    : 'bg-amber/20 text-amber'
                  }
                `}>
                  {item.status}
                </span>
              </div>
            ))}
          </motion.div>
        )}
        
        {state.caseTab === "witnesses" && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-3"
          >
            {[caseDetails.witness].map((witness, i) => (
              <div 
                key={i}
                className="p-4 bg-surface-elevated rounded border border-border"
              >
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 bg-surface rounded-full flex items-center justify-center">
                    <Users className="w-4 h-4 text-brass" />
                  </div>
                  <div>
                    <p className="text-parchment font-medium">{witness.name}</p>
                    <span className="text-xs px-2 py-0.5 rounded bg-crimson/20 text-crimson-light">
                      {witness.role}
                    </span>
                  </div>
                </div>
                <p className="text-aged-paper text-sm leading-relaxed">
                  Primary witness for the prosecution. {witness.role} in the alleged incident.
                </p>
              </div>
            ))}
          </motion.div>
        )}
      </div>
    </div>
  )
}

function PreparationPanel() {
  const { setScreen, state } = useApp()
  
  return (
    <div className="h-full flex flex-col wood-texture rounded-lg p-8">
      {/* Role Header */}
      <div className="text-center mb-8">
        <p className="text-aged-paper text-sm uppercase tracking-[0.2em] mb-2">You Are</p>
        <h1 className="font-serif text-4xl text-parchment flex items-center justify-center gap-3">
          <Scale className="w-8 h-8 text-brass" />
          Defense Counsel
        </h1>
      </div>
      
      {/* Countdown Timer */}
      <div className="flex justify-center mb-8">
        <CountdownClock />
      </div>
      
      {/* Objectives */}
      <div className="flex-1 mb-8">
        <h3 className="font-serif text-lg text-brass mb-4 uppercase tracking-wider">
          Your Objectives
        </h3>
        <div className="space-y-3">
          {[
            "Establish reasonable doubt regarding the identification of your client as the perpetrator",
            "Challenge the integrity of the crime scene investigation and evidence collection procedures",
            "Impeach prosecution witnesses on inconsistencies in their testimony and official reports"
          ].map((objective, i) => (
            <div key={i} className="flex gap-3">
              <span className="text-brass font-serif">§{i + 1}</span>
              <p className="text-parchment/90 text-sm leading-relaxed">
                {objective}
              </p>
            </div>
          ))}
        </div>
      </div>
      
      {/* Difficulty Selector */}
      <div className="mb-8">
        <p className="text-aged-paper text-sm uppercase tracking-wider mb-3">
          Difficulty Level
        </p>
        <DifficultySelector />
      </div>
      
      {/* Enter Courtroom Button */}
      <motion.button
        onClick={() => setScreen("courtroom")}
        className="w-full py-5 brass-embossed text-background font-serif text-xl tracking-wider flex items-center justify-center gap-3 rounded"
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.99 }}
      >
        <Gavel className="w-6 h-6" />
        Enter the Courtroom
      </motion.button>
    </div>
  )
}

export function CaseBriefingScreen() {
  const { state, generateNewCase } = useApp()

  if (state.isLoading || !state.caseDetails) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4">
        <Loader2 className="w-12 h-12 text-brass animate-spin" />
        <p className="text-parchment font-serif text-xl tracking-widest uppercase animate-pulse">
          Sealing Trial Documents...
        </p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto h-[calc(100vh-48px)] flex gap-6">
        {/* Left Panel - Case File (40%) */}
        <div className="w-[40%]">
          <CaseFilePanel />
        </div>
        
        {/* Right Panel - Preparation (60%) */}
        <div className="w-[60%]">
          <PreparationPanel />
        </div>
      </div>
      
      <button 
        onClick={generateNewCase}
        className="absolute bottom-10 left-10 text-aged-paper/50 hover:text-brass text-xs uppercase tracking-widest transition-colors"
      >
        Generate New Case
      </button>
    </div>
  )
}
