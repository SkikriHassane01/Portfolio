import { WaveVisualizerCanvas } from '../SkillsGrid/WaveVisualizerCanvas';

export default function SchemaCard() {
  return (
    <div className="relative w-full overflow-hidden p-6 rounded-2xl bg-black/40 backdrop-blur-md border border-white/10">
      <WaveVisualizerCanvas className="absolute inset-0 w-full h-full pointer-events-none" />
      <div className="relative z-10 text-white">
        <h3 className="text-xl font-bold">Schema Visualizer</h3>
        <p className="text-sm opacity-80">Interactive wave visualizer skill card component.</p>
      </div>
    </div>
  );
}
