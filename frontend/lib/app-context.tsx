"use client"

import { createContext, useContext, useState, useCallback, useRef, useEffect, type ReactNode } from 'react'
import { toast } from 'sonner'
import type { Case, Message, Screen, Difficulty, DebriefData, Hint, TrialPhase, RulingDetail } from './types'

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"

interface ProsecutionExchange {
  question: string
  answer: string
}

interface AppState {
  screen: Screen
  currentCase: Case | null
  transcript: Message[]
  xp: number
  hearts: number
  maxHearts: number
  streak: number
  witnessComposure: number
  difficulty: Difficulty
  hintTokens: number
  sessionXp: number
  debriefData: DebriefData | null
  debriefLoading: boolean
  chatPending: boolean
  isLoading: boolean
  voiceOutputEnabled: boolean
  currentHint: Hint | null
  allHints: Hint[]
  runningScore: number
  libraryCases: Case[]
  trialPhase: TrialPhase
  phaseTurn: number
  phaseExchanges: ProsecutionExchange[]
  phaseAutoAdvancing: boolean
  lastRuling: RulingDetail | null
}

interface AppContextType extends AppState {
  setScreen: (screen: Screen) => void
  setCurrentCase: (caseData: Case | null) => void
  addMessage: (message: Message) => void
  clearTranscript: () => void
  addXp: (amount: number) => void
  loseHeart: () => void
  resetHearts: () => void
  setWitnessComposure: (value: number) => void
  setDifficulty: (difficulty: Difficulty) => void
  useHintToken: () => boolean
  setDebriefData: (data: DebriefData | null) => void
  resetSession: () => void
  toggleVoiceOutput: () => void
  sendUserMessage: (text: string) => Promise<void>
  generateNewCase: () => Promise<void>
  generateDebrief: () => Promise<void>
  loadCaseFromLibrary: (id: string) => Promise<void>
  fetchLibraryCases: () => Promise<void>
  advanceTrialPhase: () => Promise<void>
  transitionToPhase: (phase: TrialPhase) => void
}

