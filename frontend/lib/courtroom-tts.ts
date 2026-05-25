"use client"

export type AgentSpeaker = "JUDGE" | "WITNESS" | "OPPOSING"

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"

/** Track the current audio so we can cancel it */
let currentAudio: HTMLAudioElement | null = null
let currentObjectUrl: string | null = null

/** Whether the backend has ElevenLabs configured (cached after first check) */
let _elevenLabsAvailable: boolean | null = null

async function checkElevenLabs(): Promise<boolean> {
  if (_elevenLabsAvailable !== null) return _elevenLabsAvailable
  try {
    const res = await fetch(`${API_URL}/api/health`)
    const data = await res.json()
    _elevenLabsAvailable = data.elevenLabsConfigured === true
  } catch {
    _elevenLabsAvailable = false
  }
  return _elevenLabsAvailable
}

export function stopCourtroomSpeech(): void {
  if (typeof window === "undefined") return
  // Stop ElevenLabs audio
  if (currentAudio) {
    currentAudio.pause()
    currentAudio.currentTime = 0
    currentAudio = null
  }
  if (currentObjectUrl) {
    URL.revokeObjectURL(currentObjectUrl)
    currentObjectUrl = null
  }
  // Also stop browser synth as fallback
  window.speechSynthesis.cancel()
}

/**
 * Speak a courtroom agent's line.
 * Uses ElevenLabs via the backend /api/tts endpoint for high-quality voices.
 * Falls back to browser Speech Synthesis if ElevenLabs is unavailable.
 */
export async function speakAgentLine(
  speaker: AgentSpeaker,
  text: string,
  options?: { enabled?: boolean }
): Promise<void> {
  if (options?.enabled === false) return
  if (typeof window === "undefined") return
  const clean = text.trim()
  if (!clean) return

  // Stop any current speech
  stopCourtroomSpeech()

  const useElevenLabs = await checkElevenLabs()
  if (useElevenLabs) {
    try {
      await speakWithElevenLabs(speaker, clean)
      return
    } catch (err) {
      console.warn("[TTS] ElevenLabs failed, falling back to browser:", err)
    }
  }

  // Fallback: browser Speech Synthesis
  await speakWithBrowserSynth(speaker, clean)
}

async function speakWithElevenLabs(speaker: AgentSpeaker, text: string): Promise<void> {
  const response = await fetch(`${API_URL}/api/tts`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ speaker, text }),
  })

  if (!response.ok) {
    throw new Error(`TTS API returned ${response.status}`)
  }

  const blob = await response.blob()
  const url = URL.createObjectURL(blob)
  currentObjectUrl = url

  return new Promise<void>((resolve, reject) => {
    const audio = new Audio(url)
    currentAudio = audio
    audio.onended = () => {
      currentAudio = null
      URL.revokeObjectURL(url)
      currentObjectUrl = null
      resolve()
    }
    audio.onerror = (e) => {
      currentAudio = null
      URL.revokeObjectURL(url)
      currentObjectUrl = null
      reject(e)
    }
    audio.play().catch(reject)
  })
}

function speakWithBrowserSynth(speaker: AgentSpeaker, text: string): Promise<void> {
  return new Promise<void>((resolve) => {
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = "en-US"

    if (speaker === "JUDGE") {
      u.rate = 0.88
      u.pitch = 0.92
    } else if (speaker === "OPPOSING") {
      u.rate = 1.02
      u.pitch = 1.0
    } else {
      u.rate = 1.05
      u.pitch = 1.08
    }

    const voices = window.speechSynthesis.getVoices()
    const pick =
      speaker === "JUDGE"
        ? (n: string) => /Samantha|Daniel|Google US English|Karen/i.test(n)
        : speaker === "OPPOSING"
          ? (n: string) => /Alex|Tom|Fred|Google US English/i.test(n)
          : (n: string) => /Victoria|Moira|Google UK English Female|Samantha/i.test(n)

    const voice =
      voices.find((v) => pick(v.name)) ??
      voices.find((v) => v.lang.toLowerCase().startsWith("en"))
    if (voice) u.voice = voice

    u.onend = () => resolve()
    u.onerror = () => resolve()

    window.speechSynthesis.speak(u)
  })
}

export function primeSpeechVoices(): void {
  if (typeof window === "undefined") return
  // Prime browser synth voices as fallback
  window.speechSynthesis.getVoices()
  window.speechSynthesis.onvoiceschanged = () => {
    window.speechSynthesis.getVoices()
  }
  // Eagerly check ElevenLabs availability
  void checkElevenLabs()
}
