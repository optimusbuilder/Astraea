"use client"

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Zap, Target, Clock, Heart, Check, X, Lightbulb, ChevronRight, Loader2, AlertTriangle, BookOpen, Trophy, TrendingUp } from 'lucide-react'
import { useApp } from '@/lib/app-context'
import { DuoButton } from '@/components/duo-button'
import { CelebrationConfetti } from '@/components/celebration-confetti'
import { PerformanceRadar } from '@/components/performance-radar'
import type { TranscriptAnnotation } from '@/lib/types'

function LoadingState() {
  return (
    <div className="min-h-screen bg-duo-gray flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center"
      >
        <Loader2 className="w-12 h-12 text-duo-blue animate-spin mx-auto mb-6" />
        <p className="text-2xl font-black text-duo-navy mb-2">
          Analyzing Your Performance
        </p>
        <p className="text-muted-foreground text-sm">
          The grading agent is reviewing your transcript...
        </p>
      </motion.div>
    </div>
  )
}

export function DebriefScreen() {
  const { debriefData, debriefLoading, transcript, setScreen, resetSession, generateDebrief } = useApp()
  const [showConfetti, setShowConfetti] = useState(false)
  const [activeTab, setActiveTab] = useState<'overview' | 'missed' | 'transcript'>('overview')

  useEffect(() => {
    if (!debriefData && !debriefLoading && transcript.length > 0) {
      void generateDebrief()
    }
  }, [debriefData, debriefLoading, transcript.length, generateDebrief])

  useEffect(() => {
    if (debriefData) {
      setShowConfetti(true)
      const timer = setTimeout(() => setShowConfetti(false), 3000)
      return () => clearTimeout(timer)
    }
  }, [debriefData])

  if (debriefLoading || (!debriefData && transcript.length > 0)) {
    return <LoadingState />
  }

  if (!debriefData) {
    return (
      <div className="min-h-screen bg-duo-gray flex items-center justify-center">
        <div className="text-center">
          <p className="text-duo-navy text-lg font-bold mb-4">No session data yet</p>
          <DuoButton variant="primary" onClick={() => setScreen('home')}>
            Back to Cases
          </DuoButton>
        </div>
      </div>
    )
  }

  const handleNextCase = () => {
    resetSession()
    setScreen('home')
  }

  const getAnnotationStyle = (type: TranscriptAnnotation['type']) => {
    switch (type) {
      case 'good':
        return { border: 'border-l-duo-green', bg: 'bg-duo-green/5', icon: Check, iconColor: 'text-duo-green' }
      case 'mistake':
        return { border: 'border-l-duo-red', bg: 'bg-duo-red/5', icon: X, iconColor: 'text-duo-red' }
      case 'missed':
        return { border: 'border-l-duo-gold', bg: 'bg-duo-gold/5', icon: Lightbulb, iconColor: 'text-duo-gold' }
    }
  }

  const missedAnnotations = debriefData.annotations.filter(a => a.type === 'missed')
  const goodAnnotations = debriefData.annotations.filter(a => a.type === 'good')
  const mistakeAnnotations = debriefData.annotations.filter(a => a.type === 'mistake')

  const stats = debriefData.stats
  const objectionsRate = stats && stats.objectionsTotal > 0
    ? Math.round((stats.objectionsCorrect / stats.objectionsTotal) * 100)
    : null

  const scoreColor = debriefData.score >= 80 ? 'from-duo-green to-green-600'
    : debriefData.score >= 60 ? 'from-duo-gold to-yellow-600'
    : 'from-duo-red to-red-600'

  return (
    <div className="min-h-screen bg-duo-gray">
      <CelebrationConfetti trigger={showConfetti} />

      {/* Header */}
      <header className="bg-white border-b-2 border-duo-border">
        <div className="max-w-3xl mx-auto px-4 py-6 text-center">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 400, damping: 20 }}
            className={`inline-flex items-center justify-center w-32 h-32 rounded-full bg-gradient-to-br ${scoreColor} mb-4`}
          >
            <motion.span
              className="text-5xl font-black text-white"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
            >
              {debriefData.score}
            </motion.span>
          </motion.div>

          <motion.h1
            className="text-2xl font-black text-duo-navy mb-2"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            {debriefData.rank}
          </motion.h1>

          {debriefData.summary && (
            <motion.p
              className="text-muted-foreground text-sm max-w-lg mx-auto"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
            >
              {debriefData.summary}
            </motion.p>
          )}
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6">
        {/* Stats Row */}
        <motion.div
          className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
        >
          <div className="bg-white rounded-2xl p-4 border-2 border-duo-border text-center">
            <div className="w-10 h-10 rounded-full bg-duo-gold/20 flex items-center justify-center mx-auto mb-2">
              <Zap size={20} className="text-duo-gold" />
            </div>
            <p className="text-2xl font-black text-duo-navy">{debriefData.xpEarned}</p>
            <p className="text-xs text-muted-foreground font-semibold">XP Earned</p>
          </div>

          <div className="bg-white rounded-2xl p-4 border-2 border-duo-border text-center">
            <div className="w-10 h-10 rounded-full bg-duo-green/20 flex items-center justify-center mx-auto mb-2">
              <Target size={20} className="text-duo-green" />
            </div>
            <p className="text-2xl font-black text-duo-navy">{debriefData.accuracy}%</p>
            <p className="text-xs text-muted-foreground font-semibold">Accuracy</p>
          </div>

          <div className="bg-white rounded-2xl p-4 border-2 border-duo-border text-center">
            <div className="w-10 h-10 rounded-full bg-duo-blue/20 flex items-center justify-center mx-auto mb-2">
              <Clock size={20} className="text-duo-blue" />
            </div>
            <p className="text-2xl font-black text-duo-navy">{debriefData.duration}</p>
            <p className="text-xs text-muted-foreground font-semibold">Duration</p>
          </div>

          <div className="bg-white rounded-2xl p-4 border-2 border-duo-border text-center">
            <div className="w-10 h-10 rounded-full bg-duo-red/20 flex items-center justify-center mx-auto mb-2">
              <Heart size={20} className="text-duo-red fill-duo-red" />
            </div>
            <p className="text-2xl font-black text-duo-navy">{debriefData.heartsRemaining}/3</p>
            <p className="text-xs text-muted-foreground font-semibold">Hearts</p>
          </div>
        </motion.div>

        {/* Objection Performance Card */}
        {stats && (
          <motion.div
            className="bg-white rounded-3xl p-5 border-2 border-duo-border mb-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7 }}
          >
            <div className="flex items-center gap-2 mb-4">
              <AlertTriangle size={18} className="text-duo-gold" />
              <h2 className="text-base font-bold text-duo-navy">Objection Performance</h2>
            </div>

            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-3xl font-black text-duo-green">{stats.objectionsCorrect}</p>
                <p className="text-xs text-muted-foreground font-semibold mt-1">Correct</p>
              </div>
              <div>
                <p className="text-3xl font-black text-duo-navy">{stats.objectionsTotal}</p>
                <p className="text-xs text-muted-foreground font-semibold mt-1">Opportunities</p>
              </div>
              <div>
                <p className="text-3xl font-black text-duo-red">{stats.opportunitiesMissed}</p>
                <p className="text-xs text-muted-foreground font-semibold mt-1">Missed</p>
              </div>
            </div>

            {objectionsRate !== null && (
              <div className="mt-4">
                <div className="flex justify-between text-sm mb-1">
                  <span className="font-semibold text-duo-navy">Catch Rate</span>
                  <span className={`font-bold ${objectionsRate >= 70 ? 'text-duo-green' : objectionsRate >= 40 ? 'text-duo-gold' : 'text-duo-red'}`}>
                    {objectionsRate}%
                  </span>
                </div>
                <div className="h-3 bg-duo-gray rounded-full overflow-hidden">
                  <motion.div
                    className={`h-full rounded-full ${objectionsRate >= 70 ? 'bg-duo-green' : objectionsRate >= 40 ? 'bg-duo-gold' : 'bg-duo-red'}`}
                    initial={{ width: 0 }}
                    animate={{ width: `${objectionsRate}%` }}
                    transition={{ delay: 1, duration: 0.6 }}
                  />
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setActiveTab('overview')}
            className={`flex-1 py-3 rounded-xl font-bold text-sm transition-colors ${
              activeTab === 'overview'
                ? 'bg-duo-blue text-white'
                : 'bg-white text-duo-navy border-2 border-duo-border'
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab('missed')}
            className={`flex-1 py-3 rounded-xl font-bold text-sm transition-colors relative ${
              activeTab === 'missed'
                ? 'bg-duo-gold text-white'
                : 'bg-white text-duo-navy border-2 border-duo-border'
            }`}
          >
            Lessons
            {missedAnnotations.length > 0 && (
              <span className={`absolute -top-2 -right-2 w-5 h-5 rounded-full text-xs font-black flex items-center justify-center ${
                activeTab === 'missed' ? 'bg-white text-duo-gold' : 'bg-duo-gold text-white'
              }`}>
                {missedAnnotations.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('transcript')}
            className={`flex-1 py-3 rounded-xl font-bold text-sm transition-colors ${
              activeTab === 'transcript'
                ? 'bg-duo-blue text-white'
                : 'bg-white text-duo-navy border-2 border-duo-border'
            }`}
          >
            Transcript
          </button>
        </div>

        {activeTab === 'overview' ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            {/* Radar */}
            <div className="bg-white rounded-3xl p-6 border-2 border-duo-border">
              <h2 className="text-lg font-bold text-duo-navy mb-4 text-center">Performance Breakdown</h2>
              <PerformanceRadar scores={debriefData.radarScores} />
            </div>

            {/* Skills Bars */}
            <div className="bg-white rounded-3xl p-6 border-2 border-duo-border">
              <h2 className="text-lg font-bold text-duo-navy mb-4">Skills Analysis</h2>
              <div className="space-y-4">
                {Object.entries(debriefData.radarScores).map(([key, value]) => {
                  const labels: Record<string, string> = {
                    objections: 'Objections',
                    examination: 'Examination',
                    argumentation: 'Argumentation',
                    witnessControl: 'Witness Control',
                    procedure: 'Procedure',
                  }
                  return (
                    <div key={key}>
                      <div className="flex items-center justify-between text-sm mb-1">
                        <span className="font-semibold text-duo-navy">{labels[key]}</span>
                        <span className={`font-bold ${value >= 80 ? 'text-duo-green' : value >= 60 ? 'text-duo-gold' : 'text-duo-red'}`}>
                          {value}%
                        </span>
                      </div>
                      <div className="h-3 bg-duo-gray rounded-full overflow-hidden">
                        <motion.div
                          className={`h-full rounded-full ${value >= 80 ? 'bg-duo-green' : value >= 60 ? 'bg-duo-gold' : 'bg-duo-red'}`}
                          initial={{ width: 0 }}
                          animate={{ width: `${value}%` }}
                          transition={{ delay: 0.8, duration: 0.5 }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Strongest Moment */}
            {stats && stats.strongestMomentIndex > 0 && transcript[stats.strongestMomentIndex] && (
              <div className="bg-white rounded-3xl p-6 border-2 border-duo-green/30">
                <div className="flex items-center gap-2 mb-3">
                  <Trophy size={18} className="text-duo-green" />
                  <h2 className="text-base font-bold text-duo-navy">Your Strongest Moment</h2>
                </div>
                <div className="bg-duo-green/5 rounded-2xl p-4 border border-duo-green/20">
                  <p className="text-xs font-bold text-duo-green uppercase mb-1">
                    {transcript[stats.strongestMomentIndex].speaker === 'user' ? 'You' : transcript[stats.strongestMomentIndex].speaker}
                  </p>
                  <p className="text-duo-navy text-sm leading-relaxed italic">
                    &ldquo;{transcript[stats.strongestMomentIndex].text}&rdquo;
                  </p>
                </div>
                {goodAnnotations.find(a => a.transcriptIndex === stats.strongestMomentIndex) && (
                  <p className="text-xs text-muted-foreground mt-2">
                    {goodAnnotations.find(a => a.transcriptIndex === stats.strongestMomentIndex)?.comment}
                  </p>
                )}
              </div>
            )}

            {/* Recommended Drill */}
            {debriefData.recommendedDrill && (
              <div className="bg-white rounded-3xl p-6 border-2 border-duo-border">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingUp size={18} className="text-duo-blue" />
                  <h2 className="text-base font-bold text-duo-navy">Recommended Next</h2>
                </div>
                <p className="text-duo-navy font-semibold">{debriefData.recommendedDrill.name}</p>
                <span className="text-xs px-2 py-1 bg-duo-blue/10 text-duo-blue rounded-full font-bold">
                  {debriefData.recommendedDrill.difficulty}
                </span>
              </div>
            )}
          </motion.div>
        ) : activeTab === 'missed' ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            {missedAnnotations.length === 0 && mistakeAnnotations.length === 0 ? (
              <div className="bg-white rounded-3xl p-8 border-2 border-duo-border text-center">
                <Check size={48} className="text-duo-green mx-auto mb-4" />
                <h3 className="text-lg font-bold text-duo-navy mb-2">Clean Performance!</h3>
                <p className="text-sm text-muted-foreground">
                  No major missed opportunities were identified. Great work.
                </p>
              </div>
            ) : (
              <>
                {/* Missed Objection Opportunities */}
                {missedAnnotations.length > 0 && (
                  <div className="bg-white rounded-3xl p-5 border-2 border-duo-gold/30">
                    <div className="flex items-center gap-2 mb-4">
                      <Lightbulb size={18} className="text-duo-gold" />
                      <h3 className="text-base font-bold text-duo-navy">
                        Missed Opportunities ({missedAnnotations.length})
                      </h3>
                    </div>
                    <p className="text-xs text-muted-foreground mb-4">
                      These moments had objection-worthy content you could have caught. Study the rules below.
                    </p>
                    <div className="space-y-3">
                      {missedAnnotations.map((annotation, i) => {
                        const msgIndex = annotation.transcriptIndex ?? 0
                        const msg = transcript[msgIndex]
                        return (
                          <motion.div
                            key={i}
                            className="bg-duo-gold/5 rounded-2xl p-4 border border-duo-gold/20"
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: i * 0.1 }}
                          >
                            {msg && (
                              <div className="mb-3">
                                <p className="text-xs font-bold text-muted-foreground uppercase mb-1">
                                  {msg.speaker === 'user' ? 'You' : msg.speaker} said:
                                </p>
                                <p className="text-duo-navy text-sm italic leading-relaxed">
                                  &ldquo;{msg.text.length > 150 ? msg.text.slice(0, 150) + '...' : msg.text}&rdquo;
                                </p>
                              </div>
                            )}
                            <div className="flex items-start gap-2">
                              <Lightbulb size={14} className="text-duo-gold flex-shrink-0 mt-0.5" />
                              <div>
                                <p className="text-sm font-semibold text-duo-navy">{annotation.comment}</p>
                                {annotation.rule && (
                                  <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 bg-duo-gold/10 rounded-full">
                                    <BookOpen size={10} className="text-duo-gold" />
                                    <span className="text-xs font-bold text-duo-gold">{annotation.rule}</span>
                                  </span>
                                )}
                                {annotation.suggestion && (
                                  <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
                                    <span className="font-semibold">What to do: </span>
                                    {annotation.suggestion}
                                  </p>
                                )}
                              </div>
                            </div>
                          </motion.div>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* Mistakes */}
                {mistakeAnnotations.length > 0 && (
                  <div className="bg-white rounded-3xl p-5 border-2 border-duo-red/30">
                    <div className="flex items-center gap-2 mb-4">
                      <X size={18} className="text-duo-red" />
                      <h3 className="text-base font-bold text-duo-navy">
                        Errors ({mistakeAnnotations.length})
                      </h3>
                    </div>
                    <div className="space-y-3">
                      {mistakeAnnotations.map((annotation, i) => {
                        const msgIndex = annotation.transcriptIndex ?? 0
                        const msg = transcript[msgIndex]
                        return (
                          <motion.div
                            key={i}
                            className="bg-duo-red/5 rounded-2xl p-4 border border-duo-red/20"
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: i * 0.1 }}
                          >
                            {msg && (
                              <div className="mb-3">
                                <p className="text-xs font-bold text-muted-foreground uppercase mb-1">
                                  {msg.speaker === 'user' ? 'You' : msg.speaker} said:
                                </p>
                                <p className="text-duo-navy text-sm italic leading-relaxed">
                                  &ldquo;{msg.text.length > 150 ? msg.text.slice(0, 150) + '...' : msg.text}&rdquo;
                                </p>
                              </div>
                            )}
                            <div className="flex items-start gap-2">
                              <X size={14} className="text-duo-red flex-shrink-0 mt-0.5" />
                              <div>
                                <p className="text-sm font-semibold text-duo-navy">{annotation.comment}</p>
                                {annotation.rule && (
                                  <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 bg-duo-red/10 rounded-full">
                                    <BookOpen size={10} className="text-duo-red" />
                                    <span className="text-xs font-bold text-duo-red">{annotation.rule}</span>
                                  </span>
                                )}
                                {annotation.suggestion && (
                                  <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
                                    <span className="font-semibold">Correction: </span>
                                    {annotation.suggestion}
                                  </p>
                                )}
                              </div>
                            </div>
                          </motion.div>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* Wins */}
                {goodAnnotations.length > 0 && (
                  <div className="bg-white rounded-3xl p-5 border-2 border-duo-green/30">
                    <div className="flex items-center gap-2 mb-4">
                      <Check size={18} className="text-duo-green" />
                      <h3 className="text-base font-bold text-duo-navy">
                        What You Did Well ({goodAnnotations.length})
                      </h3>
                    </div>
                    <div className="space-y-3">
                      {goodAnnotations.map((annotation, i) => (
                        <motion.div
                          key={i}
                          className="bg-duo-green/5 rounded-2xl p-4 border border-duo-green/20"
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: i * 0.1 }}
                        >
                          <div className="flex items-start gap-2">
                            <Check size={14} className="text-duo-green flex-shrink-0 mt-0.5" />
                            <div>
                              <p className="text-sm font-semibold text-duo-navy">{annotation.comment}</p>
                              {annotation.rule && (
                                <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 bg-duo-green/10 rounded-full">
                                  <BookOpen size={10} className="text-duo-green" />
                                  <span className="text-xs font-bold text-duo-green">{annotation.rule}</span>
                                </span>
                              )}
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </motion.div>
        ) : (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            {transcript.map((message) => {
              const annotation = debriefData.annotations.find(a => a.messageId === message.id)
              const style = annotation ? getAnnotationStyle(annotation.type) : null
              const Icon = style?.icon

              return (
                <div
                  key={message.id}
                  className={`bg-white rounded-2xl p-4 border-2 border-duo-border border-l-4 ${style?.border || 'border-l-duo-border'} ${style?.bg || ''}`}
                >
                  <div className="flex items-start gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`text-xs font-bold uppercase ${
                          message.speaker === 'user' ? 'text-duo-green'
                            : message.speaker === 'judge' ? 'text-duo-blue'
                              : message.speaker === 'opposing' ? 'text-duo-red'
                                : 'text-gray-500'
                        }`}>
                          {message.speaker === 'user' ? 'You' : message.speaker}
                        </span>
                      </div>
                      <p className="text-duo-navy text-sm leading-relaxed">{message.text}</p>

                      {annotation && Icon && (
                        <div className={`mt-3 flex items-start gap-2 text-sm ${style?.iconColor}`}>
                          <Icon size={16} className="flex-shrink-0 mt-0.5" />
                          <div>
                            <p className="font-medium">{annotation.comment}</p>
                            {annotation.rule && (
                              <p className="text-xs opacity-70 mt-0.5">{annotation.rule}</p>
                            )}
                            {annotation.suggestion && (
                              <p className="text-xs opacity-70 mt-0.5 italic">{annotation.suggestion}</p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </motion.div>
        )}

        {/* Next Case CTA */}
        <motion.div
          className="bg-gradient-to-br from-duo-blue to-blue-600 rounded-3xl p-6 mt-8 text-white"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1 }}
        >
          <h2 className="font-bold mb-2">Ready for your next case?</h2>
          <p className="text-white/80 text-sm mb-4">
            Continue your training and master the art of cross-examination.
          </p>
          <button onClick={handleNextCase} className="flex items-center gap-2 font-bold">
            <span>Browse Cases</span>
            <ChevronRight size={20} />
          </button>
        </motion.div>

        <div className="flex flex-col sm:flex-row gap-3 mt-8 pb-8">
          <DuoButton variant="secondary" className="flex-1" onClick={() => setActiveTab('missed')}>
            Review Lessons
          </DuoButton>
          <DuoButton variant="primary" className="flex-1" onClick={handleNextCase}>
            Next Case
          </DuoButton>
        </div>
      </main>
    </div>
  )
}
