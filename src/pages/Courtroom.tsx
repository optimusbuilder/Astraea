import { useState } from 'react';
import { useSimulationStore } from '../store/useSimulationStore';
import { Mic, ArrowRight, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

import courtroomBg from '../assets/courtroom_bg.png';
import judgeSprite from '../assets/judge_sprite.png';
import counselSprite from '../assets/counsel_sprite.png';
import witnessSprite from '../assets/witness_sprite.png';

export default function Courtroom() {
  const { trialState, setScreen, setCurrentSpeaker, addMessage } = useSimulationStore();
  const [isRecording, setIsRecording] = useState(false);
  const [showHint, setShowHint] = useState(true);

  const handleSimulateSpeaking = (role: 'judge' | 'witness' | 'opposing_counsel') => {
    setCurrentSpeaker(role);
    addMessage({
      speaker: role,
      text: `(Simulated dialogue from ${role}...)`,
      timestamp: new Date().toLocaleTimeString(),
    });
  };

  const handleEndSession = () => {
    setScreen('debrief');
  };

  return (
    <div className="h-screen bg-black text-white flex flex-col relative overflow-hidden font-sans">
      {/* Background Layer with blur to focus on characters */}
      <div 
        className="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat opacity-40 blur-sm scale-105"
        style={{ backgroundImage: `url(${courtroomBg})` }}
      />

      {/* Agents Area - Framer Motion panned container */}
      <motion.div 
        className="flex-1 flex justify-center items-end pb-48 gap-32 relative z-10"
        animate={{
          x: trialState.currentSpeaker === 'witness' ? -300 : trialState.currentSpeaker === 'opposing_counsel' ? 300 : 0,
          scale: trialState.currentSpeaker === 'judge' ? 1.05 : 1
        }}
        transition={{ type: "spring", stiffness: 80, damping: 20 }}
      >
        {/* Opposing Counsel */}
        <div className={`relative flex flex-col items-center transition-all duration-700 ${trialState.currentSpeaker === 'opposing_counsel' ? 'opacity-100 scale-110 z-20' : 'opacity-40 scale-90 z-0'}`}>
          {/* Spotlight Effect */}
          {trialState.currentSpeaker === 'opposing_counsel' && (
            <div className="absolute inset-0 bg-blue-500/20 blur-3xl rounded-full scale-150 -z-10" />
          )}
          <img src={counselSprite} alt="Opposing Counsel" className="w-[400px] object-contain drop-shadow-2xl" />
          <div className="absolute -bottom-6 bg-black/60 backdrop-blur-md px-6 py-2 border border-white/10 rounded-full font-medium text-sm text-blue-200 uppercase tracking-widest shadow-xl">
            Opposing Counsel
          </div>
        </div>

        {/* Judge */}
        <div className={`relative flex flex-col items-center -translate-y-24 transition-all duration-700 ${trialState.currentSpeaker === 'judge' ? 'opacity-100 scale-110 z-20' : 'opacity-50 scale-95 z-0'}`}>
          {trialState.currentSpeaker === 'judge' && (
            <div className="absolute top-1/4 inset-x-0 h-1/2 bg-amber-500/20 blur-3xl rounded-full scale-150 -z-10" />
          )}
          <img src={judgeSprite} alt="Judge" className="w-[500px] object-contain drop-shadow-2xl" />
          <div className="absolute bottom-12 bg-black/80 backdrop-blur-md px-8 py-3 border border-amber-500/30 rounded-full font-serif text-amber-500 tracking-widest shadow-[0_0_20px_rgba(245,158,11,0.2)]">
            HON. JUDGE
          </div>
        </div>

        {/* Witness */}
        <div className={`relative flex flex-col items-center transition-all duration-700 ${trialState.currentSpeaker === 'witness' ? 'opacity-100 scale-110 z-20' : 'opacity-40 scale-90 z-0'}`}>
          {trialState.currentSpeaker === 'witness' && (
            <div className="absolute inset-0 bg-emerald-500/10 blur-3xl rounded-full scale-150 -z-10" />
          )}
          <img src={witnessSprite} alt="Witness" className="w-[400px] object-contain drop-shadow-2xl translate-y-8" />
          <div className="absolute -bottom-6 bg-black/60 backdrop-blur-md px-6 py-2 border border-white/10 rounded-full font-medium text-sm text-emerald-200 uppercase tracking-widest shadow-xl">
            Witness Stand
          </div>
        </div>
      </motion.div>

      {/* Glassmorphism HUD Overlay */}
      <div className="absolute bottom-0 w-full h-72 bg-black/40 backdrop-blur-2xl border-t border-white/10 z-30 flex">
        
        {/* Transcript Panel */}
        <div className="flex-1 p-8 overflow-y-auto font-mono text-sm space-y-4 relative">
          <div className="sticky top-0 bg-gradient-to-b from-black/80 to-transparent pb-4 z-10">
            <span className="text-white/50 text-xs tracking-[0.2em] font-bold">LIVE TRANSCRIPT</span>
          </div>
          
          <div className="space-y-4 pb-8">
            {trialState.transcript.map((msg) => (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                key={msg.id} 
                className={`flex gap-4 ${msg.speaker === 'student' ? 'text-blue-300' : msg.speaker === 'system_hint' ? 'text-amber-400' : 'text-white/80'}`}
              >
                <span className="opacity-40 shrink-0">[{msg.timestamp}]</span>
                <span className="font-bold w-36 uppercase shrink-0 text-right">{msg.speaker}</span>
                <span className="pl-4 border-l border-white/10">{msg.text}</span>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Central Controls */}
        <div className="w-[400px] border-l border-r border-white/10 flex flex-col items-center justify-center p-8 bg-black/20">
          <div className="relative">
            {/* Ripple effect when recording */}
            {isRecording && (
              <motion.div 
                animate={{ scale: [1, 1.5], opacity: [0.5, 0] }}
                transition={{ repeat: Infinity, duration: 1.5 }}
                className="absolute inset-0 bg-red-500 rounded-full blur-md"
              />
            )}
            
            <button 
              onMouseDown={() => setIsRecording(true)}
              onMouseUp={() => {
                setIsRecording(false);
                addMessage({ speaker: 'student', text: 'Objection, hearsay.', timestamp: new Date().toLocaleTimeString() });
                setCurrentSpeaker('student');
              }}
              className={`relative z-10 w-28 h-28 rounded-full flex items-center justify-center transition-all duration-300 ${
                isRecording 
                  ? 'bg-red-500 scale-95 shadow-[0_0_40px_rgba(239,68,68,0.6)] border-2 border-red-300' 
                  : 'bg-white/10 hover:bg-white/20 border border-white/20 backdrop-blur-lg'
              }`}
            >
              <Mic size={40} className={isRecording ? 'text-white' : 'text-white/50'} />
            </button>
          </div>
          
          <div className="mt-6 flex items-center gap-2">
            {isRecording && <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />}
            <p className={`font-mono text-xs uppercase tracking-[0.2em] ${isRecording ? 'text-red-400 font-bold' : 'text-white/40'}`}>
              {isRecording ? 'Listening...' : 'Hold to Speak'}
            </p>
          </div>
        </div>

        {/* Actions & Hints Panel */}
        <div className="flex-1 p-8 flex flex-col justify-between bg-gradient-to-l from-black/40 to-transparent relative overflow-hidden">
          
          {/* Earpiece Hint Card */}
          <AnimatePresence>
            {showHint && (
              <motion.div 
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 50 }}
                className="bg-amber-500/10 border border-amber-500/30 backdrop-blur-xl rounded-xl p-4 shadow-[0_0_30px_rgba(245,158,11,0.1)]"
              >
                <div className="flex justify-between items-start mb-2">
                  <span className="text-amber-500 text-xs font-bold tracking-widest uppercase flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" /> Earpiece Hint
                  </span>
                  <button onClick={() => setShowHint(false)} className="text-amber-500/50 hover:text-amber-500">
                    <X size={16} />
                  </button>
                </div>
                <p className="text-amber-100/90 text-sm font-medium">Witness contradicted prior statement — impeach under FRE 613</p>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex flex-col gap-4 mt-auto">
            <div className="flex flex-wrap gap-2 justify-end opacity-30 hover:opacity-100 transition-opacity">
              <button onClick={() => handleSimulateSpeaking('judge')} className="px-3 py-1.5 bg-white/5 border border-white/10 rounded text-xs text-white/70 hover:bg-white/10">Sim Judge</button>
              <button onClick={() => handleSimulateSpeaking('witness')} className="px-3 py-1.5 bg-white/5 border border-white/10 rounded text-xs text-white/70 hover:bg-white/10">Sim Witness</button>
              <button onClick={() => handleSimulateSpeaking('opposing_counsel')} className="px-3 py-1.5 bg-white/5 border border-white/10 rounded text-xs text-white/70 hover:bg-white/10">Sim Counsel</button>
            </div>
            
            <button 
              onClick={handleEndSession}
              className="self-end bg-white/90 text-black px-8 py-4 rounded-lg font-bold flex items-center gap-2 hover:bg-white transition-all shadow-[0_0_20px_rgba(255,255,255,0.2)]"
            >
              End Session <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
