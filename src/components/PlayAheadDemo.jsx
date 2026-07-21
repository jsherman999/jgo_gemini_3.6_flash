import React, { useState, useEffect } from 'react';
import { Play, Pause, ChevronLeft, ChevronRight, RotateCcw, Sparkles } from 'lucide-react';

export default function PlayAheadDemo({
  playAhead = [],
  explanation = null,
  activeStep = null,
  onStepChange = () => {},
  onClear = () => {}
}) {
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    let interval = null;
    if (isPlaying && playAhead.length > 0) {
      interval = setInterval(() => {
        onStepChange((prev) => {
          const current = prev === null ? 0 : prev;
          if (current >= playAhead.length) {
            setIsPlaying(false);
            return playAhead.length;
          }
          return current + 1;
        });
      }, 1200);
    }
    return () => clearInterval(interval);
  }, [isPlaying, playAhead.length, onStepChange]);

  if (!playAhead || playAhead.length === 0) return null;

  const currentStepIdx = activeStep === null ? playAhead.length : activeStep;
  const currentStepData = currentStepIdx > 0 && currentStepIdx <= playAhead.length ? playAhead[currentStepIdx - 1] : null;

  return (
    <div className="bg-[#1c1a17] border border-amber-900/40 rounded-2xl p-5 shadow-xl space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-amber-900/30 pb-3">
        <div className="flex items-center gap-2 text-amber-400 font-semibold text-base">
          <Sparkles className="w-5 h-5 text-amber-400 animate-pulse" />
          <span>Play-Ahead Demonstration</span>
        </div>
        <button
          onClick={onClear}
          className="text-xs text-stone-400 hover:text-stone-200 flex items-center gap-1 bg-stone-800/60 hover:bg-stone-800 px-2.5 py-1 rounded-lg transition"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Exit Demo
        </button>
      </div>

      {/* Interactive Controls Bar */}
      <div className="flex items-center justify-between bg-stone-900/80 rounded-xl p-3 border border-stone-800">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className="p-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white transition shadow-md flex items-center gap-1.5 text-xs font-semibold"
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
            {isPlaying ? 'Pause' : 'Auto Play'}
          </button>

          <button
            disabled={currentStepIdx <= 0}
            onClick={() => {
              setIsPlaying(false);
              onStepChange(Math.max(0, currentStepIdx - 1));
            }}
            className="p-2 rounded-lg bg-stone-800 hover:bg-stone-700 disabled:opacity-40 text-stone-200 transition"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <button
            disabled={currentStepIdx >= playAhead.length}
            onClick={() => {
              setIsPlaying(false);
              onStepChange(Math.min(playAhead.length, currentStepIdx + 1));
            }}
            className="p-2 rounded-lg bg-stone-800 hover:bg-stone-700 disabled:opacity-40 text-stone-200 transition"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="text-xs font-medium text-amber-200/80 bg-amber-950/40 px-3 py-1.5 rounded-lg border border-amber-800/30">
          Step <span className="text-amber-400 font-bold">{currentStepIdx}</span> of {playAhead.length}
        </div>
      </div>

      {/* Step Sequence Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 pt-1 no-scrollbar">
        {playAhead.map((item, idx) => {
          const isCurrent = idx + 1 === currentStepIdx;
          const isPassed = idx + 1 <= currentStepIdx;
          return (
            <button
              key={idx}
              onClick={() => {
                setIsPlaying(false);
                onStepChange(idx + 1);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition shrink-0 border ${
                isCurrent
                  ? 'bg-amber-600 text-white border-amber-400 shadow-lg scale-105'
                  : isPassed
                  ? 'bg-stone-800 text-stone-200 border-amber-900/40'
                  : 'bg-stone-900/60 text-stone-500 border-stone-800 hover:text-stone-300'
              }`}
            >
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  item.color === 'B' ? 'bg-stone-900 border border-stone-600' : 'bg-stone-100'
                }`}
              />
              <span>
                {item.step}. {item.vertex}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Step Tactical Commentary Note */}
      {currentStepData && explanation && explanation.tacticalNotes && explanation.tacticalNotes[currentStepIdx - 1] && (
        <div className="bg-amber-950/30 border border-amber-800/30 rounded-xl p-3 text-xs text-amber-200/90 leading-relaxed">
          <span className="font-semibold text-amber-400 mr-1.5">
            Step {currentStepIdx} ({currentStepData.color === 'B' ? 'Black' : 'White'} {currentStepData.vertex}):
          </span>
          {explanation.tacticalNotes[currentStepIdx - 1]}
        </div>
      )}
    </div>
  );
}
