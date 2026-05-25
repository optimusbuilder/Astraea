"use client"

import { useState, useCallback, useRef, useEffect } from 'react'
import type { Character } from '@/lib/types'
import { speakAgentLine, stopCourtroomSpeech, primeSpeechVoices, type AgentSpeaker } from '@/lib/courtroom-tts'

interface UseAudioOptions {
  onSpeechEnd?: () => void
  onRecognitionResult?: (text: string) => void
  onRecognitionEnd?: (finalText: string) => void
}

function characterToSpeaker(character?: Character): AgentSpeaker {
  if (!character) return 'WITNESS'
  switch (character.role) {
    case 'judge': return 'JUDGE'
    case 'opposing': return 'OPPOSING'
    default: return 'WITNESS'
  }
}

export function useCourtroomAudio(options: UseAudioOptions = {}) {
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [currentSpeaker, setCurrentSpeaker] = useState<Character | null>(null)

  const recognitionRef = useRef<SpeechRecognition | null>(null)
  const speakingRef = useRef(false)
  const lastRecognizedRef = useRef('')

  // Stable refs for callbacks so effects don't re-fire on every render
  const onSpeechEndRef = useRef(options.onSpeechEnd)
  const onRecognitionResultRef = useRef(options.onRecognitionResult)
  const onRecognitionEndRef = useRef(options.onRecognitionEnd)
  useEffect(() => { onSpeechEndRef.current = options.onSpeechEnd }, [options.onSpeechEnd])
  useEffect(() => { onRecognitionResultRef.current = options.onRecognitionResult }, [options.onRecognitionResult])
  useEffect(() => { onRecognitionEndRef.current = options.onRecognitionEnd }, [options.onRecognitionEnd])

  useEffect(() => {
    primeSpeechVoices()
  }, [])

  // Initialize speech recognition ONCE
  useEffect(() => {
    if (typeof window === 'undefined') return

    const SR = (window as unknown as Record<string, unknown>).webkitSpeechRecognition ??
               (window as unknown as Record<string, unknown>).SpeechRecognition
    if (!SR) return

    const recognition = new (SR as new () => SpeechRecognition)()
    recognition.continuous = false
    recognition.interimResults = true
    recognition.lang = 'en-US'

    recognition.onresult = (event) => {
      let finalText = ''
      let interimText = ''
      for (let i = 0; i < event.results.length; i++) {
        const result = event.results[i]
        if (result.isFinal) {
          finalText += result[0].transcript
        } else {
          interimText += result[0].transcript
        }
      }
      const text = finalText || interimText
      lastRecognizedRef.current = text
      onRecognitionResultRef.current?.(text)
    }

    recognition.onerror = () => {
      setIsListening(false)
    }

    recognition.onend = () => {
      setIsListening(false)
      const text = lastRecognizedRef.current
      onRecognitionEndRef.current?.(text)
    }

    recognitionRef.current = recognition

    return () => {
      recognition.abort()
    }
  }, [])

  const speak = useCallback((text: string, character?: Character) => {
    if (typeof window === 'undefined') return
    if (speakingRef.current) {
      stopCourtroomSpeech()
    }

    const speaker = characterToSpeaker(character)
    setIsSpeaking(true)
    setCurrentSpeaker(character ?? null)
    speakingRef.current = true

    speakAgentLine(speaker, text, { enabled: true })
      .then(() => {
        speakingRef.current = false
        setIsSpeaking(false)
        setCurrentSpeaker(null)
        onSpeechEndRef.current?.()
      })
      .catch(() => {
        speakingRef.current = false
        setIsSpeaking(false)
        setCurrentSpeaker(null)
      })
  }, [])

  const stopSpeaking = useCallback(() => {
    stopCourtroomSpeech()
    speakingRef.current = false
    setIsSpeaking(false)
    setCurrentSpeaker(null)
  }, [])

  const startListening = useCallback(() => {
    if (!recognitionRef.current) return
    stopSpeaking()
    lastRecognizedRef.current = ''

    try {
      recognitionRef.current.start()
      setIsListening(true)
    } catch {
      // Already listening
    }
  }, [stopSpeaking])

  const stopListening = useCallback(() => {
    if (!recognitionRef.current) return

    try {
      recognitionRef.current.stop()
      setIsListening(false)
    } catch {
      // Not listening
    }
  }, [])

  return {
    isSpeaking,
    isListening,
    currentSpeaker,
    speak,
    stopSpeaking,
    startListening,
    stopListening,
  }
}
