"use client"

import { useState, useCallback, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Mic, MicOff, Volume2, VolumeX, Lightbulb, Hand, Send, Loader2, ArrowRight, Gavel, TrendingDown, TrendingUp, BookOpen } from 'lucide-react'
import { useApp } from '@/lib/app-context'
import { useCourtroomAudio } from '@/hooks/use-courtroom-audio'
import { ProgressBar } from '@/components/progress-bar'
import { HeartsDisplay } from '@/components/hearts-display'
import { XPCounter } from '@/components/xp-counter'
import { CourtroomCharacter } from '@/components/courtroom-character'
import { HintSheet } from '@/components/hint-sheet'
import { ObjectionOverlay } from '@/components/objection-overlay'
import { caseCharacters, defaultJudge, defaultOpposing, defaultBailiff } from '@/lib/mock-data'
import type { Message, Character, CharacterRole, TrialPhase } from '@/lib/types'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'

type CourtroomPhase = 'intro' | 'examination' | 'objection' | 'ruling' | 'recess' | 'closing'

const PHASE_LABELS: Record<TrialPhase, string> = {
  direct: 'Direct Examination',
  cross: 'Cross-Examination',
  redirect: 'Redirect Examination',
  closing: 'Closing Arguments',
}

const PHASE_COLORS: Record<TrialPhase, string> = {
  direct: 'bg-amber-100 text-amber-800 border-amber-300',
  cross: 'bg-duo-blue/10 text-duo-blue border-duo-blue/30',
  redirect: 'bg-purple-100 text-purple-800 border-purple-300',
  closing: 'bg-duo-green/10 text-duo-green border-duo-green/30',
}

const PHASE_DESCRIPTIONS: Record<TrialPhase, string> = {
  direct: 'The prosecution is questioning their witness. Watch carefully — you may object.',
  cross: 'Your turn. Question the witness to find inconsistencies and build your case.',
  redirect: 'The prosecution is rehabilitating their witness. You may object to improper questions.',
  closing: 'The trial is concluding.',
}

const introSequence = [
  "All rise. This court is now in session.",
  "The prosecution may call their first witness and proceed with direct examination.",
]

