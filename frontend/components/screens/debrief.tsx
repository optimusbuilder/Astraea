"use client"

import { motion } from "framer-motion"
import { useApp } from "@/lib/app-context"
import { CheckCircle, AlertTriangle, XCircle, Download, ArrowRight, Clock, Target, Award } from "lucide-react"
import { useEffect, useRef } from "react"

const performanceData = {
  score: 74,
  rank: "JUNIOR ASSOCIATE",
  caseName: "State v. Holloway",
  duration: "34:22",
  stats: {
    objections: { filed: 4, correct: 3 },
    opportunitiesMissed: 2,
    strongestMoment: "00:02:31"
  },
  radarScores: {
    objections: 75,
    examination: 82,
    argumentation: 68,
    witnessControl: 71,
    procedure: 65
  },
  nextDrill: {
    name: "Cross-Examination Intensive",
    difficulty: "ASSOCIATE"
  }
}

function ScoreDisplay() {
  return (
    <div className="text-center mb-8">
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5, type: "spring" }}
      >
        <p className="font-serif text-[120px] text-brass leading-none">
          {performanceData.score}
        </p>
        <p className="font-serif text-2xl text-aged-paper -mt-2">/ 100</p>
      </motion.div>
      
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="mt-6"
      >
        <div className="inline-block bg-surface-elevated px-8 py-3 border-2 border-brass rounded">
          <p className="font-serif text-xl text-parchment tracking-[0.2em]">
            {performanceData.rank}
          </p>
        </div>
      </motion.div>
      
      <div className="mt-4 flex items-center justify-center gap-6 text-aged-paper text-sm">
        <span>{performanceData.caseName}</span>
        <span className="flex items-center gap-1">
          <Clock className="w-4 h-4" />
          {performanceData.duration}
        </span>
      </div>
    </div>
  )
}

function AnnotatedTranscript() {
  const { state } = useApp()
  const scrollRef = useRef<HTMLDivElement>(null)
  
  const getAnnotationStyle = (type: string) => {
    switch (type) {
      case "correct":
        return {
          bg: "bg-success/10",
          border: "border-success",
          icon: CheckCircle,
          iconColor: "text-success-light"
        }
      case "warning":
        return {
          bg: "bg-amber/10",
          border: "border-amber",
          icon: AlertTriangle,
          iconColor: "text-amber"
        }
      case "missed":
        return {
          bg: "bg-crimson/10",
          border: "border-crimson",
          icon: XCircle,
          iconColor: "text-crimson-light"
        }
      default:
        return {
          bg: "bg-surface-elevated",
          border: "border-border",
          icon: CheckCircle,
          iconColor: "text-aged-paper"
        }
    }
  }
  
  const getSpeakerColor = (speaker: string) => {
    switch (speaker) {
      case "YOU": return "text-brass"
      case "JUDGE": return "text-parchment"
      case "WITNESS": return "text-aged-paper"
      case "OPPOSING": return "text-crimson-light"
      default: return "text-aged-paper"
    }
  }
  
  const getSpeakerName = (speaker: string) => {
    switch (speaker) {
      case "YOU": return "YOU"
      case "JUDGE": return "JUDGE OKAFOR"
      case "WITNESS": return "DET. TORRES"
      case "OPPOSING": return "ADA CHEN"
      default: return speaker
    }
  }
  
  return (
    <div className="bg-surface rounded-lg border border-border h-full flex flex-col">
      <div className="p-4 border-b border-border">
        <h3 className="font-serif text-lg text-parchment">Session Transcript</h3>
        <p className="text-aged-paper text-xs">Annotated with performance notes</p>
      </div>
      
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 space-y-4 transcript-scroll"
      >
        {state.transcript.map((entry, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.03 }}
          >
            <div className="flex gap-3 text-sm">
              <span className="text-aged-paper/50 font-mono text-xs w-14 flex-shrink-0 pt-0.5">
                {entry.timestamp}
              </span>
              <div className="flex-1">
                <span className={`font-medium ${getSpeakerColor(entry.speaker)}`}>
                  {getSpeakerName(entry.speaker)}
                </span>
                <p className="text-parchment/90 leading-relaxed mt-1">
                  {entry.text}
                </p>
                
                {entry.annotation && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.03 + 0.1 }}
                    className={`
                      mt-3 p-3 rounded border-l-4 
                      ${getAnnotationStyle(entry.annotation.type).bg}
                      ${getAnnotationStyle(entry.annotation.type).border}
                    `}
                  >
                    <div className="flex items-start gap-2">
                      {(() => {
                        const Icon = getAnnotationStyle(entry.annotation.type).icon
                        return <Icon className={`w-4 h-4 flex-shrink-0 mt-0.5 ${getAnnotationStyle(entry.annotation.type).iconColor}`} />
                      })()}
                      <div>
                        <p className="text-parchment font-medium text-sm">
                          {entry.annotation.title}
                        </p>
                        {entry.annotation.rule && (
                          <p className="text-brass text-xs mt-1">
                            {entry.annotation.rule}
                          </p>
                        )}
                        {entry.annotation.suggestion && (
                          <p className="text-aged-paper text-xs mt-2 font-serif italic leading-relaxed">
                            {entry.annotation.suggestion}
                          </p>
                        )}
                      </div>
                    </div>
                  </motion.div>
                )}
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  )
}

