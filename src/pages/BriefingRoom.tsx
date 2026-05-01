import { useSimulationStore } from '../store/useSimulationStore';
import { FileText, Users, Clock, Play } from 'lucide-react';

export default function BriefingRoom() {
  const setScreen = useSimulationStore((state) => state.setScreen);

  return (
    <div className="min-h-screen bg-neutral-900 text-neutral-100 p-8 flex flex-col items-center">
      <div className="max-w-5xl w-full">
        <header className="mb-12 border-b border-neutral-800 pb-6 flex justify-between items-end">
          <div>
            <h1 className="text-4xl font-serif text-white mb-2">Case Briefing Room</h1>
            <p className="text-neutral-400">State of California v. Reynolds</p>
          </div>
          <div className="flex items-center text-amber-500 gap-2">
            <Clock size={20} />
            <span className="font-mono text-lg">T-MINUS 05:00</span>
          </div>
        </header>

        <div className="grid grid-cols-3 gap-8">
          <div className="col-span-2 space-y-6">
            <div className="bg-neutral-800 border border-neutral-700 rounded-lg p-8 shadow-2xl relative">
              <div className="absolute top-0 right-0 p-4 opacity-20">
                <FileText size={100} />
              </div>
              <h2 className="text-2xl font-serif mb-6 text-white border-b border-neutral-700 pb-2">Case File #2026-CR-042</h2>
              <div className="space-y-4 text-neutral-300 leading-relaxed max-w-2xl">
                <p><strong>Practice Area:</strong> Criminal Defense</p>
                <p><strong>Difficulty:</strong> Level 3 / 5</p>
                <p><strong>Summary:</strong> The defendant, Marcus Reynolds, is charged with commercial burglary. The prosecution alleges Reynolds broke into a warehouse on the night of March 14th. The primary witness is a security guard, David Miller, whose testimony contains several inconsistencies regarding lighting conditions and line of sight.</p>
                <p className="pt-4 text-amber-400 font-semibold border-t border-neutral-700 mt-6">
                  Your Objective: Establish reasonable doubt by impeaching the key witness on cross-examination.
                </p>
              </div>
            </div>
            
            <div className="flex justify-end mt-8">
              <button 
                onClick={() => setScreen('courtroom')}
                className="bg-neutral-100 hover:bg-white text-neutral-900 px-8 py-4 rounded font-bold text-lg flex items-center gap-2 transition-transform hover:scale-105 active:scale-95"
              >
                <Play size={20} />
                Enter Courtroom
              </button>
            </div>
          </div>

          <div className="col-span-1 space-y-6">
            <div className="bg-neutral-800/50 border border-neutral-700/50 rounded-lg p-6">
              <div className="flex items-center gap-3 mb-4">
                <Users className="text-neutral-400" />
                <h3 className="text-xl font-medium text-white">Witness Profiles</h3>
              </div>
              
              <div className="space-y-4">
                <div className="bg-neutral-800 p-4 rounded border border-neutral-700">
                  <h4 className="font-semibold text-white">David Miller</h4>
                  <p className="text-sm text-neutral-400">Role: Prosecution Witness</p>
                  <p className="text-sm text-neutral-400">Occupation: Security Guard</p>
                </div>
                <div className="bg-neutral-800 p-4 rounded border border-neutral-700">
                  <h4 className="font-semibold text-white">Det. Sarah Chen</h4>
                  <p className="text-sm text-neutral-400">Role: Arresting Officer</p>
                  <p className="text-sm text-neutral-400">Occupation: Police Detective</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
