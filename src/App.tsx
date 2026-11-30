import { useCallback, useEffect, useRef, useState } from 'react';
import { BassChorusEngine, ChorusParams } from './audio/bassChorusEngine';
import { StompboxPedal } from './components/StompboxPedal';

const DEFAULT_PARAMS: ChorusParams = {
  effectLevel: 0.68,
  rate: 0.46,
  depth: 0.62,
  engaged: true,
  crossoverHz: 120,
  stereoMode: 'stereo',
  ensembleVoicing: 'ensemble',
};

export default function App() {
  const [params, setParams] = useState<ChorusParams>(DEFAULT_PARAMS);
  const engineRef = useRef<BassChorusEngine | null>(null);

  useEffect(() => {
    const engine = new BassChorusEngine(DEFAULT_PARAMS);
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.updateParams(params);
  }, [params]);

  const handleParamChange = useCallback((patch: Partial<ChorusParams>) => {
    setParams((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleToggleBypass = useCallback(() => {
    setParams((prev) => {
      const nextEngaged = !prev.engaged;
      engineRef.current?.playFootswitchClick(nextEngaged);
      return { ...prev, engaged: nextEngaged };
    });
  }, []);

  return (
    <div className="min-h-screen w-full bg-[#0B0D12] flex flex-col items-center justify-between p-4">
      <main className="flex-1 flex items-center justify-center w-full">
        <StompboxPedal
          params={params}
          onChange={handleParamChange}
          onToggleBypass={handleToggleBypass}
        />
      </main>
      <footer className="py-2 text-center text-xs text-slate-400">
        Created by{' '}
        <a
          href="https://hgtech.info"
          target="_blank"
          rel="noopener noreferrer"
          className="text-slate-200 underline decoration-slate-600 underline-offset-4 hover:text-sky-300 transition-colors"
        >
          hgtech.info
        </a>
      </footer>
    </div>
  );
}
