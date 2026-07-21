import React, { useState } from 'react';
import { Lightbulb, Send, BookOpen, Flame, Compass, PlayCircle, Loader2 } from 'lucide-react';

export default function TutorPanel({
  onRequestHint,
  explanationData,
  isLoading,
  onLaunchPlayAheadDemo,
  vendorName = 'Heuristic',
  turn = 'B'
}) {
  const [question, setQuestion] = useState('');

  const handleSubmitQuestion = (e) => {
    e.preventDefault();
    if (!question.trim()) return;
    onRequestHint(question);
    setQuestion('');
  };

  return (
    <div className="bg-[#191715] border border-stone-800 rounded-2xl p-5 shadow-2xl space-y-5 text-stone-200">
      {/* Panel Header */}
      <div className="flex items-center justify-between border-b border-stone-800 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <Lightbulb className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-amber-100 font-heading text-base">Go AI Tutor & Coach</h3>
            <p className="text-xs text-stone-400">Natural English Strategy & Tactical Reading</p>
          </div>
        </div>

        <button
          disabled={isLoading}
          onClick={() => onRequestHint('')}
          className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 disabled:opacity-50 text-white text-xs font-semibold shadow-lg transition flex items-center gap-1.5"
        >
          {isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Lightbulb className="w-4 h-4 fill-amber-300 text-amber-900" />
          )}
          <span>{isLoading ? 'Analyzing...' : 'Suggest Move'}</span>
        </button>
      </div>

      {/* Ask Question Input */}
      <form onSubmit={handleSubmitQuestion} className="relative">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={`Ask AI Coach about ${turn === 'B' ? 'Black' : 'White'}'s position...`}
          className="w-full bg-stone-900/90 border border-stone-800 focus:border-amber-500 rounded-xl pl-3.5 pr-10 py-2.5 text-xs text-stone-100 placeholder-stone-500 focus:outline-none transition shadow-inner"
        />
        <button
          type="submit"
          disabled={!question.trim() || isLoading}
          className="absolute right-1.5 top-1.5 bottom-1.5 px-2.5 rounded-lg bg-amber-600/80 hover:bg-amber-600 text-white disabled:opacity-40 transition flex items-center justify-center"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>

      {/* Loading Skeleton */}
      {isLoading && (
        <div className="space-y-3 p-4 bg-stone-900/50 rounded-2xl border border-stone-800 animate-pulse">
          <div className="h-4 bg-stone-800 rounded w-2/3" />
          <div className="h-3 bg-stone-800/80 rounded w-full" />
          <div className="h-3 bg-stone-800/80 rounded w-4/5" />
          <div className="h-3 bg-stone-800/80 rounded w-1/2" />
        </div>
      )}

      {/* Main Commentary Output */}
      {!isLoading && explanationData && explanationData.explanation && (
        <div className="space-y-4 animate-fade-in">
          {/* Title & Suggested Move Banner */}
          <div className="bg-gradient-to-r from-amber-950/60 to-stone-900 border border-amber-800/40 rounded-2xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-400 uppercase tracking-wide flex items-center gap-1">
                <Flame className="w-4 h-4 text-amber-500" />
                Recommended Move: <span className="text-white text-sm bg-amber-600/60 px-2 py-0.5 rounded-md border border-amber-500/40 ml-1">{explanationData.suggestedMove}</span>
              </span>
              <span className="text-[10px] text-stone-400 bg-stone-800/80 px-2 py-0.5 rounded-md">
                {vendorName}
              </span>
            </div>

            <h4 className="text-sm font-bold text-stone-100 pt-1">
              {explanationData.explanation.title}
            </h4>
          </div>

          {/* Go Proverb & Concept Pill */}
          {explanationData.explanation.keyConcept && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="bg-amber-900/40 text-amber-300 border border-amber-800/40 px-2.5 py-1 rounded-lg flex items-center gap-1 font-semibold">
                <Compass className="w-3.5 h-3.5" />
                {explanationData.explanation.keyConcept}
              </span>
              {explanationData.explanation.proverb && (
                <span className="text-stone-400 italic text-[11px] flex items-center gap-1">
                  <BookOpen className="w-3.5 h-3.5 text-amber-500" />
                  "{explanationData.explanation.proverb}"
                </span>
              )}
            </div>
          )}

          {/* Explanation Text */}
          <div className="text-xs text-stone-300 leading-relaxed space-y-2 bg-stone-900/40 p-3.5 rounded-xl border border-stone-800/80">
            {explanationData.explanation.explanation.split('\n\n').map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))}
          </div>

          {/* Launch Play-Ahead Demo Button */}
          {explanationData.playAhead && explanationData.playAhead.length > 0 && (
            <button
              onClick={onLaunchPlayAheadDemo}
              className="w-full py-3 rounded-xl bg-amber-950/80 hover:bg-amber-900/90 border border-amber-600/50 text-amber-200 text-xs font-bold transition flex items-center justify-center gap-2 shadow-lg group"
            >
              <PlayCircle className="w-4 h-4 text-amber-400 group-hover:scale-110 transition-transform" />
              <span>Launch Play-Ahead Demo ({explanationData.playAhead.length} moves ahead)</span>
            </button>
          )}
        </div>
      )}

      {/* Placeholder State */}
      {!isLoading && (!explanationData || !explanationData.explanation) && (
        <div className="p-6 bg-stone-900/30 rounded-2xl border border-stone-800/60 text-center space-y-2">
          <Lightbulb className="w-8 h-8 text-amber-500/40 mx-auto" />
          <p className="text-xs text-stone-400">
            Click <span className="text-amber-400 font-semibold">Suggest Move</span> or ask a question to get natural English Go advice and see a live play-ahead variation on the board.
          </p>
        </div>
      )}
    </div>
  );
}
