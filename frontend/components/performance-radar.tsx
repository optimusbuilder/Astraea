"use client"

import { motion } from 'framer-motion'
import type { RadarScores } from '@/lib/types'

interface PerformanceRadarProps {
  scores: RadarScores
}

export function PerformanceRadar({ scores }: PerformanceRadarProps) {
  const categories = [
    { key: 'objections', label: 'Objections', angle: -90 },
    { key: 'examination', label: 'Examination', angle: -18 },
    { key: 'argumentation', label: 'Argumentation', angle: 54 },
    { key: 'procedure', label: 'Procedure', angle: 126 },
    { key: 'witnessControl', label: 'Control', angle: 198 },
  ]

  const size = 200
  const center = size / 2
  const maxRadius = size / 2 - 30

  // Calculate points for the score polygon
  const getPoint = (angle: number, value: number) => {
    const radians = (angle * Math.PI) / 180
    const radius = (value / 100) * maxRadius
    return {
      x: center + radius * Math.cos(radians),
      y: center + radius * Math.sin(radians),
    }
  }

  const scorePoints = categories.map(cat => 
    getPoint(cat.angle, scores[cat.key as keyof RadarScores])
  )
  
  const scorePath = scorePoints.map((p, i) => 
    `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`
  ).join(' ') + ' Z'

  return (
    <div className="flex justify-center">
      <svg width={size} height={size} className="overflow-visible">
        {/* Background circles */}
        {[20, 40, 60, 80, 100].map((level) => (
          <circle
            key={level}
            cx={center}
            cy={center}
            r={(level / 100) * maxRadius}
            fill="none"
            stroke="#E5E5E5"
            strokeWidth="1"
          />
        ))}

        {/* Axis lines and labels */}
        {categories.map((cat) => {
          const endPoint = getPoint(cat.angle, 100)
          const labelPoint = getPoint(cat.angle, 120)
          
          return (
            <g key={cat.key}>
              <line
                x1={center}
                y1={center}
                x2={endPoint.x}
                y2={endPoint.y}
                stroke="#E5E5E5"
                strokeWidth="1"
              />
              <text
                x={labelPoint.x}
                y={labelPoint.y}
                textAnchor="middle"
                dominantBaseline="middle"
                className="text-xs font-semibold fill-duo-navy"
              >
                {cat.label}
              </text>
            </g>
          )
        })}

        {/* Score polygon */}
        <motion.path
          d={scorePath}
          fill="rgba(28, 176, 246, 0.3)"
          stroke="#1CB0F6"
          strokeWidth="2"
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5, duration: 0.5 }}
          style={{ transformOrigin: `${center}px ${center}px` }}
        />

        {/* Score points */}
        {scorePoints.map((point, i) => (
          <motion.circle
            key={i}
            cx={point.x}
            cy={point.y}
            r="5"
            fill="#1CB0F6"
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.7 + i * 0.1 }}
          />
        ))}
      </svg>
    </div>
  )
}
