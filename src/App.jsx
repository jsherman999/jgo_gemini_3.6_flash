import React, { useState, useEffect, useCallback } from 'react';
import Header from './components/Header';
import GoBoard from './components/GoBoard';
import GameSidebar from './components/GameSidebar';
import TutorPanel from './components/TutorPanel';
import PlayAheadDemo from './components/PlayAheadDemo';
import SettingsModal from './components/SettingsModal';

export default function App() {
  // Game Configuration
  const [boardSize, setBoardSize] = useState(19);
  const [komi, setKomi] = useState(6.5);
  const [gameMode, setGameMode] = useState('pve'); // 'pve' or 'pvp'
  const [playerColor, setPlayerColor] = useState('B'); // Human plays Black by default

  // Board State
  const [grid, setGrid] = useState(Array(19 * 19).fill(null));
  const [turn, setTurn] = useState('B');
  const [capturedStones, setCapturedStones] = useState({ B: 0, W: 0 });
  const [moveHistory, setMoveHistory] = useState([]);
  const [lastMove, setLastMove] = useState(null);
  const [scoreEstimate, setScoreEstimate] = useState(null);
  const [isAiThinking, setIsAiThinking] = useState(false);

  // AI Hint & Variation Demo State
  const [topMoves, setTopMoves] = useState([]);
  const [playAhead, setPlayAhead] = useState([]);
  const [activePlayAheadStep, setActivePlayAheadStep] = useState(null);
  const [explanationData, setExplanationData] = useState(null);
  const [isLoadingTutor, setIsLoadingTutor] = useState(false);

  // Settings & System Status
  const [gtpAvailable, setGtpAvailable] = useState(true);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [settings, setSettings] = useState(() => {
    const saved = localStorage.getItem('go_tutor_settings');
    return saved
      ? JSON.parse(saved)
      : {
          vendor: 'heuristic',
          apiKey: '',
          enginePath: '/opt/homebrew/bin/gnugo',
          engineLevel: 8
        };
  });

  // Check Backend Status on mount
  useEffect(() => {
    fetch('/api/status')
      .then((res) => res.json())
      .then((data) => {
        setGtpAvailable(data.gtpAvailable);
      })
      .catch(() => setGtpAvailable(false));
  }, []);

  // Save Settings
  const handleSaveSettings = (newSettings) => {
    setSettings(newSettings);
    localStorage.setItem('go_tutor_settings', JSON.stringify(newSettings));

    // Update server engine settings
    fetch('/api/settings/engine', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        path: newSettings.enginePath,
        level: newSettings.engineLevel
      })
    })
      .then((res) => res.json())
      .then((data) => setGtpAvailable(data.gtpAvailable))
      .catch(() => {});
  };

  // Start New Game
  const handleInitGame = useCallback((newSize = boardSize) => {
    fetch('/api/game/init', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ boardSize: newSize, komi })
    })
      .then((res) => res.json())
      .then(() => {
        setGrid(Array(newSize * newSize).fill(null));
        setTurn('B');
        setCapturedStones({ B: 0, W: 0 });
        setMoveHistory([]);
        setLastMove(null);
        setScoreEstimate(null);
        setTopMoves([]);
        setPlayAhead([]);
        setActivePlayAheadStep(null);
        setExplanationData(null);
      })
      .catch((err) => console.error('Init game error:', err));
  }, [boardSize, komi]);

  useEffect(() => {
    handleInitGame(boardSize);
  }, [boardSize, handleInitGame]);

  // Execute AI Turn if in PvE mode and it's AI's turn
  const handleAiMove = useCallback(async (currentTurn) => {
    setIsAiThinking(true);
    try {
      const res = await fetch('/api/game/genmove', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ color: currentTurn })
      });
      const data = await res.json();

      if (data.success && data.vertex && data.vertex !== 'PASS') {
        const nextTurn = currentTurn === 'B' ? 'W' : 'B';
        setMoveHistory((prev) => [...prev, { color: currentTurn, vertex: data.vertex }]);
        
        if (data.grid) {
          setGrid([...data.grid]);
        }
        if (data.lastMove) {
          setLastMove(data.lastMove);
        }
        if (data.capturedTotal) setCapturedStones(data.capturedTotal);
        setTurn(nextTurn);
      }
    } catch (err) {
      console.error('AI Move Error:', err);
    } finally {
      setIsAiThinking(false);
    }
  }, []);

  // Handle Human Move Click
  const handleIntersectionClick = async (r, c, vertex) => {
    if (isAiThinking) return;
    if (gameMode === 'pve' && turn !== playerColor) return;
    if (grid[r * boardSize + c] !== null) return; // Ignore already occupied

    // 1. Optimistic Instant UI Update (0ms latency feedback)
    const currentTurn = turn;
    const nextTurn = currentTurn === 'B' ? 'W' : 'B';

    const optimisticGrid = [...grid];
    optimisticGrid[r * boardSize + c] = currentTurn;

    setGrid(optimisticGrid);
    setLastMove({ r, c, color: currentTurn, vertex });
    setMoveHistory((prev) => [...prev, { color: currentTurn, vertex }]);
    setTurn(nextTurn);

    // Clear variation overlay & candidate move badges
    setTopMoves([]);
    setPlayAhead([]);
    setActivePlayAheadStep(null);

    try {
      const res = await fetch('/api/game/play', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ color: currentTurn, vertex })
      });
      const data = await res.json();

      if (!data.success) {
        alert(`Invalid Move: ${data.reason}`);
        // Revert on error
        handleInitGame(boardSize);
        return;
      }

      if (data.grid) {
        setGrid([...data.grid]);
      }
      if (data.capturedTotal) setCapturedStones(data.capturedTotal);

      // Trigger AI move if PvE
      if (gameMode === 'pve') {
        setTimeout(() => {
          handleAiMove(nextTurn);
        }, 300);
      }
    } catch (err) {
      console.error('Play move error:', err);
    }
  };

  // Ask for AI Suggestions & LLM Explanation
  const handleRequestHint = async (userQuestion = '') => {
    setIsLoadingTutor(true);
    try {
      const res = await fetch('/api/game/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          color: turn,
          vendor: settings.vendor,
          apiKey: settings.apiKey,
          moveNumber: moveHistory.length + 1,
          userQuestion
        })
      });
      const data = await res.json();

      if (data.success) {
        setTopMoves(data.topMoves || []);
        setPlayAhead(data.playAhead || []);
        setActivePlayAheadStep(data.playAhead ? data.playAhead.length : null);
        setExplanationData(data);
      }
    } catch (err) {
      console.error('Hint error:', err);
    } finally {
      setIsLoadingTutor(false);
    }
  };

  // Undo Move
  const handleUndo = async () => {
    const undoCount = gameMode === 'pve' ? 2 : 1;
    try {
      const res = await fetch('/api/game/undo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ count: undoCount })
      });
      const data = await res.json();

      if (data.success) {
        setMoveHistory((prev) => prev.slice(0, Math.max(0, prev.length - undoCount)));
        setGrid(data.grid || Array(boardSize * boardSize).fill(null));
        if (data.capturedTotal) setCapturedStones(data.capturedTotal);
        setLastMove(null);
        setPlayAhead([]);
        setActivePlayAheadStep(null);
        setExplanationData(null);
      }
    } catch (e) {
      console.error('Undo error:', e);
    }
  };

  // Pass Turn
  const handlePass = () => {
    const nextTurn = turn === 'B' ? 'W' : 'B';
    setMoveHistory((prev) => [...prev, { color: turn, vertex: 'PASS' }]);
    setTurn(nextTurn);
    if (gameMode === 'pve') {
      setTimeout(() => handleAiMove(nextTurn), 300);
    }
  };

  // Estimate Score
  const handleEstimateScore = async () => {
    try {
      const res = await fetch('/api/game/estimate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await res.json();
      setScoreEstimate(data.estimate);
    } catch (e) {}
  };

  return (
    <div className="min-h-screen bg-[#121110] text-stone-100 flex flex-col font-sans">
      {/* Header Bar */}
      <Header
        boardSize={boardSize}
        onChangeBoardSize={(s) => setBoardSize(s)}
        gameMode={gameMode}
        onChangeGameMode={(m) => setGameMode(m)}
        onNewGame={() => handleInitGame(boardSize)}
        onUndo={handleUndo}
        onPass={handlePass}
        onResign={() => {
          if (confirm('Are you sure you want to resign this game?')) {
            alert(`${turn === 'B' ? 'Black' : 'White'} resigns. Game over.`);
            handleInitGame(boardSize);
          }
        }}
        onEstimateScore={handleEstimateScore}
        onOpenSettings={() => setIsSettingsOpen(true)}
        gtpAvailable={gtpAvailable}
        scoreEstimate={scoreEstimate}
      />

      {/* Main App Grid Layout */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Go Board & Play-Ahead Demo Overlay (7 Cols) */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          <div className="bg-[#181614] border border-stone-800 rounded-3xl p-4 md:p-6 shadow-2xl flex justify-center items-center">
            <GoBoard
              boardSize={boardSize}
              grid={grid}
              lastMove={lastMove}
              turn={turn}
              onIntersectionClick={handleIntersectionClick}
              topMoves={topMoves}
              playAhead={playAhead}
              activePlayAheadStep={activePlayAheadStep}
              showCoordinates={true}
              interactive={!isAiThinking}
            />
          </div>

          {/* Interactive Play-Ahead Demo Component */}
          {playAhead && playAhead.length > 0 && (
            <PlayAheadDemo
              playAhead={playAhead}
              explanation={explanationData ? explanationData.explanation : null}
              activeStep={activePlayAheadStep}
              onStepChange={(step) => setActivePlayAheadStep(step)}
              onClear={() => {
                setPlayAhead([]);
                setActivePlayAheadStep(null);
              }}
            />
          )}
        </div>

        {/* Right Column: AI Tutor Coaching & Game History (5 Cols) */}
        <div className="lg:col-span-5 space-y-6">
          <TutorPanel
            onRequestHint={handleRequestHint}
            explanationData={explanationData}
            isLoading={isLoadingTutor}
            onLaunchPlayAheadDemo={() => setActivePlayAheadStep(playAhead.length)}
            vendorName={settings.vendor.toUpperCase()}
            turn={turn}
          />

          <GameSidebar
            turn={turn}
            capturedStones={capturedStones}
            moveHistory={moveHistory}
            scoreEstimate={scoreEstimate}
            gameMode={gameMode}
            playerColor={playerColor}
            isAiThinking={isAiThinking}
          />
        </div>
      </main>

      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onSaveSettings={handleSaveSettings}
      />
    </div>
  );
}
