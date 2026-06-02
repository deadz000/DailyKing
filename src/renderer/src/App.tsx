import { PanelLayout } from '@/components/PanelLayout'

function App() {
  return (
    <PanelLayout>
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <div className="text-4xl">📋</div>
        <p className="text-zinc-400 text-sm text-center leading-relaxed">
          M1 骨架已就绪<br />
          <span className="text-zinc-600">核心功能将在 M2–M5 逐步上线</span>
        </p>
      </div>
    </PanelLayout>
  )
}

export default App