function RadarChart() {
  const scores = performanceData.radarScores
  const labels = Object.keys(scores)
  const values = Object.values(scores)
  
  // Calculate points on a pentagon
  const centerX = 150
  const centerY = 130
  const maxRadius = 100
  
  const getPoint = (index: number, value: number) => {
    const angle = (Math.PI * 2 * index) / 5 - Math.PI / 2
    const radius = (value / 100) * maxRadius
    return {
      x: centerX + radius * Math.cos(angle),
      y: centerY + radius * Math.sin(angle)
    }
  }
  
  const getLabelPoint = (index: number) => {
    const angle = (Math.PI * 2 * index) / 5 - Math.PI / 2
    const radius = maxRadius + 25
    return {
      x: centerX + radius * Math.cos(angle),
      y: centerY + radius * Math.sin(angle)
    }
  }
  
  // Generate polygon points
  const polygonPoints = values.map((v, i) => {
    const point = getPoint(i, v)
    return `${point.x},${point.y}`
  }).join(' ')
  
  // Grid lines
  const gridLevels = [20, 40, 60, 80, 100]
  
  return (
    <div className="bg-surface rounded-lg border border-border p-4">
      <h3 className="font-serif text-lg text-parchment mb-4">Performance Analysis</h3>
      
      <svg viewBox="0 0 300 280" className="w-full">
        {/* Grid lines */}
        {gridLevels.map((level) => (
          <polygon
            key={level}
            points={[0, 1, 2, 3, 4].map(i => {
              const point = getPoint(i, level)
              return `${point.x},${point.y}`
            }).join(' ')}
            fill="none"
            stroke="#2A2520"
            strokeWidth="1"
          />
        ))}
        
        {/* Axis lines */}
        {[0, 1, 2, 3, 4].map(i => {
          const point = getPoint(i, 100)
          return (
            <line
              key={i}
              x1={centerX}
              y1={centerY}
              x2={point.x}
              y2={point.y}
              stroke="#2A2520"
              strokeWidth="1"
            />
          )
        })}
        
        {/* Data polygon */}
        <motion.polygon
          points={polygonPoints}
          fill="rgba(201, 168, 76, 0.2)"
          stroke="#C9A84C"
          strokeWidth="2"
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5, duration: 0.5 }}
          style={{ transformOrigin: `${centerX}px ${centerY}px` }}
        />
        
        {/* Data points */}
        {values.map((v, i) => {
          const point = getPoint(i, v)
          return (
            <motion.circle
              key={i}
              cx={point.x}
              cy={point.y}
              r="4"
              fill="#C9A84C"
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.7 + i * 0.1 }}
            />
          )
        })}
        
        {/* Labels */}
        {labels.map((label, i) => {
          const point = getLabelPoint(i)
          return (
            <text
              key={i}
              x={point.x}
              y={point.y}
              textAnchor="middle"
              dominantBaseline="middle"
              className="fill-aged-paper text-xs uppercase"
              style={{ fontSize: '10px' }}
            >
              {label}
            </text>
          )
        })}
      </svg>
    </div>
  )
}