export function CourtroomScreen() {
  const {
    currentCase,
    transcript,
    addMessage,
    hearts,
    maxHearts,
    sessionXp,
    addXp,
    loseHeart,
    witnessComposure,
    setWitnessComposure,
    setScreen,
    setDebriefData,
    sendUserMessage,
    generateDebrief,
    chatPending,
    currentHint,
    voiceOutputEnabled,
    toggleVoiceOutput,
    trialPhase,
    advanceTrialPhase,
    transitionToPhase,
    phaseAutoAdvancing,
    lastRuling,
    runningScore,
    witnessComposure: ctxComposure,
  } = useApp()

  const [phase, setPhase] = useState<CourtroomPhase>('intro')
  const [activeSpeaker, setActiveSpeaker] = useState<CharacterRole | 'user' | null>(null)
  const [currentSpeechText, setCurrentSpeechText] = useState('')
  const [showHint, setShowHint] = useState(false)
  const [showExitDialog, setShowExitDialog] = useState(false)
  const [showObjection, setShowObjection] = useState(false)
  const [objectionRuling, setObjectionRuling] = useState<'sustained' | 'overruled' | undefined>()
  const [xpPopup, setXpPopup] = useState<{ amount: number; id: number } | null>(null)
  const [isUserTurn, setIsUserTurn] = useState(false)
  const [userTranscript, setUserTranscript] = useState('')
  const [textInput, setTextInput] = useState('')
  const [introIndex, setIntroIndex] = useState(0)
  const [turnCount, setTurnCount] = useState(0)
  const [showPhaseBanner, setShowPhaseBanner] = useState(false)
  const [phaseJustChanged, setPhaseJustChanged] = useState<TrialPhase | null>(null)
  const [objectionMode, setObjectionMode] = useState(false)
  const [objectionText, setObjectionText] = useState('')
  const [objectionListening, setObjectionListening] = useState(false)
  const [coachingCard, setCoachingCard] = useState<{
    scoreChange: number
    composureChange: number
    hint?: string
    rule?: string
    severity?: string
  } | null>(null)

  const introCompleteRef = useRef(false)
  const directAutoStartRef = useRef(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const speechQueueRef = useRef<Message[]>([])
  const speakingRef = useRef(false)

  const characters = currentCase?.id ? caseCharacters[currentCase.id] : null
  const judge = characters?.judge || defaultJudge
  const witness: Character = characters?.witness || {
    id: 'witness-default',
    name: currentCase?.witness.name || 'Witness',
    role: 'witness' as const,
    title: currentCase?.witness.role || 'Witness',
    avatar: '/characters/witness-officer.jpg',
  }
  const opposing = characters?.opposing || defaultOpposing
  const bailiff = characters?.bailiff || defaultBailiff

  const progress = Math.min((turnCount / 10) * 100, 100)
  const isObservationPhase = trialPhase === 'direct' || trialPhase === 'redirect'

  // Auto-scroll transcript
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [transcript])

  // Show hint when evaluator sends one
  useEffect(() => {
    if (currentHint) {
      setShowHint(true)
      const timer = setTimeout(() => setShowHint(false), 8000)
      return () => clearTimeout(timer)
    }
  }, [currentHint])

  // Show animated banner when trial phase changes
  const prevTrialPhase = useRef(trialPhase)
  useEffect(() => {
    if (prevTrialPhase.current !== trialPhase && phase !== 'intro') {
      setPhaseJustChanged(trialPhase)
      setShowPhaseBanner(true)

      if (trialPhase === 'cross') {
        setIsUserTurn(true)
      }

      const timer = setTimeout(() => {
        setShowPhaseBanner(false)
        setPhaseJustChanged(null)
      }, 3000)

      prevTrialPhase.current = trialPhase
      return () => clearTimeout(timer)
    }
    prevTrialPhase.current = trialPhase
  }, [trialPhase, phase])

  const playNextInQueue = useCallback((speakFn: (text: string, char?: Character) => void) => {
    const next = speechQueueRef.current.shift()
    if (next) {
      const role = next.speaker as CharacterRole
      const char = role === 'judge' ? judge : role === 'opposing' ? opposing : witness
      setActiveSpeaker(role)
      setCurrentSpeechText(next.text)
      speakFn(next.text, char)
    } else {
      setActiveSpeaker(null)
      setCurrentSpeechText('')
      if (trialPhase === 'cross') {
        setIsUserTurn(true)
      }
    }
  }, [judge, opposing, witness, trialPhase])

  const {
    isSpeaking,
    isListening,
    speak,
    stopSpeaking,
    startListening,
    stopListening,
  } = useCourtroomAudio({
    onSpeechEnd: () => {
      if (phase === 'intro' && introIndex < introSequence.length - 1) {
        setTimeout(() => setIntroIndex(prev => prev + 1), 500)
      } else if (phase === 'intro' && introIndex === introSequence.length - 1) {
        introCompleteRef.current = true
        setPhase('examination')
        setActiveSpeaker(null)
        setCurrentSpeechText('')
        if (trialPhase === 'cross') {
          setIsUserTurn(true)
        }
      } else if (phase === 'examination') {
        // Play next message in queue, or end the speech sequence
        playNextInQueue(speak)
      }
    },
    onRecognitionResult: (text) => {
      if (objectionMode) {
        setObjectionText(text)
      } else {
        setUserTranscript(text)
      }
    },
    onRecognitionEnd: (finalText) => {
      if (objectionMode) {
        setObjectionListening(false)
        if (finalText.trim()) {
          setObjectionText(finalText)
        }
      } else if (finalText.trim()) {
        handleUserQuestion(finalText)
      }
    },
  })

  // Keep speakingRef in sync for use in effects without causing re-triggers
  useEffect(() => { speakingRef.current = isSpeaking }, [isSpeaking])

  // Track score/composure changes for coaching card
  const prevScoreRef = useRef(runningScore)
  const prevComposureRef = useRef(ctxComposure)
  useEffect(() => {
    if (trialPhase !== 'cross' || phase !== 'examination') {
      prevScoreRef.current = runningScore
      prevComposureRef.current = ctxComposure
      return
    }

    const scoreDelta = runningScore - prevScoreRef.current
    const composureDelta = ctxComposure - prevComposureRef.current

    if (scoreDelta !== 0 || composureDelta !== 0) {
      setCoachingCard({
        scoreChange: scoreDelta,
        composureChange: composureDelta,
        hint: currentHint?.text,
        rule: currentHint?.rule,
        severity: currentHint?.severity,
      })

      const timer = setTimeout(() => setCoachingCard(null), 5000)
      prevScoreRef.current = runningScore
      prevComposureRef.current = ctxComposure
      return () => clearTimeout(timer)
    }

    prevScoreRef.current = runningScore
    prevComposureRef.current = ctxComposure
  }, [runningScore, ctxComposure, trialPhase, phase, currentHint])

  // Play intro — use a ref to prevent the same line from being spoken twice
  const introSpokenRef = useRef(-1)
  useEffect(() => {
    if (phase === 'intro' && !introCompleteRef.current && voiceOutputEnabled && introSpokenRef.current < introIndex) {
      const text = introSequence[introIndex]
      if (text) {
        introSpokenRef.current = introIndex
        setActiveSpeaker('judge')
        setCurrentSpeechText(text)
        speak(text, judge)
      }
    }
  }, [phase, introIndex, voiceOutputEnabled, speak, judge])

  // Auto-start direct examination after intro completes
  useEffect(() => {
    if (
      phase === 'examination' &&
      trialPhase === 'direct' &&
      !directAutoStartRef.current &&
      introCompleteRef.current &&
      !chatPending &&
      !phaseAutoAdvancing
    ) {
      directAutoStartRef.current = true
      setTimeout(() => {
        void advanceTrialPhase()
      }, 1500)
    }
  }, [phase, trialPhase, chatPending, phaseAutoAdvancing, advanceTrialPhase])

  const handleUserQuestion = useCallback(async (question: string) => {
    if (!question.trim() || chatPending) return

    setIsUserTurn(false)
    setUserTranscript('')
    setTextInput('')
    setTurnCount(prev => prev + 1)

    setActiveSpeaker('user')
    setCurrentSpeechText(question)

    await sendUserMessage(question)
  }, [chatPending, sendUserMessage])

  const lastSpokenIndexRef = useRef(0)

  /**
   * Queue new AI messages for sequential speech.
   * During direct/redirect: plays prosecution Q then witness A with distinct voices.
   * During cross: plays all agent responses in sequence.
   */
  const speakNewMessages = useCallback(() => {
    const newAiMessages = transcript
      .slice(lastSpokenIndexRef.current)
      .filter(m => m.speaker !== 'user')

    if (newAiMessages.length === 0) {
      setActiveSpeaker(null)
      setCurrentSpeechText('')
      if (trialPhase === 'cross') setIsUserTurn(true)
      return
    }

    lastSpokenIndexRef.current = transcript.length

    if (!voiceOutputEnabled) {
      const last = newAiMessages[newAiMessages.length - 1]
      setActiveSpeaker(last.speaker as CharacterRole)
      setCurrentSpeechText(last.text)
      setTimeout(() => {
        setActiveSpeaker(null)
        setCurrentSpeechText('')
        if (trialPhase === 'cross') setIsUserTurn(true)
      }, 3000)
      return
    }

    // Queue all messages — onSpeechEnd will play each one in turn
    speechQueueRef.current = newAiMessages.slice(1)
    const first = newAiMessages[0]
    const role = first.speaker as CharacterRole
    const char = role === 'judge' ? judge : role === 'opposing' ? opposing : witness
    setActiveSpeaker(role)
    setCurrentSpeechText(first.text)
    speak(first.text, char)
  }, [transcript, voiceOutputEnabled, speak, judge, opposing, witness, trialPhase])

  // Single unified trigger: watch transcript length changes during examination.
  // This handles BOTH the chatPending→false case and late-arriving witness answers.
  const prevTranscriptLen = useRef(transcript.length)
  useEffect(() => {
    if (phase !== 'examination') {
      prevTranscriptLen.current = transcript.length
      return
    }

    if (transcript.length <= prevTranscriptLen.current) {
      prevTranscriptLen.current = transcript.length
      return
    }

    const newMsgs = transcript
      .slice(prevTranscriptLen.current)
      .filter(m => m.speaker !== 'user')
    prevTranscriptLen.current = transcript.length

    if (newMsgs.length === 0) return

    if (speakingRef.current) {
      // Already speaking — queue for sequential playback
      speechQueueRef.current.push(...newMsgs)
    } else {
      // Not speaking — start playing
      speakNewMessages()
    }
  }, [transcript.length, phase, speakNewMessages])

  // Step 1: Open objection input mode — stop any speech and let the user type/speak their reason
  const handleObjectionStart = useCallback(() => {
    stopSpeaking()
    setObjectionMode(true)
    setObjectionText('')
    setIsUserTurn(false)
  }, [stopSpeaking])

  // Step 2: Submit the user's objection reason
  const handleObjectionSubmit = useCallback(async (reason: string) => {
    if (!reason.trim()) return

    setObjectionMode(false)
    setObjectionText('')
    setObjectionListening(false)
    setShowObjection(true)
    setObjectionRuling(undefined)
    setPhase('objection')

    const objectionMessage = `Objection — ${reason.trim()}`
    await sendUserMessage(objectionMessage)

    // Wait a tick for state to update with lastRuling from the backend
    await new Promise(r => setTimeout(r, 100))

    // The ruling comes from the backend's structured output (RAG-grounded)
    // Fall back to transcript parsing if structured data isn't available
    let sustained = false
    const freshTranscript = transcript
    const lastMsg = freshTranscript[freshTranscript.length - 1]

    if (lastRuling) {
      sustained = lastRuling.ruling === 'sustained'
    } else {
      sustained = lastMsg?.text?.toUpperCase().includes('SUSTAINED') ?? Math.random() > 0.4
    }

    setObjectionRuling(sustained ? 'sustained' : 'overruled')
    setPhase('ruling')

    if (sustained) {
      addXp(25)
      setXpPopup({ amount: 25, id: Date.now() })
    } else {
      loseHeart()
    }

    // Show the ruling detail (rule cited + feedback) for longer before dismissing
    const displayTime = lastRuling?.whatWouldWork ? 5000 : 3000
    setTimeout(() => {
      setShowObjection(false)
      setXpPopup(null)
      setPhase('examination')
      setActiveSpeaker(null)
      setCurrentSpeechText('')
      if (trialPhase === 'cross') {
        setIsUserTurn(true)
      }
    }, displayTime)
  }, [sendUserMessage, transcript, addXp, loseHeart, trialPhase, lastRuling])

  const handleObjectionCancel = useCallback(() => {
    setObjectionMode(false)
    setObjectionText('')
    setObjectionListening(false)
    if (trialPhase === 'cross') setIsUserTurn(true)
  }, [trialPhase])

  const handleContinueDirect = useCallback(() => {
    if (chatPending || phaseAutoAdvancing) return
    void advanceTrialPhase()
  }, [chatPending, phaseAutoAdvancing, advanceTrialPhase])

  const handleRestCase = useCallback(async () => {
    if (trialPhase === 'cross') {
      transitionToPhase('redirect')
    } else {
      setScreen('debrief')
      await generateDebrief()
    }
  }, [trialPhase, transitionToPhase, setScreen, generateDebrief])

  // Auto-start redirect examination when phase changes to redirect
  useEffect(() => {
    if (trialPhase === 'redirect' && phase === 'examination' && !chatPending && !phaseAutoAdvancing) {
      const timer = setTimeout(() => {
        void advanceTrialPhase()
      }, 2000)
      return () => clearTimeout(timer)
    }
  }, [trialPhase, phase, chatPending, phaseAutoAdvancing, advanceTrialPhase])

  const handleMicPress = () => {
    if (isListening) {
      // stopListening triggers recognition.stop() → onRecognitionEnd handles submission
      stopListening()
    } else {
      stopSpeaking()
      setUserTranscript('')
      startListening()
    }
  }

  const handleTextSend = () => {
    if (textInput.trim() && !chatPending) {
      handleUserQuestion(textInput.trim())
    }
  }

  const handleSkipIntro = () => {
    stopSpeaking()
    introCompleteRef.current = true
    setPhase('examination')
    setActiveSpeaker(null)
    setCurrentSpeechText('')
    if (trialPhase === 'cross') {
      setIsUserTurn(true)
    }
  }

  if (!currentCase) return null

  const hintText = currentHint?.text
    || (currentCase.witness.hiddenMotive
      ? `Hint: ${currentCase.witness.hiddenMotive}`
      : "Consider asking about inconsistencies in the witness's timeline.")

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-100 to-slate-200 flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-50 bg-white border-b-2 border-duo-border shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-3">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setShowExitDialog(true)}
              className="p-2 hover:bg-duo-gray rounded-full transition-colors"
            >
              <X size={24} className="text-muted-foreground" />
            </button>

            <div className="flex-1">
              <ProgressBar progress={progress} color="green" />
            </div>

            <HeartsDisplay hearts={hearts} maxHearts={maxHearts} />
            <XPCounter xp={sessionXp} size="sm" />

            <button
              onClick={toggleVoiceOutput}
              className="p-2 hover:bg-duo-gray rounded-full transition-colors"
            >
              {voiceOutputEnabled ? (
                <Volume2 size={20} className="text-duo-blue" />
              ) : (
                <VolumeX size={20} className="text-muted-foreground" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Courtroom Scene */}
      <main className="flex-1 flex flex-col max-w-4xl mx-auto w-full px-4 py-6">
        {/* Phase indicator */}
        <div className="text-center mb-4">
          <span className={`inline-flex items-center gap-2 px-4 py-1.5 font-bold text-sm rounded-full border transition-all ${
            phase === 'intro' ? 'bg-duo-blue/10 text-duo-blue border-duo-blue/30' : PHASE_COLORS[trialPhase]
          }`}>
            <Gavel size={14} />
            {phase === 'intro' ? 'Court in Session' : PHASE_LABELS[trialPhase]}
            {phase === 'objection' && ' — Objection Raised'}
            {phase === 'ruling' && ' — Judge Ruling'}
          </span>
          {phase !== 'intro' && (
            <p className="text-xs text-muted-foreground mt-1.5">
              {PHASE_DESCRIPTIONS[trialPhase]}
            </p>
          )}
        </div>

        {/* Phase transition banner */}
        <AnimatePresence>
          {showPhaseBanner && phaseJustChanged && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8, y: -20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.8, y: -20 }}
              className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50"
            >
              <motion.div
                initial={{ scale: 0.5 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0.5 }}
                className="bg-white rounded-3xl p-8 text-center shadow-2xl max-w-md mx-4"
              >
                <Gavel size={48} className="mx-auto mb-4 text-duo-blue" />
                <h2 className="text-2xl font-black text-duo-navy mb-2">
                  {PHASE_LABELS[phaseJustChanged]}
                </h2>
                <p className="text-muted-foreground text-sm">
                  {PHASE_DESCRIPTIONS[phaseJustChanged]}
                </p>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Judge */}
        <div className="flex justify-center mb-8">
          <CourtroomCharacter
            character={judge}
            isSpeaking={isSpeaking && activeSpeaker === 'judge'}
            isActive={activeSpeaker === 'judge'}
            size="lg"
            showSpeechBubble={activeSpeaker === 'judge'}
            speechText={activeSpeaker === 'judge' ? currentSpeechText : ''}
            position="center"
          />
        </div>

        {/* Middle Row */}
        <div className="flex justify-between items-start mb-8 px-4">
          <CourtroomCharacter
            character={opposing}
            isSpeaking={isSpeaking && activeSpeaker === 'opposing'}
            isActive={activeSpeaker === 'opposing' || (isObservationPhase && !chatPending)}
            size="md"
            showSpeechBubble={activeSpeaker === 'opposing'}
            speechText={activeSpeaker === 'opposing' ? currentSpeechText : ''}
            position="left"
          />

          <div className="flex-1 flex justify-center">
            <CourtroomCharacter
              character={witness}
              isSpeaking={isSpeaking && activeSpeaker === 'witness'}
              isActive={activeSpeaker === 'witness'}
              size="lg"
              showSpeechBubble={activeSpeaker === 'witness'}
              speechText={activeSpeaker === 'witness' ? currentSpeechText : ''}
              position="center"
              composure={witnessComposure}
            />
          </div>

          <CourtroomCharacter
            character={bailiff}
            size="sm"
            position="right"
          />
        </div>

        {/* Chat Transcript */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto mb-4 space-y-3 max-h-48 px-2"
        >
          {transcript.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.speaker === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                  msg.speaker === 'user'
                    ? 'bg-duo-green text-white rounded-br-sm'
                    : msg.speaker === 'judge'
                      ? 'bg-duo-blue/10 text-duo-navy border border-duo-blue/20 rounded-bl-sm'
                      : msg.speaker === 'opposing'
                        ? 'bg-duo-red/10 text-duo-navy border border-duo-red/20 rounded-bl-sm'
                        : 'bg-white text-duo-navy border border-duo-border rounded-bl-sm'
                }`}
              >
                {msg.speaker !== 'user' && (
                  <p className={`text-xs font-bold mb-1 ${
                    msg.speaker === 'judge' ? 'text-duo-blue'
                      : msg.speaker === 'opposing' ? 'text-duo-red'
                        : 'text-gray-500'
                  }`}>
                    {msg.speaker === 'judge' ? judge.name
                      : msg.speaker === 'opposing' ? opposing.name
                        : witness.name}
                  </p>
                )}
                <p className="leading-relaxed">{msg.text}</p>
              </div>
            </div>
          ))}
          {(chatPending || phaseAutoAdvancing) && (
            <div className="flex justify-start">
              <div className="bg-white border border-duo-border rounded-2xl rounded-bl-sm px-4 py-3">
                <Loader2 className="w-5 h-5 animate-spin text-duo-blue" />
              </div>
            </div>
          )}
        </div>

        {/* User Speech Display */}
        <AnimatePresence>
          {(isListening || userTranscript) && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="bg-duo-green/10 border-2 border-duo-green rounded-2xl p-4 mb-4"
            >
              <p className="text-duo-navy font-medium text-center">
                {userTranscript || (isListening ? "Listening..." : "")}
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Skip Intro */}
        {phase === 'intro' && (
          <div className="text-center mb-4">
            <button onClick={handleSkipIntro} className="text-duo-blue font-bold text-sm hover:underline">
              Skip Introduction
            </button>
          </div>
        )}

        {/* Actions + Input */}
        <div className="mt-auto space-y-4">
          {/* Direct/Redirect Observation Controls */}
          {isObservationPhase && phase === 'examination' && (
            <div className="flex justify-center gap-3 flex-wrap">
              <motion.button
                onClick={handleObjectionStart}
                disabled={chatPending || phaseAutoAdvancing || objectionMode}
                className="px-6 py-3 bg-duo-red text-white font-bold text-sm rounded-full hover:brightness-110 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shadow-md"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Hand size={16} />
                Objection!
              </motion.button>
              <motion.button
                onClick={handleContinueDirect}
                disabled={chatPending || phaseAutoAdvancing}
                className="px-6 py-3 bg-duo-green text-white font-bold text-sm rounded-full hover:brightness-110 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shadow-md"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                {phaseAutoAdvancing ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <ArrowRight size={16} />
                )}
                {phaseAutoAdvancing ? 'Listening...' : 'No Objection'}
              </motion.button>
            </div>
          )}

          {/* Cross-Examination Controls */}
          {trialPhase === 'cross' && phase === 'examination' && (
            <>
              <div className="flex justify-center gap-3 flex-wrap">
                <button
                  onClick={handleObjectionStart}
                  disabled={!isUserTurn || chatPending || objectionMode}
                  className="px-5 py-2.5 bg-duo-red text-white font-bold text-sm rounded-full hover:brightness-110 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shadow-md"
                >
                  <Hand size={16} />
                  Object!
                </button>
                <button
                  onClick={handleRestCase}
                  className="px-5 py-2.5 bg-duo-navy text-white font-bold text-sm rounded-full hover:brightness-110 transition-all flex items-center gap-2 shadow-md"
                >
                  No Further Questions
                </button>
              </div>

              {/* Text Input */}
              <div className="flex items-center gap-2 bg-white border-2 border-duo-border rounded-2xl px-4 py-2">
                {chatPending && (
                  <Loader2 className="w-4 h-4 text-duo-blue animate-spin flex-shrink-0" />
                )}
                <input
                  type="text"
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleTextSend()}
                  disabled={chatPending || !isUserTurn}
                  placeholder={
                    chatPending ? 'Waiting for response...'
                      : !isUserTurn ? 'Wait for your turn...'
                        : 'Type your question for the witness...'
                  }
                  className="flex-1 bg-transparent text-duo-navy text-sm focus:outline-none disabled:opacity-50 placeholder:text-gray-400"
                />
                <button
                  onClick={handleTextSend}
                  disabled={chatPending || !textInput.trim() || !isUserTurn}
                  className="p-2 text-duo-green hover:text-duo-green/80 transition-colors disabled:opacity-30"
                >
                  <Send size={18} />
                </button>
              </div>

              {/* Mic Button */}
              <div className="flex justify-center">
                <motion.button
                  onClick={handleMicPress}
                  disabled={!isUserTurn || chatPending}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className={`relative w-16 h-16 rounded-full flex items-center justify-center shadow-lg transition-all ${
                    isListening
                      ? 'bg-duo-red'
                      : isUserTurn && !chatPending
                        ? 'bg-duo-green hover:brightness-110'
                        : 'bg-gray-300 cursor-not-allowed'
                  }`}
                >
                  {isListening ? (
                    <>
                      <MicOff size={28} className="text-white" />
                      <motion.div
                        className="absolute inset-0 rounded-full border-4 border-duo-red"
                        animate={{ scale: [1, 1.3, 1], opacity: [1, 0, 1] }}
                        transition={{ duration: 1, repeat: Infinity }}
                      />
                    </>
                  ) : (
                    <Mic size={28} className="text-white" />
                  )}
                </motion.button>
              </div>

              <p className="text-center text-xs font-medium text-muted-foreground">
                {isListening ? "Tap to stop" : isUserTurn && !chatPending ? "Tap to speak" : ""}
              </p>
            </>
          )}
        </div>
      </main>

      {/* Post-Turn Coaching Card */}
      <AnimatePresence>
        {coachingCard && (
          <motion.div
            initial={{ opacity: 0, y: 60, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 60, scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[45] w-[90%] max-w-sm"
          >
            <div className="bg-white rounded-2xl shadow-xl border-2 border-duo-border p-4">
              <div className="flex items-center gap-3 mb-2">
                {/* Score change */}
                <div className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-bold ${
                  coachingCard.scoreChange > 0
                    ? 'bg-duo-green/10 text-duo-green'
                    : coachingCard.scoreChange < 0
                      ? 'bg-duo-red/10 text-duo-red'
                      : 'bg-gray-100 text-gray-500'
                }`}>
                  {coachingCard.scoreChange > 0 ? (
                    <TrendingUp size={12} />
                  ) : coachingCard.scoreChange < 0 ? (
                    <TrendingDown size={12} />
                  ) : null}
                  {coachingCard.scoreChange > 0 ? '+' : ''}{coachingCard.scoreChange} pts
                </div>

                {/* Composure change */}
                {coachingCard.composureChange !== 0 && (
                  <div className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-bold ${
                    coachingCard.composureChange < 0
                      ? 'bg-duo-gold/10 text-duo-gold'
                      : 'bg-gray-100 text-gray-500'
                  }`}>
                    {coachingCard.composureChange < 0 ? '🔥' : '😌'}
                    {coachingCard.composureChange < 0
                      ? `Witness shaken (${coachingCard.composureChange})`
                      : `Witness relaxed (+${coachingCard.composureChange})`
                    }
                  </div>
                )}
              </div>

              {/* Hint text */}
              {coachingCard.hint && (
                <div className="flex items-start gap-2">
                  <Lightbulb size={14} className={`flex-shrink-0 mt-0.5 ${
                    coachingCard.severity === 'critical' ? 'text-duo-red'
                      : coachingCard.severity === 'warning' ? 'text-duo-gold'
                        : 'text-duo-blue'
                  }`} />
                  <div>
                    <p className="text-sm text-duo-navy leading-snug">{coachingCard.hint}</p>
                    {coachingCard.rule && (
                      <span className="inline-flex items-center gap-1 mt-1 px-1.5 py-0.5 bg-duo-blue/10 rounded text-xs font-bold text-duo-blue">
                        <BookOpen size={10} />
                        {coachingCard.rule}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {!coachingCard.hint && coachingCard.scoreChange > 0 && (
                <p className="text-sm text-duo-green font-semibold">Good question — keep pressing.</p>
              )}
              {!coachingCard.hint && coachingCard.scoreChange === 0 && (
                <p className="text-sm text-muted-foreground">Neutral question. Try to find a pressure point.</p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Objection Input Panel */}
      <AnimatePresence>
        {objectionMode && (
          <motion.div
            initial={{ opacity: 0, y: 100 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 100 }}
            className="fixed bottom-0 left-0 right-0 z-[55] bg-white border-t-4 border-duo-red shadow-2xl rounded-t-3xl p-6"
          >
            <div className="max-w-lg mx-auto">
              <div className="flex items-center gap-2 mb-3">
                <Hand size={20} className="text-duo-red" />
                <h3 className="text-lg font-black text-duo-navy">State Your Objection</h3>
              </div>
              <p className="text-xs text-muted-foreground mb-4">
                What is the legal basis for your objection? (e.g. hearsay, leading question, relevance)
              </p>

              <div className="flex items-center gap-2 bg-duo-gray border-2 border-duo-border rounded-2xl px-4 py-2 mb-3">
                <input
                  type="text"
                  value={objectionText}
                  onChange={(e) => setObjectionText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && objectionText.trim()) {
                      handleObjectionSubmit(objectionText)
                    }
                  }}
                  placeholder="e.g. Hearsay — the witness is testifying to an out-of-court statement..."
                  className="flex-1 bg-transparent text-duo-navy text-sm focus:outline-none placeholder:text-gray-400"
                  autoFocus
                />
                <button
                  onClick={() => {
                    if (objectionText.trim()) handleObjectionSubmit(objectionText)
                  }}
                  disabled={!objectionText.trim()}
                  className="p-2 text-duo-red hover:text-duo-red/80 transition-colors disabled:opacity-30"
                >
                  <Send size={18} />
                </button>
              </div>

              <div className="flex justify-between items-center">
                <button
                  onClick={handleObjectionCancel}
                  className="px-4 py-2 text-sm font-bold text-muted-foreground hover:text-duo-navy transition-colors"
                >
                  Cancel
                </button>
                <motion.button
                  onClick={() => {
                    if (objectionListening) {
                      stopListening()
                      setObjectionListening(false)
                      if (objectionText.trim()) handleObjectionSubmit(objectionText)
                    } else {
                      stopSpeaking()
                      setObjectionText('')
                      setObjectionListening(true)
                      startListening()
                    }
                  }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className={`w-12 h-12 rounded-full flex items-center justify-center shadow-lg transition-all ${
                    objectionListening ? 'bg-duo-red' : 'bg-duo-green hover:brightness-110'
                  }`}
                >
                  {objectionListening ? <MicOff size={20} className="text-white" /> : <Mic size={20} className="text-white" />}
                </motion.button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Hint Button */}
      <motion.button
        className="fixed bottom-8 right-4 w-14 h-14 rounded-full bg-duo-gold shadow-lg flex items-center justify-center"
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setShowHint(true)}
      >
        <Lightbulb size={24} className="text-duo-navy" />
      </motion.button>

      {/* XP Popup */}
      <AnimatePresence>
        {xpPopup && (
          <motion.div
            className="fixed top-24 right-4 bg-duo-gold text-duo-navy font-black text-xl px-4 py-2 rounded-full shadow-lg"
            initial={{ opacity: 0, y: 20, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20 }}
          >
            +{xpPopup.amount} XP
          </motion.div>
        )}
      </AnimatePresence>

      <HintSheet visible={showHint} hint={hintText} onClose={() => setShowHint(false)} />
      <ObjectionOverlay visible={showObjection} ruling={objectionRuling} rulingDetail={lastRuling} onClose={() => setShowObjection(false)} />

      {/* Exit Dialog */}
      <AlertDialog open={showExitDialog} onOpenChange={setShowExitDialog}>
        <AlertDialogContent className="rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-duo-navy">Leave Trial?</AlertDialogTitle>
            <AlertDialogDescription>
              Your progress will be lost if you leave now. Are you sure?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col sm:flex-row gap-2">
            <AlertDialogCancel className="rounded-xl">Keep Going</AlertDialogCancel>
            <AlertDialogAction onClick={() => setScreen('home')} className="bg-duo-red hover:bg-duo-red/90 rounded-xl">
              Leave Trial
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
