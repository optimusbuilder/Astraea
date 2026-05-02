"use client"

import { createContext, useContext, useState, useEffect, type ReactNode } from "react"

export type Screen = "briefing" | "courtroom" | "debrief"
export type Difficulty = "STUDENT" | "ASSOCIATE" | "PARTNER"
export type CaseTab = "facts" | "evidence" | "witnesses"

export interface TranscriptEntry {
  timestamp: string
  speaker: "YOU" | "JUDGE" | "WITNESS" | "OPPOSING"
  text: string
  annotation?: {
    type: "warning" | "missed" | "correct"
    title: string
    rule?: string
    suggestion?: string
  }
}

export interface CaseDetails {
  title: string
  defendant: string
  charges: string[]
  witness: {
    name: string
    role: string
    hiddenMotive: string
  }
  summary: string
  policeReport: string
  caseNumber?: string
  court?: string
  judge?: string
}

export interface AppState {
  screen: Screen
  difficulty: Difficulty
  caseTab: CaseTab
  isRecording: boolean
  showHint: boolean
  showObjection: boolean
  witnessComposure: number
  adaptationLevel: number
  transcript: TranscriptEntry[]
  caseDetails: CaseDetails | null
  isLoading: boolean
}

interface AppContextType {
  state: AppState
  setScreen: (screen: Screen) => void
  setDifficulty: (difficulty: Difficulty) => void
  setCaseTab: (tab: CaseTab) => void
  toggleRecording: () => void
  showHintCard: () => void
  hideHint: () => void
  triggerObjection: () => void
  setWitnessComposure: (value: number) => void
  incrementAdaptation: () => void
  addTranscript: (entry: TranscriptEntry) => void
  generateNewCase: () => Promise<void>
  sendUserMessage: (text: string) => Promise<void>
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"

const AppContext = createContext<AppContextType | undefined>(undefined)

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>({
    screen: "briefing",
    difficulty: "ASSOCIATE",
    caseTab: "facts",
    isRecording: false,
    showHint: false,
    showObjection: false,
    witnessComposure: 65,
    adaptationLevel: 2,
    transcript: [],
    caseDetails: null,
    isLoading: false,
  })

  // Load initial case on mount
  useEffect(() => {
    generateNewCase()
  }, [])

  const generateNewCase = async () => {
    setState(prev => ({ ...prev, isLoading: true }))
    try {
      const response = await fetch(`${API_URL}/api/generate-case`)
      const data = await response.json()
      
      // Add some mock UI fields that the backend doesn't provide yet
      const enhancedData: CaseDetails = {
        ...data,
        caseNumber: `2024-CR-${Math.floor(10000 + Math.random() * 90000)}`,
        court: "SUPERIOR COURT OF CALIFORNIA, COUNTY OF LOS ANGELES",
        judge: "HON. PATRICIA OKAFOR"
      }
      
      setState(prev => ({ 
        ...prev, 
        caseDetails: enhancedData, 
        isLoading: false,
        transcript: [] // Reset transcript for new case
      }))
    } catch (error) {
      console.error("Failed to generate case:", error)
      setState(prev => ({ ...prev, isLoading: false }))
    }
  }

  const sendUserMessage = async (text: string) => {
    if (!text.trim()) return

    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    
    // Add user message to transcript
    const userEntry: TranscriptEntry = {
      timestamp,
      speaker: "YOU",
      text
    }
    
    setState(prev => ({ 
      ...prev, 
      transcript: [...prev.transcript, userEntry],
      isRecording: false 
    }))

    try {
      const response = await fetch(`${API_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          history: state.transcript.map(t => ({ speaker: t.speaker.toLowerCase(), text: t.text })),
          caseDetails: state.caseDetails
        })
      })
      
      const data = await response.json()
      
      const aiEntry: TranscriptEntry = {
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        speaker: data.speaker.toUpperCase() as any,
        text: data.text
      }
      
      setState(prev => ({ 
        ...prev, 
        transcript: [...prev.transcript, aiEntry]
      }))
      
      // Update witness composure if the backend sent it (optional enhancement)
      if (data.witnessComposure !== undefined) {
        setWitnessComposure(data.witnessComposure)
      }
    } catch (error) {
      console.error("Failed to send message:", error)
    }
  }

  const setScreen = (screen: Screen) => {
    setState(prev => ({ ...prev, screen }))
  }

  const setDifficulty = (difficulty: Difficulty) => {
    setState(prev => ({ ...prev, difficulty }))
  }

  const setCaseTab = (caseTab: CaseTab) => {
    setState(prev => ({ ...prev, caseTab }))
  }

  const toggleRecording = () => {
    setState(prev => ({ ...prev, isRecording: !prev.isRecording }))
  }

  const showHintCard = () => {
    setState(prev => ({ ...prev, showHint: true }))
    setTimeout(() => {
      setState(prev => ({ ...prev, showHint: false }))
    }, 8000)
  }

  const hideHint = () => {
    setState(prev => ({ ...prev, showHint: false }))
  }

  const triggerObjection = () => {
    setState(prev => ({ ...prev, showObjection: true }))
    setTimeout(() => {
      setState(prev => ({ ...prev, showObjection: false }))
    }, 1500)
  }

  const setWitnessComposure = (value: number) => {
    setState(prev => ({ ...prev, witnessComposure: Math.max(0, Math.min(100, value)) }))
  }

  const incrementAdaptation = () => {
    setState(prev => ({ 
      ...prev, 
      adaptationLevel: Math.min(5, prev.adaptationLevel + 1) 
    }))
  }

  const addTranscript = (entry: TranscriptEntry) => {
    setState(prev => ({ ...prev, transcript: [...prev.transcript, entry] }))
  }

  return (
    <AppContext.Provider value={{
      state,
      setScreen,
      setDifficulty,
      setCaseTab,
      toggleRecording,
      showHintCard,
      hideHint,
      triggerObjection,
      setWitnessComposure,
      incrementAdaptation,
      addTranscript,
      generateNewCase,
      sendUserMessage,
    }}>
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  const context = useContext(AppContext)
  if (!context) {
    throw new Error("useApp must be used within an AppProvider")
  }
  return context
}