const AppContext = createContext<AppContextType | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const chatLockRef = useRef(false)

  const [state, setState] = useState<AppState>({
    screen: 'home',
    currentCase: null,
    transcript: [],
    xp: 0,
    hearts: 3,
    maxHearts: 3,
    streak: 0,
    witnessComposure: 100,
    difficulty: 'Student',
    hintTokens: 3,
    sessionXp: 0,
    debriefData: null,
    debriefLoading: false,
    chatPending: false,
    isLoading: false,
    voiceOutputEnabled: true,
    currentHint: null,
    allHints: [],
    runningScore: 50,
    libraryCases: [],
    trialPhase: 'direct',
    phaseTurn: 0,
    phaseExchanges: [],
    phaseAutoAdvancing: false,
    lastRuling: null,
  })

  const setScreen = useCallback((screen: Screen) => {
    setState(prev => ({ ...prev, screen }))
  }, [])

  const setCurrentCase = useCallback((currentCase: Case | null) => {
    setState(prev => ({ ...prev, currentCase }))
  }, [])

  const addMessage = useCallback((message: Message) => {
    setState(prev => ({ ...prev, transcript: [...prev.transcript, message] }))
  }, [])

  const clearTranscript = useCallback(() => {
    setState(prev => ({ ...prev, transcript: [] }))
  }, [])

  const addXp = useCallback((amount: number) => {
    setState(prev => ({
      ...prev,
      xp: prev.xp + amount,
      sessionXp: prev.sessionXp + amount,
    }))
  }, [])

  const loseHeart = useCallback(() => {
    setState(prev => ({ ...prev, hearts: Math.max(0, prev.hearts - 1) }))
  }, [])

  const resetHearts = useCallback(() => {
    setState(prev => ({ ...prev, hearts: prev.maxHearts }))
  }, [])

  const setWitnessComposure = useCallback((witnessComposure: number) => {
    setState(prev => ({ ...prev, witnessComposure: Math.max(0, Math.min(100, witnessComposure)) }))
  }, [])

  const setDifficulty = useCallback((difficulty: Difficulty) => {
    setState(prev => ({ ...prev, difficulty }))
  }, [])

  const useHintToken = useCallback(() => {
    let used = false
    setState(prev => {
      if (prev.hintTokens > 0) {
        used = true
        return { ...prev, hintTokens: prev.hintTokens - 1 }
      }
      return prev
    })
    return used
  }, [])

  const setDebriefData = useCallback((debriefData: DebriefData | null) => {
    setState(prev => ({ ...prev, debriefData }))
  }, [])

  const resetSession = useCallback(() => {
    setState(prev => ({
      ...prev,
      transcript: [],
      witnessComposure: 100,
      sessionXp: 0,
      hearts: prev.maxHearts,
      currentHint: null,
      allHints: [],
      runningScore: 50,
      debriefData: null,
      debriefLoading: false,
      chatPending: false,
      trialPhase: 'direct',
      phaseTurn: 0,
      phaseExchanges: [],
      phaseAutoAdvancing: false,
      lastRuling: null,
    }))
  }, [])

  const transitionToPhase = useCallback((phase: TrialPhase) => {
    const phaseLabels: Record<TrialPhase, string> = {
      direct: 'Direct Examination',
      cross: 'Cross-Examination',
      redirect: 'Redirect Examination',
      closing: 'Closing',
    }
    setState(prev => ({
      ...prev,
      trialPhase: phase,
      phaseTurn: 0,
      phaseExchanges: [],
      phaseAutoAdvancing: false,
    }))
    toast.message(`Phase: ${phaseLabels[phase]}`)
  }, [])

  const advanceTrialPhase = useCallback(async () => {
    let currentCase: Case | null = null
    let currentPhase: TrialPhase = 'direct'
    let currentTurn = 0
    let currentExchanges: ProsecutionExchange[] = []
    let currentComposure = 65

    setState(prev => {
      currentCase = prev.currentCase
      currentPhase = prev.trialPhase
      currentTurn = prev.phaseTurn
      currentExchanges = prev.phaseExchanges
      currentComposure = prev.witnessComposure
      return { ...prev, phaseAutoAdvancing: true, chatPending: true }
    })

    if (!currentCase) return

    const nextTurn = currentTurn + 1
    const requestBody = {
      caseDetails: currentCase,
      trialPhase: currentPhase,
      turnNumber: nextTurn,
      priorExchanges: currentExchanges,
      witnessComposure: currentComposure,
    }

    try {
      // PHASE 1: Get prosecution question (1 LLM call)
      const qRes = await fetch(`${API_URL}/api/trial/question`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      })
      if (!qRes.ok) throw new Error('Failed to get prosecution question')
      const qData = await qRes.json()

      const questionMsg: Message = {
        id: Date.now().toString(),
        speaker: 'opposing',
        text: qData.text,
        timestamp: new Date(),
      }

      // Add prosecution question to transcript immediately — TTS starts now
      setState(prev => ({
        ...prev,
        transcript: [...prev.transcript, questionMsg],
        chatPending: false,
      }))

      // PHASE 2: Fetch witness answer IN PARALLEL while question TTS plays
      const answerPromise = fetch(`${API_URL}/api/trial/answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...requestBody,
          prosecutionQuestion: qData.text,
        }),
      }).then(r => {
        if (!r.ok) throw new Error('Failed to get witness answer')
        return r.json()
      })

      // Wait for the answer (by the time TTS finishes the Q, this is usually ready)
      const aData = await answerPromise

      const answerMsg: Message = {
        id: (Date.now() + 1).toString(),
        speaker: 'witness',
        text: aData.text,
        timestamp: new Date(),
      }

      // Add witness answer — TTS for this queues behind the question
      setState(prev => ({
        ...prev,
        transcript: [...prev.transcript, answerMsg],
        phaseTurn: nextTurn,
        phaseExchanges: [...prev.phaseExchanges, { question: qData.text, answer: aData.text }],
        phaseAutoAdvancing: false,
        chatPending: false,
      }))

      if (qData.phaseComplete) {
        const closingMsg: Message = {
          id: (Date.now() + 100).toString(),
          speaker: 'opposing',
          text: 'No further questions, Your Honor.',
          timestamp: new Date(),
        }
        setTimeout(() => {
          setState(prev => ({
            ...prev,
            transcript: [...prev.transcript, closingMsg],
          }))
          const nextPhase: TrialPhase = currentPhase === 'direct' ? 'cross' : 'closing'
          setTimeout(() => {
            transitionToPhase(nextPhase)
            if (nextPhase === 'closing') {
              setState(prev => ({ ...prev, screen: 'debrief' }))
            }
          }, 2000)
        }, 1500)
      }
    } catch (error) {
      console.error('Failed to advance trial:', error)
      toast.error('Could not advance the trial phase.')
      setState(prev => ({ ...prev, phaseAutoAdvancing: false, chatPending: false }))
    }
  }, [transitionToPhase])

  const toggleVoiceOutput = useCallback(() => {
    setState(prev => {
      if (prev.voiceOutputEnabled && typeof window !== 'undefined') {
        window.speechSynthesis?.cancel()
      }
      return { ...prev, voiceOutputEnabled: !prev.voiceOutputEnabled }
    })
  }, [])

  // ── Fetch library cases ──
  const fetchLibraryCases = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/api/cases`)
      if (res.ok) {
        const data = await res.json()
        const cases: Case[] = (data as Record<string, unknown>[]).map((c: Record<string, unknown>, i: number) => ({
          id: (c.id as string) || String(i),
          title: c.title as string,
          defendant: c.defendant as string,
          charges: c.charges as string[],
          witness: {
            name: (c.witnessName as string) || 'Witness',
            role: (c.witnessRole as string) || 'Witness',
            hiddenMotive: '',
          },
          summary: (c.summary as string) || '',
          difficulty: ((c.difficulty as number) || 1) as 1 | 2 | 3,
          category: c.category as string,
          locked: false,
          completed: false,
          generationSource: 'library' as const,
        }))
        setState(prev => ({ ...prev, libraryCases: cases }))
      }
    } catch {
      // Library fetch is non-critical
    }
  }, [])

  // ── Generate a new case via LLM ──
  const generateNewCase = useCallback(async () => {
    setState(prev => ({ ...prev, isLoading: true }))
    try {
      const res = await fetch(`${API_URL}/api/generate-case`)
      const data = await res.json()
      const newCase: Case = {
        id: `generated-${Date.now()}`,
        title: data.title,
        defendant: data.defendant,
        charges: data.charges,
        witness: {
          name: data.witness?.name || 'Witness',
          role: data.witness?.role || 'Witness',
          hiddenMotive: data.witness?.hiddenMotive || '',
          publicStory: data.witness?.publicStory,
          pressurePoints: data.witness?.pressurePoints,
          priorStatements: data.witness?.priorStatements,
        },
        summary: data.summary,
        policeReport: data.policeReport,
        difficulty: 2,
        generationSource: data.generationSource,
        fallbackReason: data.fallbackReason,
      }
      setState(prev => ({
        ...prev,
        currentCase: newCase,
        isLoading: false,
        transcript: [],
      }))
    } catch (error) {
      console.error('Failed to generate case:', error)
      toast.error('Could not generate a new case. Check the backend.')
      setState(prev => ({ ...prev, isLoading: false }))
    }
  }, [])

  // ── Load a specific case from the library ──
  const loadCaseFromLibrary = useCallback(async (id: string) => {
    setState(prev => ({ ...prev, isLoading: true }))
    try {
      const res = await fetch(`${API_URL}/api/cases/${id}`)
      if (!res.ok) throw new Error('Case not found')
      const data = await res.json()
      const loaded: Case = {
        id: data.id || id,
        title: data.title,
        defendant: data.defendant,
        charges: data.charges,
        witness: {
          name: data.witness?.name || 'Witness',
          role: data.witness?.role || 'Witness',
          hiddenMotive: data.witness?.hiddenMotive || '',
          publicStory: data.witness?.publicStory,
          pressurePoints: data.witness?.pressurePoints,
          priorStatements: data.witness?.priorStatements,
        },
        summary: data.summary,
        policeReport: data.policeReport,
        difficulty: (data.difficulty || 2) as 1 | 2 | 3,
        generationSource: 'library',
      }
      setState(prev => ({ ...prev, currentCase: loaded, isLoading: false, transcript: [] }))
    } catch (error) {
      console.error('Failed to load case:', error)
      toast.error('Could not load case from library.')
      setState(prev => ({ ...prev, isLoading: false }))
    }
  }, [])

  // ── Send a user message to the courtroom ──
  const sendUserMessage = useCallback(async (text: string) => {
    const trimmed = text.trim()
    if (!trimmed) return
    if (chatLockRef.current) return
    chatLockRef.current = true

    const userMsg: Message = {
      id: Date.now().toString(),
      speaker: 'user',
      text: trimmed,
      timestamp: new Date(),
    }

    let historyPayload: { speaker: string; text: string }[] = []
    let caseForRequest: Case | null = null
    let currentTrialPhase: TrialPhase = 'cross'

    setState(prev => {
      historyPayload = prev.transcript.map(t => ({
        speaker: t.speaker === 'user' ? 'you' : t.speaker,
        text: t.text,
      }))
      caseForRequest = prev.currentCase
      currentTrialPhase = prev.trialPhase
      return {
        ...prev,
        transcript: [...prev.transcript, userMsg],
        chatPending: true,
      }
    })

    const mapApiSpeaker = (raw: string): Message['speaker'] => {
      const u = (raw || '').toUpperCase()
      if (u === 'JUDGE') return 'judge'
      if (u === 'OPPOSING' || u === 'OPPOSING_COUNSEL') return 'opposing'
      return 'witness'
    }

    try {
      const res = await fetch(`${API_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: trimmed,
          history: historyPayload,
          caseDetails: caseForRequest,
          trialPhase: currentTrialPhase,
        }),
      })

      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        const msg = typeof data?.error === 'string' ? data.error : `Request failed (${res.status})`
        toast.error(msg)
        setState(prev => {
          const t = prev.transcript
          const last = t[t.length - 1]
          if (last?.speaker === 'user' && last.text === trimmed) {
            return { ...prev, transcript: t.slice(0, -1) }
          }
          return prev
        })
        return
      }

      // Process ALL intermediate exchanges (objection → ruling → witness answer)
      const exchanges: Array<{ speaker: string; text: string }> =
        Array.isArray(data.exchanges) && data.exchanges.length > 0
          ? data.exchanges
          : [{ speaker: data.speaker, text: data.text }]

      const newMessages: Message[] = exchanges
        .filter((e: { text: string }) => e.text && e.text.trim())
        .map((e: { speaker: string; text: string }, i: number) => ({
          id: (Date.now() + i + 1).toString(),
          speaker: mapApiSpeaker(e.speaker),
          text: e.text,
          timestamp: new Date(),
        }))

      setState(prev => ({
        ...prev,
        transcript: [...prev.transcript, ...newMessages],
      }))

      // Update evaluator data
      if (data.witnessComposure !== undefined) {
        setState(prev => ({ ...prev, witnessComposure: Math.max(0, Math.min(100, data.witnessComposure)) }))
      }
      if (data.runningScore !== undefined) {
        setState(prev => ({ ...prev, runningScore: data.runningScore }))
      }

      // XP for effective questions
      const prevComposure = state.witnessComposure
      const composureChange = data.witnessComposure !== undefined
        ? prevComposure - data.witnessComposure
        : 0
      if (composureChange > 10) {
        addXp(20)
      } else if (composureChange > 0) {
        addXp(10)
      }

      // Store structured ruling if present (RAG-grounded)
      if (data.ruling) {
        setState(prev => ({ ...prev, lastRuling: data.ruling }))
      }

      // Auto-show evaluator hints
      if (data.hint && data.hint.text) {
        const hint: Hint = data.hint
        setState(prev => ({
          ...prev,
          currentHint: hint,
          allHints: [...prev.allHints, hint],
        }))
        setTimeout(() => {
          setState(prev => ({ ...prev, currentHint: null }))
        }, 8000)
      }

      // Return the last AI message for the courtroom screen to display
      return newMessages.length > 0 ? newMessages[newMessages.length - 1] : undefined
    } catch (error) {
      console.error('Failed to send message:', error)
      toast.error('Could not reach the courtroom server.')
      setState(prev => {
        const t = prev.transcript
        const last = t[t.length - 1]
        if (last?.speaker === 'user' && last.text === trimmed) {
          return { ...prev, transcript: t.slice(0, -1) }
        }
        return prev
      })
    } finally {
      chatLockRef.current = false
      setState(prev => ({ ...prev, chatPending: false }))
    }
  }, [state.witnessComposure, addXp])

  // ── Generate debrief from the grading API ──
  const generateDebrief = useCallback(async () => {
    setState(prev => {
      if (!prev.currentCase || prev.transcript.length === 0) return prev
      return { ...prev, debriefLoading: true }
    })

    let currentTranscript: Message[] = []
    let currentCaseDetails: Case | null = null
    let currentDifficulty: Difficulty = 'Student'
    let currentHints: Hint[] = []
    let currentHearts = 3
    let currentSessionXp = 0

    setState(prev => {
      currentTranscript = prev.transcript
      currentCaseDetails = prev.currentCase
      currentDifficulty = prev.difficulty
      currentHints = prev.allHints
      currentHearts = prev.hearts
      currentSessionXp = prev.sessionXp
      return prev
    })

    if (!currentCaseDetails || currentTranscript.length === 0) return

    const transcriptForApi = currentTranscript.map(t => ({
      speaker: t.speaker === 'user' ? 'YOU' : t.speaker.toUpperCase(),
      text: t.text,
      timestamp: t.timestamp instanceof Date
        ? t.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
        : String(t.timestamp),
    }))

    try {
      const res = await fetch(`${API_URL}/api/debrief`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transcript: transcriptForApi,
          caseDetails: currentCaseDetails,
          difficulty: currentDifficulty.toUpperCase(),
          hints: currentHints,
        }),
      })

      if (res.ok) {
        const data = await res.json()

        const annotations: DebriefData['annotations'] = Array.isArray(data.annotations)
          ? data.annotations.map((a: Record<string, unknown>) => ({
              messageId: currentTranscript[a.transcriptIndex as number]?.id || '',
              transcriptIndex: a.transcriptIndex as number,
              type: (a.annotation as Record<string, string>)?.type === 'correct' ? 'good'
                : (a.annotation as Record<string, string>)?.type === 'missed' ? 'missed'
                : 'mistake',
              comment: (a.annotation as Record<string, string>)?.title || '',
              rule: (a.annotation as Record<string, string>)?.rule,
              suggestion: (a.annotation as Record<string, string>)?.suggestion,
            }))
          : []

        const debrief: DebriefData = {
          score: data.score ?? 50,
          rank: data.rank ?? 'Junior Associate',
          duration: data.duration ?? 'N/A',
          summary: data.summary ?? '',
          xpEarned: currentSessionXp,
          accuracy: data.stats?.objectionsTotal > 0
            ? Math.round((data.stats.objectionsCorrect / data.stats.objectionsTotal) * 100)
            : 0,
          time: data.duration ?? 'N/A',
          heartsRemaining: currentHearts,
          radarScores: data.radarScores ?? {
            objections: 50, examination: 50, argumentation: 50,
            witnessControl: 50, procedure: 50,
          },
          annotations,
          stats: data.stats,
          recommendedDrill: data.recommendedDrill,
        }

        setState(prev => ({ ...prev, debriefData: debrief, debriefLoading: false }))
      } else {
        console.error('Debrief API error:', res.status)
        toast.error('Failed to generate debrief analysis.')
        setState(prev => ({ ...prev, debriefLoading: false }))
      }
    } catch (error) {
      console.error('Debrief error:', error)
      toast.error('Could not reach the debrief server.')
      setState(prev => ({ ...prev, debriefLoading: false }))
    }
  }, [])

  // Fetch library on mount
  useEffect(() => {
    fetchLibraryCases()
  }, [fetchLibraryCases])

  return (
    <AppContext.Provider
      value={{
        ...state,
        setScreen,
        setCurrentCase,
        addMessage,
        clearTranscript,
        addXp,
        loseHeart,
        resetHearts,
        setWitnessComposure,
        setDifficulty,
        useHintToken,
        setDebriefData,
        resetSession,
        toggleVoiceOutput,
        sendUserMessage,
        generateNewCase,
        generateDebrief,
        loadCaseFromLibrary,
        fetchLibraryCases,
        advanceTrialPhase,
        transitionToPhase,
      }}
    >
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  const context = useContext(AppContext)
  if (!context) {
    throw new Error('useApp must be used within an AppProvider')
  }
  return context
}
