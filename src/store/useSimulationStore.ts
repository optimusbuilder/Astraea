import { create } from 'zustand';

export type SpeakerRole = 'student' | 'judge' | 'witness' | 'opposing_counsel' | 'system_hint';
export type Screen = 'briefing' | 'courtroom' | 'debrief';

export interface Message {
  id: string;
  speaker: SpeakerRole;
  text: string;
  timestamp: string;
}

export interface Opportunity {
  timestamp: string;
  type: string;
  rule: string;
  description: string;
}

export interface TrialState {
  sessionId: string;
  transcript: Message[];
  currentSpeaker: SpeakerRole;
  activeWitnessId: string | null;
  pendingObjection: boolean;
  missedOpportunities: Opportunity[];
  runningScore: number;
}

interface SimulationStore {
  currentScreen: Screen;
  trialState: TrialState;
  setScreen: (screen: Screen) => void;
  setCurrentSpeaker: (speaker: SpeakerRole) => void;
  addMessage: (message: Omit<Message, 'id'>) => void;
  resetSimulation: () => void;
}

const initialTrialState: TrialState = {
  sessionId: '',
  transcript: [],
  currentSpeaker: 'judge',
  activeWitnessId: null,
  pendingObjection: false,
  missedOpportunities: [],
  runningScore: 100,
};

export const useSimulationStore = create<SimulationStore>((set) => ({
  currentScreen: 'briefing',
  trialState: initialTrialState,
  
  setScreen: (screen) => set({ currentScreen: screen }),
  
  setCurrentSpeaker: (speaker) => set((state) => ({
    trialState: { ...state.trialState, currentSpeaker: speaker }
  })),

  addMessage: (message) => set((state) => ({
    trialState: {
      ...state.trialState,
      transcript: [
        ...state.trialState.transcript,
        { ...message, id: Math.random().toString(36).substr(2, 9) }
      ]
    }
  })),

  resetSimulation: () => set({
    currentScreen: 'briefing',
    trialState: { ...initialTrialState, sessionId: Math.random().toString(36).substr(2, 9) }
  })
}));
