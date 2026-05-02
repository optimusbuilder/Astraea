"use client"

import { motion, AnimatePresence } from "framer-motion"
import { useApp } from "@/lib/app-context"
import { Mic, AlertTriangle, Clock, FileText, X, Volume2, Send } from "lucide-react"
import { useEffect, useRef, useState } from "react"

// Portrait illustrations using SVG
function JudgePortrait() {
  return (
    <div className="w-24 h-24 rounded-full bg-surface-elevated border-2 border-brass overflow-hidden">
      <svg viewBox="0 0 100 100" className="w-full h-full">
        <defs>
          <linearGradient id="judgeRobe" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1a1a1a" />
            <stop offset="100%" stopColor="#0d0d0d" />
          </linearGradient>
        </defs>
        <rect width="100" height="100" fill="#1A1712" />
        <path d="M20 100 L30 60 L70 60 L80 100" fill="url(#judgeRobe)" />
        <path d="M35 60 L40 55 L60 55 L65 60" fill="#0d0d0d" />
        <path d="M40 58 L50 65 L60 58 L55 55 L45 55 Z" fill="#F5F0E8" />
        <ellipse cx="50" cy="40" rx="18" ry="22" fill="#8B6B4D" />
        <ellipse cx="50" cy="25" rx="16" ry="10" fill="#2a2a2a" />
        <ellipse cx="32" cy="32" rx="4" ry="8" fill="#2a2a2a" />
        <ellipse cx="68" cy="32" rx="4" ry="8" fill="#2a2a2a" />
        <ellipse cx="43" cy="38" rx="3" ry="2" fill="#1a1a1a" />
        <ellipse cx="57" cy="38" rx="3" ry="2" fill="#1a1a1a" />
        <rect x="36" y="35" width="12" height="8" rx="1" fill="none" stroke="#C9A84C" strokeWidth="1" />
        <rect x="52" y="35" width="12" height="8" rx="1" fill="none" stroke="#C9A84C" strokeWidth="1" />
        <line x1="48" y1="38" x2="52" y2="38" stroke="#C9A84C" strokeWidth="1" />
        <line x1="45" y1="50" x2="55" y2="50" stroke="#5a4030" strokeWidth="1.5" />
      </svg>
    </div>
  )
}

function OpposingCounselPortrait() {
  return (
    <div className="w-20 h-20 rounded-full bg-surface-elevated border-2 border-border overflow-hidden">
      <svg viewBox="0 0 100 100" className="w-full h-full">
        <rect width="100" height="100" fill="#1A1712" />
        <path d="M15 100 L25 55 L50 50 L75 55 L85 100" fill="#1a1a1a" />
        <path d="M35 60 L50 52 L65 60 L60 70 L50 65 L40 70 Z" fill="#8B1A1A" />
        <ellipse cx="50" cy="35" rx="16" ry="20" fill="#E8C9A0" />
        <ellipse cx="50" cy="20" rx="18" ry="12" fill="#1a1a1a" />
        <ellipse cx="44" cy="33" rx="2.5" ry="1.5" fill="#1a1a1a" />
        <ellipse cx="56" cy="33" rx="2.5" ry="1.5" fill="#1a1a1a" />
        <line x1="40" y1="28" x2="47" y2="29" stroke="#1a1a1a" strokeWidth="1.5" />
        <line x1="53" y1="29" x2="60" y2="28" stroke="#1a1a1a" strokeWidth="1.5" />
        <line x1="46" y1="44" x2="54" y2="44" stroke="#8B4040" strokeWidth="1.5" />
      </svg>
    </div>
  )
}

function WitnessPortrait() {
  return (
    <div className="w-32 h-32 rounded-full bg-surface-elevated border-3 border-brass overflow-hidden">
      <svg viewBox="0 0 100 100" className="w-full h-full">
        <rect width="100" height="100" fill="#1A1712" />
        <path d="M10 100 L20 50 L50 45 L80 50 L90 100" fill="#1a2a40" />
        <polygon points="50,52 45,58 47,65 50,62 53,65 55,58" fill="#C9A84C" />
        <path d="M35 52 L50 48 L65 52 L60 58 L50 55 L40 58 Z" fill="#0d1520" />
        <ellipse cx="50" cy="30" rx="18" ry="22" fill="#9B7B5D" />
        <ellipse cx="50" cy="14" rx="16" ry="8" fill="#2a2a2a" />
        <ellipse cx="50" cy="40" rx="12" ry="8" fill="#8a6b4d" />
        <ellipse cx="43" cy="28" rx="3" ry="2" fill="#1a1a1a" />
        <ellipse cx="57" cy="28" rx="3" ry="2" fill="#1a1a1a" />
        <line x1="38" y1="23" x2="46" y2="25" stroke="#2a2a2a" strokeWidth="2" />
        <line x1="54" y1="25" x2="62" y2="23" stroke="#2a2a2a" strokeWidth="2" />
        <line x1="44" y1="38" x2="56" y2="38" stroke="#5a4030" strokeWidth="2" />
      </svg>
    </div>
  )
}

