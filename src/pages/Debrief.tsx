import { useSimulationStore } from '../store/useSimulationStore';
import { FileDown, Share2, RefreshCw } from 'lucide-react';

export default function Debrief() {
  const { trialState, resetSimulation } = useSimulationStore();

  const handleNextCase = () => {
    resetSimulation();
  };

  return (
    <div className="min-h-screen bg-neutral-100 text-neutral-900 p-8 font-sans">
      <div className="max-w-6xl mx-auto">
        <header className="mb-12 flex justify-between items-end border-b-2 border-neutral-300 pb-6">
          <div>
            <h1 className="text-4xl font-serif font-bold text-neutral-900 mb-2">Session Debrief</h1>
            <p className="text-neutral-600 font-medium">State of California v. Reynolds — Cross Examination</p>
          </div>
          <div className="flex gap-4">
            <button className="flex items-center gap-2 px-4 py-2 border border-neutral-300 rounded font-medium hover:bg-white bg-neutral-50 shadow-sm transition-colors">
              <Share2 size={16} /> Share Result
            </button>
            <button className="flex items-center gap-2 px-4 py-2 bg-neutral-900 text-white rounded font-medium hover:bg-neutral-800 shadow-sm transition-colors">
              <FileDown size={16} /> Export PDF
            </button>
          </div>
        </header>

        <div className="grid grid-cols-3 gap-8">
          <div className="col-span-2 bg-white border border-neutral-200 shadow-xl rounded-lg overflow-hidden flex flex-col">
            <div className="bg-neutral-900 text-white px-6 py-4 font-mono text-sm tracking-widest border-b border-neutral-800">
              ANNOTATED TRANSCRIPT
            </div>
            <div className="p-8 space-y-8 font-mono text-sm overflow-y-auto max-h-[600px]">
              
              {/* Mock Annotated Item 1 */}
              <div className="relative pl-6 border-l-4 border-red-500">
                <div className="text-neutral-800 font-bold mb-1">[2:14] STUDENT: "Isn't it true you were at the scene?"</div>
                <div className="text-red-600 font-bold flex items-center gap-2 mb-2">
                  <span className="inline-block w-4 h-4 bg-red-500 rounded-full text-white text-xs flex items-center justify-center">!</span>
                  Leading question on direct examination
                </div>
                <div className="bg-neutral-50 p-4 rounded text-neutral-600 border border-neutral-200 space-y-2">
                  <p><strong className="text-neutral-800">Rule:</strong> FRE 611(c) — Counsel should not lead own witness</p>
                  <p><strong className="text-neutral-800">Better phrasing:</strong> "Where were you at 9pm that evening?"</p>
                </div>
              </div>

              {/* Mock Annotated Item 2 */}
              <div className="relative pl-6 border-l-4 border-emerald-500">
                <div className="text-neutral-800 font-bold mb-1">[7:01] STUDENT: "Objection — hearsay"</div>
                <div className="text-emerald-600 font-bold flex items-center gap-2 mb-2">
                  <span className="inline-block w-4 h-4 bg-emerald-500 rounded-full text-white text-xs flex items-center justify-center">✓</span>
                  SUSTAINED — Correct application of FRE 802
                </div>
                <div className="bg-neutral-50 p-4 rounded text-neutral-600 border border-neutral-200">
                  <p>Well-timed. Strong instinct.</p>
                </div>
              </div>

              {/* Transcript from state if any */}
              {trialState.transcript.length > 0 && (
                <div className="mt-8 pt-8 border-t border-neutral-200">
                  <div className="text-neutral-400 mb-4 font-sans text-xs uppercase tracking-widest font-bold">Raw Log</div>
                  {trialState.transcript.map(msg => (
                    <div key={msg.id} className="mb-2">
                      <span className="opacity-50">[{msg.timestamp}]</span> <span className="font-bold">{msg.speaker}:</span> {msg.text}
                    </div>
                  ))}
                </div>
              )}

            </div>
          </div>

          <div className="col-span-1 space-y-6">
            <div className="bg-white border border-neutral-200 shadow-lg rounded-lg p-8 text-center relative overflow-hidden">
              <div className="text-neutral-500 font-mono text-sm tracking-widest mb-6">OVERALL SCORE</div>
              
              <div className="w-48 h-48 mx-auto relative flex items-center justify-center">
                <svg className="absolute inset-0 w-full h-full transform -rotate-90">
                  <circle cx="96" cy="96" r="88" className="stroke-neutral-100" strokeWidth="16" fill="none" />
                  <circle cx="96" cy="96" r="88" className="stroke-neutral-900" strokeWidth="16" fill="none" strokeDasharray="552.92" strokeDashoffset="143.75" strokeLinecap="round" />
                </svg>
                <div className="flex flex-col items-center">
                  <span className="text-6xl font-bold text-neutral-900 tracking-tighter">74</span>
                  <span className="text-neutral-400 text-sm font-bold">/ 100</span>
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-neutral-100 text-left space-y-3">
                <div className="flex justify-between">
                  <span className="text-neutral-500">Rank</span>
                  <span className="font-bold text-neutral-900">Junior Associate</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">Strongest</span>
                  <span className="font-bold text-emerald-600">Objection timing</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">Weakest</span>
                  <span className="font-bold text-red-600">Impeachment</span>
                </div>
              </div>
            </div>

            <button 
              onClick={handleNextCase}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white p-4 rounded-lg font-bold flex items-center justify-center gap-2 shadow-lg transition-colors"
            >
              <RefreshCw size={18} />
              Start Recommended Drill
            </button>
            <p className="text-center text-sm text-neutral-500 font-medium">Drill: Deposition Mode — Hostile Witness</p>
          </div>
        </div>
      </div>
    </div>
  );
}