function StatCards() {
  const stats = performanceData.stats
  
  return (
    <div className="space-y-3">
      <div className="bg-surface rounded-lg border border-border p-4">
        <div className="flex items-center gap-3 mb-2">
          <Target className="w-5 h-5 text-brass" />
          <span className="text-aged-paper text-sm uppercase tracking-wider">Objections</span>
        </div>
        <p className="text-parchment text-2xl font-serif">
          {stats.objections.filed} filed, {stats.objections.correct} correct
        </p>
        <p className="text-success-light text-sm">
          {Math.round((stats.objections.correct / stats.objections.filed) * 100)}% accuracy
        </p>
      </div>
      
      <div className="bg-surface rounded-lg border border-border p-4">
        <div className="flex items-center gap-3 mb-2">
          <XCircle className="w-5 h-5 text-crimson" />
          <span className="text-aged-paper text-sm uppercase tracking-wider">Opportunities Missed</span>
        </div>
        <p className="text-parchment text-2xl font-serif">
          {stats.opportunitiesMissed}
        </p>
      </div>
      
      <div className="bg-surface rounded-lg border border-border p-4">
        <div className="flex items-center gap-3 mb-2">
          <Award className="w-5 h-5 text-success" />
          <span className="text-aged-paper text-sm uppercase tracking-wider">Strongest Moment</span>
        </div>
        <p className="text-parchment text-2xl font-serif font-mono">
          {stats.strongestMoment}
        </p>
        <p className="text-aged-paper text-sm">
          Non-responsive objection sustained
        </p>
      </div>
    </div>
  )
}

function NextDrillCard() {
  const { setScreen } = useApp()
  
  return (
    <div className="bg-surface-elevated rounded-lg border border-brass/30 p-4">
      <p className="text-aged-paper text-xs uppercase tracking-wider mb-2">
        Recommended Next Drill
      </p>
      <h4 className="font-serif text-lg text-parchment mb-2">
        {performanceData.nextDrill.name}
      </h4>
      <span className="text-xs px-2 py-1 bg-brass/20 text-brass rounded">
        {performanceData.nextDrill.difficulty}
      </span>
    </div>
  )
}

function ActionButtons() {
  const { setScreen } = useApp()
  
  return (
    <div className="flex gap-4">
      <button className="flex-1 py-4 bg-surface border border-border text-parchment flex items-center justify-center gap-2 rounded hover:border-brass transition-colors">
        <Download className="w-5 h-5" />
        <span className="uppercase tracking-wider text-sm">Export Report</span>
      </button>
      
      <motion.button
        onClick={() => setScreen("briefing")}
        className="flex-1 py-4 brass-embossed text-background flex items-center justify-center gap-2 rounded"
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
      >
        <span className="uppercase tracking-wider text-sm font-medium">Next Case</span>
        <ArrowRight className="w-5 h-5" />
      </motion.button>
    </div>
  )
}

export function DebriefScreen() {
  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto">
        {/* Score Display */}
        <ScoreDisplay />
        
        {/* Main Content */}
        <div className="flex gap-6 mb-6">
          {/* Left Column - Transcript (55%) */}
          <div className="w-[55%] h-[500px]">
            <AnnotatedTranscript />
          </div>
          
          {/* Right Column - Dashboard (45%) */}
          <div className="w-[45%] space-y-4">
            <RadarChart />
            <StatCards />
            <NextDrillCard />
          </div>
        </div>
        
        {/* Action Buttons */}
        <ActionButtons />
      </div>
    </div>
  )
}