function AudioWaveform({ isActive }: { isActive: boolean }) {
  return (
    <div className="flex items-center justify-center gap-1 h-8">
      {[...Array(12)].map((_, i) => (
        <motion.div
          key={i}
          className={`w-1 rounded-full ${isActive ? 'bg-crimson' : 'bg-brass-muted'}`}
          animate={isActive ? {
            height: [8, 24, 8, 32, 8, 16, 8],
            transition: {
              duration: 0.8,
              repeat: Infinity,
              delay: i * 0.05,
            }
          } : { height: 8 }}
        />
      ))}
    </div>
  )
}

function JudgeBench() {
  const { state } = useApp()
  const isSpeaking = state.transcript.length > 0 && state.transcript[state.transcript.length - 1].speaker === "JUDGE"
  
  return (
    <motion.div 
      className={`
        relative brass-border-top bg-surface p-6
        ${isSpeaking ? 'glow-brass' : ''}
      `}
      animate={isSpeaking ? { 
        boxShadow: ['0 0 30px rgba(201, 168, 76, 0.3)', '0 0 50px rgba(201, 168, 76, 0.4)', '0 0 30px rgba(201, 168, 76, 0.3)']
      } : {}}
      transition={{ duration: 2, repeat: Infinity }}
    >
      <div className="flex items-center justify-center gap-8">
        <JudgePortrait />
        <div className="text-center">
          <div className="bg-surface-elevated px-6 py-2 rounded border border-brass/30 mb-2">
            <p className="font-serif text-lg text-parchment tracking-wider uppercase">
              {state.caseDetails?.judge || "Hon. Patricia Okafor"}
            </p>
          </div>
          <div className="flex items-center justify-center gap-2">
            <span className={`w-2 h-2 rounded-full ${isSpeaking ? 'bg-success animate-pulse' : 'bg-aged-paper/30'}`} />
            <span className="text-aged-paper text-xs uppercase tracking-wider">
              {isSpeaking ? 'Speaking' : 'Presiding'}
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

function OpposingCounselPanel() {
  const { state } = useApp()
  const isSpeaking = state.transcript.length > 0 && state.transcript[state.transcript.length - 1].speaker === "OPPOSING"

  return (
    <div className={`bg-surface rounded-lg p-4 border h-full flex flex-col transition-colors ${isSpeaking ? 'border-crimson/50' : 'border-border'}`}>
      <div className="flex flex-col items-center gap-3 mb-4">
        <OpposingCounselPortrait />
        <div className="text-center">
          <p className="font-serif text-parchment">SARAH CHEN</p>
          <p className="text-aged-paper text-xs">Assistant District Attorney</p>
        </div>
      </div>
      
      <div className="flex items-center gap-2 mb-3">
        <span className={`w-2 h-2 rounded-full ${isSpeaking ? 'bg-crimson animate-pulse' : 'bg-brass'}`} />
        <span className="text-aged-paper text-xs uppercase tracking-wider">
          {isSpeaking ? 'Objecting' : 'Observing'}
        </span>
      </div>
      
      <div className="mt-auto">
        <p className="text-aged-paper text-xs mb-2 uppercase tracking-wider">
          Adaptation Level
        </p>
        <div className="flex gap-1">
          {[...Array(5)].map((_, i) => (
            <motion.div
              key={i}
              className={`
                w-4 h-4 rounded-full border-2
                ${i < state.adaptationLevel 
                  ? 'bg-crimson border-crimson' 
                  : 'border-border'
                }
              `}
              initial={false}
              animate={i < state.adaptationLevel ? { scale: [1, 1.2, 1] } : {}}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

function WitnessStand() {
  const { state } = useApp()
  const isSpeaking = state.transcript.length > 0 && state.transcript[state.transcript.length - 1].speaker === "WITNESS"
  
  return (
    <div className={`bg-surface rounded-lg p-6 border h-full flex flex-col items-center transition-colors ${isSpeaking ? 'border-brass' : 'border-brass/30'}`}>
      <div className="relative mb-4">
        <WitnessPortrait />
        {isSpeaking && (
          <motion.div
            className="absolute inset-0 rounded-full border-2 border-brass"
            animate={{ scale: [1, 1.1, 1], opacity: [0.5, 0.8, 0.5] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          />
        )}
      </div>
      
      <div className="text-center mb-4">
        <div className="bg-surface-elevated px-4 py-2 rounded border border-border mb-2">
          <p className="font-serif text-parchment uppercase">{state.caseDetails?.witness.name || "Raymond Torres"}</p>
        </div>
        <span className="text-crimson-light text-xs uppercase tracking-wider px-2 py-1 bg-crimson/10 rounded">
          {state.caseDetails?.witness.role || "Hostile Witness"}
        </span>
      </div>
      
      <div className="mb-4">
        <AudioWaveform isActive={isSpeaking} />
      </div>
      
      <div className="w-full">
        <div className="flex justify-between items-center mb-2">
          <span className="text-aged-paper text-xs uppercase tracking-wider">
            Composure
          </span>
          <span className="text-brass text-xs">{state.witnessComposure}%</span>
        </div>
        <div className="h-2 bg-surface-elevated rounded-full overflow-hidden border border-border">
          <motion.div
            className="h-full bg-gradient-to-r from-brass-muted to-brass"
            initial={{ width: "65%" }}
            animate={{ width: `${state.witnessComposure}%` }}
            transition={{ duration: 0.5 }}
          />
        </div>
      </div>
    </div>
  )
}

function EvidencePanel() {
  return (
    <div className="bg-surface rounded-lg p-4 border border-border h-full flex flex-col">
      <h3 className="text-aged-paper text-xs uppercase tracking-wider mb-4">
        Current Exhibit
      </h3>
      
      <div className="flex-1 bg-surface-elevated rounded border border-border p-4 mb-4">
        <div className="flex items-start gap-3">
          <FileText className="w-5 h-5 text-brass flex-shrink-0" />
          <div>
            <p className="text-parchment text-sm font-medium">Exhibit B</p>
            <p className="text-aged-paper text-xs">CCTV Timestamp Analysis</p>
          </div>
        </div>
        <div className="mt-4 p-3 bg-surface rounded text-aged-paper text-xs font-mono">
          <p>TIMESTAMP: 21:47:32</p>
          <p>LOCATION: CAM-02 (ENTRANCE)</p>
          <p>STATUS: CONTESTED</p>
        </div>
      </div>
      
      <span className="text-xs px-3 py-1 bg-amber/20 text-amber rounded text-center mb-4">
        CONTESTED
      </span>
      
      <button className="w-full py-2 bg-surface-elevated border border-brass text-brass text-sm uppercase tracking-wider hover:bg-brass hover:text-background transition-colors rounded">
        Admit Evidence
      </button>
    </div>
  )
}

function TranscriptPanel() {
  const { state } = useApp()
  const scrollRef = useRef<HTMLDivElement>(null)
  
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [state.transcript])
  
  const getSpeakerColor = (speaker: string) => {
    switch (speaker) {
      case "YOU": return "text-brass"
      case "JUDGE": return "text-parchment"
      case "WITNESS": return "text-aged-paper"
      case "OPPOSING": return "text-crimson-light"
      default: return "text-aged-paper"
    }
  }

  const getSpeakerName = (speaker: string) => {
    switch (speaker) {
      case "YOU": return "YOU"
      case "JUDGE": return (state.caseDetails?.judge || "JUDGE OKAFOR").split(" ").pop()?.toUpperCase() || "JUDGE"
      case "WITNESS": return state.caseDetails?.witness.name.split(" ").pop()?.toUpperCase() || "WITNESS"
      case "OPPOSING": return "ADA CHEN"
      default: return speaker
    }
  }
  
  return (
    <div 
      ref={scrollRef}
      className="bg-surface rounded-lg p-4 border border-border h-full overflow-y-auto transcript-scroll"
    >
      <div className="space-y-3">
        {state.transcript.length === 0 && (
          <p className="text-aged-paper/30 text-xs italic text-center mt-10">The courtroom is silent. Begin your examination.</p>
        )}
        {state.transcript.map((entry, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-sm"
          >
            <div className="flex gap-2">
              <span className="text-aged-paper/50 font-mono text-xs w-16 flex-shrink-0">
                [{entry.timestamp}]
              </span>
              <span className={`font-medium ${getSpeakerColor(entry.speaker)}`}>
                {getSpeakerName(entry.speaker)}:
              </span>
            </div>
            <p className="text-parchment/80 ml-[4.5rem] leading-relaxed">
              {entry.text}
            </p>
          </motion.div>
        ))}
      </div>
    </div>
  )
}

function MicrophoneButton() {
  const { state, toggleRecording, sendUserMessage } = useApp()
  
  const handleClick = () => {
    if (!state.isRecording) {
      toggleRecording()
    } else {
      // In a real app, this would trigger STT
      const text = prompt("Enter your question for the witness:")
      if (text) {
        sendUserMessage(text)
      } else {
        toggleRecording()
      }
    }
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <motion.button
        onClick={handleClick}
        className={`
          w-24 h-24 rounded-full flex items-center justify-center relative
          ${state.isRecording ? 'mic-button-recording' : 'mic-button'}
        `}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
      >
        {state.isRecording && (
          <motion.div
            className="absolute inset-0 rounded-full"
            style={{ border: '2px solid var(--crimson)' }}
            animate={{ scale: [1, 1.3, 1], opacity: [0.8, 0, 0.8] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          />
        )}
        <Mic className={`w-8 h-8 ${state.isRecording ? 'text-crimson' : 'text-brass'}`} />
      </motion.button>
      <span className="text-aged-paper text-xs uppercase tracking-wider">
        {state.isRecording ? 'Listening...' : 'Begin Question'}
      </span>
      {state.isRecording && (
        <div className="flex items-center gap-2">
          <AudioWaveform isActive={true} />
        </div>
      )}
    </div>
  )
}

function QuickActions() {
  const { triggerObjection, showHintCard, setScreen } = useApp()
  
  const actions = [
    { label: "Object", onClick: triggerObjection },
    { label: "Request Recess", onClick: () => {} },
    { label: "Admit Evidence", onClick: () => {} },
    { label: "Rest Case", onClick: () => setScreen("debrief") },
  ]
  
  return (
    <div className="flex flex-col gap-2">
      {actions.map((action) => (
        <button
          key={action.label}
          onClick={action.onClick}
          className="px-4 py-2 bg-surface-elevated border border-border text-aged-paper text-xs uppercase tracking-wider hover:border-brass hover:text-brass transition-colors rounded"
        >
          {action.label}
        </button>
      ))}
      <button
        onClick={showHintCard}
        className="px-4 py-2 bg-brass/10 border border-brass/30 text-brass text-xs uppercase tracking-wider hover:bg-brass/20 transition-colors rounded mt-2"
      >
        Show Hint
      </button>
    </div>
  )
}

function HintCard() {
  const { state, hideHint } = useApp()
  
  return (
    <AnimatePresence>
      {state.showHint && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          className="absolute bottom-4 left-1/2 -translate-x-1/2 w-[600px] hint-parchment rounded p-4 shadow-xl"
        >
          <button
            onClick={hideHint}
            className="absolute top-2 right-2 text-surface/50 hover:text-surface"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="flex gap-3">
            <span className="text-xl">💡</span>
            <p className="text-surface font-serif text-sm leading-relaxed">
              {state.caseDetails?.witness.hiddenMotive ? `Psst... ${state.caseDetails.witness.hiddenMotive}` : "Try asking about the timeline."}
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function ObjectionOverlay() {
  const { state } = useApp()
  
  return (
    <AnimatePresence>
      {state.showObjection && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-background/80 flex items-center justify-center z-50"
        >
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.8, opacity: 0 }}
            className="text-center"
          >
            <AlertTriangle className="w-16 h-16 text-brass mx-auto mb-4" />
            <h2 className="font-serif text-5xl text-parchment tracking-wider">
              OBJECTION RAISED
            </h2>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function ChatInput() {
  const [text, setText] = useState("")
  const { sendUserMessage } = useApp()

  const handleSend = () => {
    if (text.trim()) {
      sendUserMessage(text)
      setText("")
    }
  }

  return (
    <div className="flex gap-2 items-center bg-surface-elevated p-2 rounded border border-border mt-4">
      <input 
        type="text" 
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && handleSend()}
        placeholder="Type your question for the witness..."
        className="flex-1 bg-transparent border-none text-parchment text-sm focus:outline-none px-2"
      />
      <button 
        onClick={handleSend}
        className="p-2 text-brass hover:text-parchment transition-colors"
      >
        <Send className="w-4 h-4" />
      </button>
    </div>
  )
}

export function CourtroomScreen() {
  const { setScreen } = useApp()
  
  return (
    <div className="min-h-screen bg-background flex flex-col relative">
      <JudgeBench />
      
      <div className="flex-1 p-4 flex gap-4">
        <div className="w-[25%]">
          <OpposingCounselPanel />
        </div>
        
        <div className="w-[50%]">
          <WitnessStand />
        </div>
        
        <div className="w-[25%]">
          <EvidencePanel />
        </div>
      </div>
      
      <div className="bg-surface border-t border-border p-4">
        <div className="max-w-7xl mx-auto flex items-start gap-6">
          <div className="w-[45%] h-48 flex flex-col">
            <TranscriptPanel />
            <ChatInput />
          </div>
          
          <div className="flex-1 flex justify-center pt-4">
            <MicrophoneButton />
          </div>
          
          <div className="w-[20%]">
            <QuickActions />
          </div>
        </div>
      </div>
      
      <button
        onClick={() => setScreen("briefing")}
        className="absolute top-4 left-4 px-3 py-1 text-aged-paper text-xs uppercase tracking-wider hover:text-brass transition-colors"
      >
        ← Back to Briefing
      </button>
      
      <HintCard />
      <ObjectionOverlay />
    </div>
  )
}
