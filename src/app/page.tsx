'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import dynamic from 'next/dynamic'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Play, Pause, RotateCcw, Flame, TrendingUp,
  Code2, CheckCircle2, Circle, Plus, Minus,
  Clock, BarChart2, ChevronRight,
} from 'lucide-react'
import {
  AreaChart, Area, XAxis, YAxis,
  ResponsiveContainer, Tooltip,
} from 'recharts'

const MonacoEditor = dynamic(() => import('@monaco-editor/react'), {
  ssr: false,
  loading: () => (
    <div className="flex-1 flex items-center justify-center bg-surface">
      <div className="font-mono text-sm text-ink-3 flex items-center gap-2">
        <span className="inline-block w-1.5 h-4 bg-gold cursor-blink" />
        loading editor
      </div>
    </div>
  ),
})

const POMODORO_MINUTES = 25
const BREAK_MINUTES = 5
const TOTAL_SECONDS = POMODORO_MINUTES * 60

const weekData = [
  { day: 'M', minutes: 142, sessions: 3 },
  { day: 'T', minutes: 98, sessions: 2 },
  { day: 'W', minutes: 187, sessions: 4 },
  { day: 'T', minutes: 224, sessions: 5 },
  { day: 'F', minutes: 165, sessions: 3 },
  { day: 'S', minutes: 48, sessions: 1 },
  { day: 'S', minutes: 0, sessions: 0 },
]

const defaultCode = `// CodeFocus session — ${new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
// What are you working on today?

function focusGoal() {
  return {
    task: "...",
    blockers: [],
    notes: "",
  }
}
`

const pastSessions = [
  { id: 1, label: 'Refactor auth middleware', duration: 47, done: true, ago: '2h ago' },
  { id: 2, label: 'Fix pagination edge cases', duration: 23, done: true, ago: '5h ago' },
  { id: 3, label: 'Draft API spec for v2', duration: 31, done: false, ago: 'Yesterday' },
  { id: 4, label: 'Review open PRs', duration: 18, done: true, ago: 'Yesterday' },
  { id: 5, label: 'DB schema migration', duration: 52, done: true, ago: '2 days ago' },
]

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

const RADIUS = 54
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

interface TooltipPayload {
  value: number
}

function CustomTooltip({ active, payload, label }: {
  active?: boolean
  payload?: TooltipPayload[]
  label?: string
}) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-raised border border-line px-3 py-2 font-mono text-xs">
      <div className="text-ink-2 mb-1">{label}</div>
      <div className="text-gold">{payload[0].value}min</div>
    </div>
  )
}

