import React from 'react';
import { History, Shield, Scale } from 'lucide-react';

export default function GameSidebar({
  turn = 'B',
  capturedStones = { B: 0, W: 0 },
  moveHistory = [],
  scoreEstimate = null,
  gameMode = 'pve',
  playerColor = 'B',
  isAiThinking = false
}) {
  return (
    <div className="bg-[#191715] border border-stone-800 rounded-2xl p-5 shadow-2xl space-y-5 text-stone-200">
      {/* Player Turn & Captured Stones HUD */}
      <div className="grid grid-cols-2 gap-3">
        {/* Black Player Card */}
        <div className={`p-3.5 rounded-2xl border transition ${
          turn === 'B'
            ? 'bg-stone-900 border-amber-500/80 shadow-lg scale-[1.02]'
            : 'bg-stone-900/50 border-stone-800 opacity-70'
        }`}>
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-full bg-stone-950 border border-stone-600 shadow-inner" />
              <span className="font-bold text-xs text-stone-100">Black</span>
            </div>
            {gameMode === 'pve' && playerColor === 'B' && (
              <span className="text-[10px] bg-amber-950/80 text-amber-300 px-1.5 py-0.5 rounded border border-amber-800/40">You</span>
            )}
          </div>
          <div className="text-[11px] text-stone-400">
            Captures: <span className="font-bold text-amber-400 text-xs">{capturedStones.B}</span>
          </div>
        </div>

        {/* White Player Card */}
        <div className={`p-3.5 rounded-2xl border transition ${
          turn === 'W'
            ? 'bg-stone-900 border-amber-500/80 shadow-lg scale-[1.02]'
            : 'bg-stone-900/50 border-stone-800 opacity-70'
        }`}>
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-full bg-stone-100 border border-stone-300 shadow-inner" />
              <span className="font-bold text-xs text-stone-100">White</span>
            </div>
            {gameMode === 'pve' && playerColor === 'W' && (
              <span className="text-[10px] bg-amber-950/80 text-amber-300 px-1.5 py-0.5 rounded border border-amber-800/40">You</span>
            )}
            {gameMode === 'pve' && playerColor !== 'W' && (
              <span className="text-[10px] bg-blue-950/80 text-blue-300 px-1.5 py-0.5 rounded border border-blue-800/40">AI</span>
            )}
          </div>
          <div className="text-[11px] text-stone-400">
            Captures: <span className="font-bold text-amber-400 text-xs">{capturedStones.W}</span>
          </div>
        </div>
      </div>

      {/* AI Thinking Status Indicator */}
      {isAiThinking && (
        <div className="flex items-center justify-center gap-2 p-2.5 bg-amber-950/40 border border-amber-800/30 rounded-xl text-xs text-amber-300 font-semibold animate-pulse">
          <div className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
          <span>GNU Go AI is calculating best response...</span>
        </div>
      )}

      {/* Score Estimate Card */}
      {scoreEstimate && (
        <div className="bg-amber-950/30 border border-amber-800/40 rounded-xl p-3 flex items-center justify-between text-xs">
          <span className="text-stone-300 flex items-center gap-1.5 font-semibold">
            <Scale className="w-4 h-4 text-amber-400" />
            Score Estimate:
          </span>
          <span className="font-bold text-amber-300 bg-amber-900/60 px-2 py-0.5 rounded border border-amber-700/50">
            {scoreEstimate}
          </span>
        </div>
      )}

      {/* Game History Timeline */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-stone-400 border-b border-stone-800 pb-2">
          <span className="font-semibold text-stone-300 flex items-center gap-1.5">
            <History className="w-4 h-4 text-amber-500" />
            Move History
          </span>
          <span>{moveHistory.length} moves</span>
        </div>

        <div className="max-h-56 overflow-y-auto space-y-1 pr-1 font-mono text-xs">
          {moveHistory.length === 0 ? (
            <div className="text-stone-600 text-center py-4 text-[11px]">
              No moves played yet. Click any intersection to start!
            </div>
          ) : (
            moveHistory.map((m, idx) => (
              <div
                key={idx}
                className={`flex items-center justify-between px-3 py-1.5 rounded-lg text-[11px] ${
                  idx === moveHistory.length - 1
                    ? 'bg-amber-950/60 text-amber-200 font-bold border border-amber-800/30'
                    : idx % 2 === 0
                    ? 'bg-stone-900/40 text-stone-300'
                    : 'bg-stone-900/80 text-stone-400'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-stone-500 font-sans text-[10px] w-6">{idx + 1}.</span>
                  <span
                    className={`w-2 h-2 rounded-full ${
                      m.color === 'B' ? 'bg-stone-900 border border-stone-500' : 'bg-stone-100'
                    }`}
                  />
                  <span>{m.color === 'B' ? 'Black' : 'White'}</span>
                </div>
                <span className="font-bold tracking-wider">{m.vertex}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
