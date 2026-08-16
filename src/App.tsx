import { useEffect, useRef, useState } from 'react'
import { Header } from './components/Header'
import { TitleScreen } from './components/TitleScreen'
import { BriefingScreen } from './components/BriefingScreen'
import { EventCard } from './components/EventCard'
import { CrisisResultScreen } from './components/CrisisResultScreen'
import { RecapScreen } from './components/RecapScreen'
import { EndGameScreen } from './components/EndGameScreen'
import { Map } from './components/Map'
import { BudgetAllocation } from './components/BudgetAllocation'
import { ProjectsPanel } from './components/ProjectsPanel'
import { ProgramsPanel } from './components/ProgramsPanel'
import { PolicyLevers } from './components/PolicyLevers'
import { CityOverview } from './components/CityOverview'
import { BoroughDetail } from './components/BoroughDetail'
import { ProjectCard } from './components/ProjectCard'
import { AdvicePanel } from './components/AdvicePanel'
import { TabBar } from './components/TabBar'
import { Dashboard } from './components/Dashboard'
import { BOROUGHS } from './mapData'
import { useGame } from './store/game'
import type { BoroughId } from './types'

type BoroughTab = 'overall' | BoroughId
type ControlTab = 'budget' | 'projects' | 'programs' | 'policy' | 'reports'

const CONTROL_TABS: { id: ControlTab; label: string }[] = [
  { id: 'budget', label: 'Budget' },
  { id: 'projects', label: 'Projects' },
  { id: 'programs', label: 'Programs' },
  { id: 'policy', label: 'Tax & Policy' },
  { id: 'reports', label: 'Reports' },
]

export default function App() {
  const phase = useGame((s) => s.phase)
  const [boroughTab, setBoroughTab] = useState<BoroughTab>('overall')
  const [controlTab, setControlTab] = useState<ControlTab>('budget')
  const [selProject, setSelProject] = useState<string | null>(null)

  const mapAreaRef = useRef<HTMLDivElement>(null)
  const [mapBox, setMapBox] = useState<{ w: number; h: number } | null>(null)
  const showMap = phase === 'plan'
  useEffect(() => {
    if (!showMap) return
    const el = mapAreaRef.current
    if (!el) return
    const fit = () => {
      const { clientWidth, clientHeight } = el
      if (clientWidth <= 0 || clientHeight <= 0) return
      // leave the p-4 padding as a thin frame around the map
      const w = clientWidth - 32
      const h = clientHeight - 32
      if (w <= 0 || h <= 0) return
      setMapBox((prev) => (prev && prev.w === w && prev.h === h ? prev : { w, h }))
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [showMap])

  if (phase === 'title') {
    return <TitleScreen />
  }

  if (phase === 'briefing') {
    return <BriefingScreen />
  }

  if (phase === 'event' || phase === 'midYearEvent') {
    return (
      <div className="flex min-h-screen flex-col">
        <Header />
        <EventCard />
      </div>
    )
  }

  if (phase === 'crisisResult') {
    return (
      <div className="flex min-h-screen flex-col">
        <Header />
        <CrisisResultScreen />
      </div>
    )
  }

  if (phase === 'recap') {
    return (
      <div className="flex min-h-screen flex-col">
        <Header />
        <RecapScreen />
      </div>
    )
  }

  if (phase === 'endgame') {
    return (
      <div className="flex min-h-screen flex-col">
        <Header />
        <EndGameScreen />
      </div>
    )
  }

  const { endTurn } = useGame.getState()
  const project = selProject ? useGame.getState().projects.find((p) => p.id === selProject) : null

  return (
    <div className="flex h-screen flex-col bg-[#cfe5f0]">
      <Header overlay />
      <div className="flex min-h-0 flex-1">
        <aside className="flex min-w-0 w-[420px] shrink-0 flex-col gap-3 overflow-y-scroll border-r border-line bg-white/80 p-3 backdrop-blur">
          <div className="flex min-h-0 flex-1 flex-col space-y-2 rounded-xl border border-line bg-white/95 p-3 shadow">
            <TabBar options={CONTROL_TABS} active={controlTab} onSelect={setControlTab} />
            <div className="min-h-0 flex-1 overflow-y-scroll">
              {controlTab === 'budget' && <BudgetAllocation />}
              {controlTab === 'projects' && <ProjectsPanel />}
              {controlTab === 'programs' && <ProgramsPanel />}
              {controlTab === 'policy' && <PolicyLevers />}
              {controlTab === 'reports' && <Dashboard />}
            </div>
          </div>
        </aside>
        <div ref={mapAreaRef} className="relative flex min-w-0 flex-1 items-center justify-center overflow-hidden p-4">
          {mapBox && (
            <div className="relative shrink-0" style={{ width: mapBox.w, height: mapBox.h }}>
              <Map
                selBorough={boroughTab === 'overall' ? null : boroughTab}
                onSelectBorough={(b) => setBoroughTab(b ?? 'overall')}
                onSelectProject={setSelProject}
                mapAspect={mapBox.w / mapBox.h}
              />
            </div>
          )}
        </div>
        <aside className="flex min-w-0 w-[300px] shrink-0 flex-col gap-3 overflow-y-scroll border-l border-line bg-white/80 p-3 backdrop-blur">
          <AdvicePanel />
          <div className="space-y-2 rounded-xl border border-line bg-white/95 p-3 shadow">
            <TabBar
              options={[{ id: 'overall', label: 'Overall' }, ...BOROUGHS.map((b) => ({ id: b.id, label: b.name }))]}
              active={boroughTab}
              onSelect={setBoroughTab}
            />
            {project ? (
              <ProjectCard project={project} onClose={() => setSelProject(null)} />
            ) : boroughTab === 'overall' ? (
              <CityOverview />
            ) : (
              <BoroughDetail borough={boroughTab} onClose={() => setBoroughTab('overall')} />
            )}
          </div>
        </aside>
      </div>
      <footer className="flex items-center justify-between border-t border-line bg-card px-6 py-3">
        <p className="text-xs text-gray-500">
          Balance forecast and consequences apply when you end the year.
        </p>
        <button
          onClick={endTurn}
          className="rounded-lg bg-ink px-6 py-2.5 text-sm font-bold text-white hover:bg-gray-800"
        >
          End the year →
        </button>
      </footer>
    </div>
  )
}