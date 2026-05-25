export type CharacterRole = 'judge' | 'witness' | 'opposing' | 'bailiff' | 'user'

export interface Character {
  id: string
  name: string
  role: CharacterRole
  title: string
  avatar: string
  voicePitch?: number
  voiceRate?: number
}

export interface CourtroomCharacters {
  judge: Character
  witness: Character
  opposing: Character
  bailiff?: Character
}

export interface CaseWitness {
  name: string
  role: string
  hiddenMotive: string
  publicStory?: string
  pressurePoints?: string[]
  priorStatements?: string[]
  avatar?: string
}

export interface Case {
  id: string
  title: string
  defendant: string
  charges: string[]
  witness: CaseWitness
  characters?: CourtroomCharacters
  summary: string
  policeReport?: string
  difficulty: 1 | 2 | 3
  completed?: boolean
  locked?: boolean
  category?: string
  generationSource?: 'llm' | 'fallback' | 'library'
  fallbackReason?: string
}

export interface Hint {
  type: 'missed_objection' | 'procedural_error' | 'impeachment_opportunity' | 'strategic_tip'
  text: string
  rule?: string
  severity: 'info' | 'warning' | 'critical'
}

export interface Message {
  id: string
  speaker: 'user' | 'witness' | 'judge' | 'opposing'
  text: string
  timestamp: Date
}

export interface TranscriptAnnotation {
  messageId: string
  transcriptIndex?: number
  type: 'good' | 'mistake' | 'missed'
  comment: string
  rule?: string
  suggestion?: string
}

export interface RadarScores {
  objections: number
  examination: number
  argumentation: number
  witnessControl: number
  procedure: number
}

export interface DebriefData {
  score: number
  rank: string
  duration: string
  summary: string
  xpEarned: number
  accuracy: number
  time: string
  heartsRemaining: number
  radarScores: RadarScores
  annotations: TranscriptAnnotation[]
  stats?: {
    objectionsCorrect: number
    objectionsTotal: number
    opportunitiesMissed: number
    strongestMomentIndex: number
  }
  recommendedDrill?: {
    name: string
    difficulty: string
  }
  recommendedCase?: Case
}

export interface RulingDetail {
  ruling: 'sustained' | 'overruled'
  ruleCited: string
  explanation: string
  whatWouldWork?: string | null
  retrievedRules?: string[]
}

export type Screen = 'home' | 'courtroom' | 'debrief'
export type Difficulty = 'Student' | 'Associate' | 'Partner'
export type TrialPhase = 'direct' | 'cross' | 'redirect' | 'closing'

export interface SpeakingState {
  characterId: string | null
  text: string
  isUserTurn: boolean
}

export interface CourtroomState {
  phase: 'intro' | 'examination' | 'objection' | 'ruling' | 'recess' | 'closing'
  activeSpeaker: CharacterRole | 'user' | null
  speakingText: string
  isListening: boolean
  isSpeaking: boolean
}