export default function CodeFocusPage() {
  const [timeLeft, setTimeLeft] = useState(TOTAL_SECONDS)
  const [running, setRunning] = useState(false)
  const [sessionCount, setSessionCount] = useState(4)
  const [streak, setStreak] = useState(7)
  const [duration, setDuration] = useState(POMODORO_MINUTES)
  const [code, setCode] = useState(defaultCode)
  const [completedSession, setCompletedSession] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const totalSeconds = duration * 60
  const progress = (totalSeconds - timeLeft) / totalSeconds
  const strokeDashoffset = CIRCUMFERENCE * (1 - progress)

  const stop = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current)
    setRunning(false)
  }, [])

  const start = useCallback(() => {
    setRunning(true)
    setCompletedSession(false)
    intervalRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(intervalRef.current!)
          setRunning(false)
          setSessionCount(c => c + 1)
          setCompletedSession(true)
          return 0
        }
        return prev - 1
      })
    }, 1000)
  }, [])

  const reset = useCallback(() => {
    stop()
    setTimeLeft(duration * 60)
    setCompletedSession(false)
  }, [stop, duration])

  const adjustDuration = (delta: number) => {
    const next = Math.max(5, Math.min(60, duration + delta))
    setDuration(next)
    if (!running) setTimeLeft(next * 60)
  }

  useEffect(() => () => stop(), [stop])

  const totalMinutesToday = weekData[weekData.length - 2].minutes
  const avgMinutes = Math.round(
    weekData.reduce((s, d) => s + d.minutes, 0) / weekData.filter(d => d.minutes > 0).length
  )

  return (
    <div
      className="flex flex-col h-screen overflow-hidden bg-base"
      style={{ fontFamily: 'var(--font-syne, sans-serif)' }}
    >
      {/* ── HEADER ── */}
      <header className="flex items-center justify-between px-5 h-12 border-b border-line shrink-0 bg-void/80 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="w-5 h-5 rounded-sm bg-gold flex items-center justify-center">
            <Code2 size={11} className="text-void" strokeWidth={2.5} />
          </div>
          <span className="text-sm font-semibold tracking-wide text-ink">CodeFocus</span>
          <span className="hidden sm:flex items-center gap-1 text-xs text-ink-3 font-mono ml-1">
            <span className="text-line">|</span>
            <span>{new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</span>
          </span>
        </div>

        <div className="flex items-center gap-5">
          <div className="flex items-center gap-1.5 text-xs text-ink-2 font-mono">
            <Flame size={13} className="text-gold" />
            <span className="text-ink">{streak}</span>
            <span className="text-ink-3">day streak</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-ink-2 font-mono">
            <CheckCircle2 size={13} className="text-go" />
            <span className="text-ink">{sessionCount}</span>
            <span className="text-ink-3">sessions</span>
          </div>
        </div>
      </header>

      {/* ── MAIN LAYOUT ── */}
      <div className="flex flex-1 overflow-hidden">

        {/* ── LEFT SIDEBAR ── */}
        <aside className="hidden lg:flex flex-col w-56 border-r border-line bg-void/40 shrink-0">
          <div className="px-4 pt-4 pb-2">
            <p className="text-xs font-mono text-ink-3 uppercase tracking-widest mb-3">Recent</p>
            <div className="flex flex-col gap-0.5">
              {pastSessions.map((s, i) => (
                <motion.div
                  key={s.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.06, duration: 0.3 }}
                  className="group flex items-start gap-2 px-2 py-2 rounded hover:bg-surface cursor-pointer transition-colors"
                >
                  {s.done
                    ? <CheckCircle2 size={12} className="text-go mt-0.5 shrink-0" />
                    : <Circle size={12} className="text-ink-3 mt-0.5 shrink-0" />
                  }
                  <div className="min-w-0">
                    <p className="text-xs text-ink leading-tight truncate group-hover:text-gold transition-colors">{s.label}</p>
                    <p className="text-xs text-ink-3 font-mono mt-0.5">{s.duration}m · {s.ago}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Stats strip */}
          <div className="mt-auto border-t border-line p-4">
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-surface rounded p-2.5">
                <p className="text-xs text-ink-3 font-mono mb-1">Today</p>
                <p className="text-base font-semibold text-gold font-mono">{totalMinutesToday}<span className="text-xs text-ink-3 ml-0.5">m</span></p>
              </div>
              <div className="bg-surface rounded p-2.5">
                <p className="text-xs text-ink-3 font-mono mb-1">Avg/day</p>
                <p className="text-base font-semibold text-ink font-mono">{avgMinutes}<span className="text-xs text-ink-3 ml-0.5">m</span></p>
              </div>
            </div>
          </div>
        </aside>

        {/* ── EDITOR ── */}
        <main className="flex-1 flex flex-col overflow-hidden border-r border-line">
          <div className="flex items-center gap-2 px-4 h-9 border-b border-line bg-surface/40 shrink-0">
            <div className="flex gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-stop/70" />
              <div className="w-2.5 h-2.5 rounded-full bg-gold/50" />
              <div className="w-2.5 h-2.5 rounded-full bg-go/50" />
            </div>
            <span className="text-xs text-ink-3 font-mono ml-2">session_notes.ts</span>
            <ChevronRight size={10} className="text-ink-3 ml-auto" />
          </div>

          <div className="flex-1 overflow-hidden">
            <MonacoEditor
              height="100%"
              defaultLanguage="typescript"
              value={code}
              onChange={v => setCode(v ?? '')}
              theme="vs-dark"
              options={{
                fontSize: 13,
                fontFamily: 'var(--font-jetbrains, "JetBrains Mono", monospace)',
                fontLigatures: true,
                lineHeight: 22,
                padding: { top: 20, bottom: 20 },
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                wordWrap: 'on',
                renderLineHighlight: 'gutter',
                cursorBlinking: 'phase',
                cursorSmoothCaretAnimation: 'on',
                smoothScrolling: true,
                contextmenu: false,
                overviewRulerBorder: false,
                hideCursorInOverviewRuler: true,
                scrollbar: {
                  verticalScrollbarSize: 3,
                  horizontalScrollbarSize: 3,
                },
              }}
            />
          </div>
        </main>

        {/* ── RIGHT PANEL ── */}
        <aside className="flex flex-col w-72 shrink-0 overflow-y-auto">

          {/* Timer Card */}
          <div className="p-5 border-b border-line">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-mono text-ink-3 uppercase tracking-widest">Focus Timer</span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => adjustDuration(-5)}
                  disabled={running}
                  className="w-6 h-6 flex items-center justify-center rounded text-ink-3 hover:text-ink hover:bg-surface transition-colors disabled:opacity-30"
                >
                  <Minus size={11} />
                </button>
                <span className="text-xs font-mono text-ink-2 w-8 text-center">{duration}m</span>
                <button
                  onClick={() => adjustDuration(5)}
                  disabled={running}
                  className="w-6 h-6 flex items-center justify-center rounded text-ink-3 hover:text-ink hover:bg-surface transition-colors disabled:opacity-30"
                >
                  <Plus size={11} />
                </button>
              </div>
            </div>

            {/* Circular timer */}
            <div className="flex flex-col items-center gap-5">
              <div className="relative w-40 h-40">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
                  <circle
                    cx="60" cy="60" r={RADIUS}
                    fill="none"
                    stroke="var(--color-line)"
                    strokeWidth="4"
                  />
                  <motion.circle
                    cx="60" cy="60" r={RADIUS}
                    fill="none"
                    stroke="var(--color-gold)"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeDasharray={CIRCUMFERENCE}
                    initial={false}
                    animate={{ strokeDashoffset }}
                    transition={{ duration: 0.5, ease: 'linear' }}
                  />
                </svg>

                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <AnimatePresence mode="wait">
                    {completedSession ? (
                      <motion.div
                        key="done"
                        initial={{ scale: 0.6, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.6, opacity: 0 }}
                        className="flex flex-col items-center gap-1"
                      >
                        <CheckCircle2 size={28} className="text-go" />
                        <span className="text-xs font-mono text-go">done</span>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="time"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="flex flex-col items-center"
                      >
                        <span className="text-3xl font-mono font-semibold text-ink tracking-tighter">
                          {formatTime(timeLeft)}
                        </span>
                        <span className="text-xs font-mono text-ink-3 mt-1">
                          {running ? 'focusing' : timeLeft === totalSeconds ? 'ready' : 'paused'}
                        </span>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Controls */}
              <div className="flex items-center gap-3">
                <button
                  onClick={reset}
                  className="w-9 h-9 flex items-center justify-center rounded-full border border-line text-ink-3 hover:text-ink hover:border-rim transition-colors"
                >
                  <RotateCcw size={14} />
                </button>

                <motion.button
                  onClick={running ? stop : start}
                  disabled={completedSession}
                  whileTap={{ scale: 0.95 }}
                  className="w-14 h-14 flex items-center justify-center rounded-full bg-gold text-void shadow-lg hover:bg-gold-dim transition-colors disabled:opacity-50"
                >
                  {running
                    ? <Pause size={20} strokeWidth={2.5} />
                    : <Play size={20} strokeWidth={2.5} className="ml-0.5" />
                  }
                </motion.button>

                <button
                  onClick={() => {}}
                  className="w-9 h-9 flex items-center justify-center rounded-full border border-line text-ink-3 hover:text-ink hover:border-rim transition-colors"
                >
                  <Clock size={14} />
                </button>
              </div>
            </div>
          </div>

          {/* Weekly Chart */}
          <div className="p-5 flex-1">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-mono text-ink-3 uppercase tracking-widest">This Week</span>
              <div className="flex items-center gap-1 text-xs font-mono text-ink-2">
                <TrendingUp size={11} className="text-gold" />
                <span>+14%</span>
              </div>
            </div>

            <div className="h-32">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weekData} margin={{ top: 4, right: 0, left: -32, bottom: 0 }}>
                  <defs>
                    <linearGradient id="goldGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--color-gold)" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="var(--color-gold)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="day"
                    tick={{ fill: 'var(--color-ink-3)', fontSize: 10, fontFamily: 'var(--font-jetbrains, monospace)' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: 'var(--color-ink-3)', fontSize: 10, fontFamily: 'var(--font-jetbrains, monospace)' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="minutes"
                    stroke="var(--color-gold)"
                    strokeWidth={1.5}
                    fill="url(#goldGrad)"
                    dot={false}
                    activeDot={{ r: 3, fill: 'var(--color-gold)', strokeWidth: 0 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Mini stats */}
            <div className="grid grid-cols-3 gap-2 mt-4">
              {[
                { icon: BarChart2, label: 'sessions', value: '18' },
                { icon: Clock, label: 'total hrs', value: `${Math.round(weekData.reduce((s, d) => s + d.minutes, 0) / 60)}h` },
                { icon: Flame, label: 'streak', value: `${streak}d` },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="bg-surface rounded p-2.5 flex flex-col gap-1">
                  <Icon size={11} className="text-gold" />
                  <p className="text-sm font-semibold font-mono text-ink leading-none">{value}</p>
                  <p className="text-xs font-mono text-ink-3 leading-none">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
