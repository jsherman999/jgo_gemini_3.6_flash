import React from 'react';
import { RotateCcw, Settings, Flag, Play, Sparkles, Scale, FastForward } from 'lucide-react';

export default function Header({
  boardSize,
  onChangeBoardSize,
  gameMode,
  onChangeGameMode,
  onNewGame,
  onUndo,
  onPass,
  onResign,
  onEstimateScore,
  onOpenSettings,
  gtpAvailable,
  scoreEstimate
}) {
  return (
    <header className="bg-[#181614] border-b border-stone-800 px-4 py-3 sticky top-0 z-40 shadow-xl">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
        {/* Branding */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center shadow-lg shadow-amber-900/30 border border-amber-400/30">
            <div className="w-5 h-5 rounded-full bg-stone-900 border-2 border-stone-100 shadow-inner" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold font-heading text-amber-100 tracking-wide">Go Tutor</h1>
              <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                gtpAvailable
                  ? 'bg-emerald-950/80 text-emerald-300 border-emerald-800/50'
                  : 'bg-amber-950/80 text-amber-300 border-amber-800/50'
              }`}>
                {gtpAvailable ? 'GNU Go 3.8 Active' : 'JS Go Engine'}
              </span>
            </div>
            <p className="text-[11px] text-stone-400 hidden sm:block">Interactive Go AI Player & Strategic Coach</p>
          </div>
        </div>

        {/* Game Mode & Size Selectors */}
        <div className="flex items-center gap-2 bg-stone-900/80 p-1 rounded-xl border border-stone-800">
          <select
            value={boardSize}
            onChange={(e) => onChangeBoardSize(parseInt(e.target.value, 10))}
            className="bg-transparent text-xs font-semibold text-amber-200 px-2 py-1 focus:outline-none cursor-pointer"
          >
            <option value={19} className="bg-stone-900 text-stone-100">19x19 Full Board</option>
            <option value={13} className="bg-stone-900 text-stone-100">13x13 Mid Board</option>
            <option value={9} className="bg-stone-900 text-stone-100">9x9 Small Board</option>
          </select>

          <div className="w-px h-4 bg-stone-800" />

          <select
            value={gameMode}
            onChange={(e) => onChangeGameMode(e.target.value)}
            className="bg-transparent text-xs font-semibold text-amber-200 px-2 py-1 focus:outline-none cursor-pointer"
          >
            <option value="pve" className="bg-stone-900 text-stone-100">Human vs AI</option>
            <option value="pvp" className="bg-stone-900 text-stone-100">Human vs Human</option>
          </select>
        </div>

        {/* Game Actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={onNewGame}
            className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold shadow-md transition flex items-center gap-1.5"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>New Game</span>
          </button>

          <button
            onClick={onUndo}
            className="px-3 py-1.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-semibold transition flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Undo</span>
          </button>

          <button
            onClick={onPass}
            className="px-3 py-1.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-semibold transition flex items-center gap-1.5"
          >
            <FastForward className="w-3.5 h-3.5" />
            <span>Pass</span>
          </button>

          <button
            onClick={onEstimateScore}
            className="px-3 py-1.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-amber-200 text-xs font-semibold transition flex items-center gap-1.5"
          >
            <Scale className="w-3.5 h-3.5 text-amber-400" />
            <span>Score</span>
          </button>

          <button
            onClick={onResign}
            className="p-1.5 rounded-xl bg-stone-800/80 hover:bg-rose-950/80 hover:text-rose-300 text-stone-400 transition"
            title="Resign Game"
          >
            <Flag className="w-4 h-4" />
          </button>

          <div className="w-px h-5 bg-stone-800 mx-1" />

          <button
            onClick={onOpenSettings}
            className="p-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-amber-400 transition shadow-md"
            title="Settings"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
