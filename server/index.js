import express from 'express';
import cors from 'cors';
import { GTPBridge } from './gtpBridge.js';
import { GoBoardEngine } from './jsGoEngine.js';
import { generateMoveExplanation } from './llmService.js';

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3001;
let gtpEnginePath = '/opt/homebrew/bin/gnugo';
let gtpLevel = 8;

let gtp = new GTPBridge(gtpEnginePath, gtpLevel);
let jsEngine = new GoBoardEngine(19);
let currentBoardSize = 19;
let currentKomi = 6.5;

// Start GTP bridge initially
gtp.start();

// Status endpoint
app.get('/api/status', async (req, res) => {
  res.json({
    gtpAvailable: gtp.isAvailable,
    enginePath: gtpEnginePath,
    level: gtpLevel,
    boardSize: currentBoardSize,
    komi: currentKomi
  });
});

// Update GNU Go Settings
app.post('/api/settings/engine', async (req, res) => {
  const { path, level } = req.body;
  if (path) gtpEnginePath = path;
  if (level !== undefined) gtpLevel = parseInt(level, 10);

  await gtp.stop();
  gtp = new GTPBridge(gtpEnginePath, gtpLevel);
  const started = gtp.start();

  if (started) {
    try {
      await gtp.initGame(currentBoardSize, currentKomi);
    } catch (e) {
      console.warn('Failed to re-init game on engine update:', e.message);
    }
  }

  res.json({ success: started, gtpAvailable: gtp.isAvailable });
});

// Init New Game
app.post('/api/game/init', async (req, res) => {
  const { boardSize = 19, komi = 6.5 } = req.body;
  currentBoardSize = parseInt(boardSize, 10);
  currentKomi = parseFloat(komi);

  jsEngine = new GoBoardEngine(currentBoardSize);

  let gtpSuccess = false;
  if (gtp.isAvailable) {
    try {
      await gtp.initGame(currentBoardSize, currentKomi);
      gtpSuccess = true;
    } catch (err) {
      console.warn('GTP init error:', err.message);
    }
  }

  res.json({
    success: true,
    boardSize: currentBoardSize,
    komi: currentKomi,
    gtpAvailable: gtpSuccess
  });
});

// Play Move
app.post('/api/game/play', async (req, res) => {
  const { color = 'B', vertex } = req.body;

  // Execute move in JS Engine
  const jsRes = jsEngine.playMove(vertex, color);

  if (!jsRes.success) {
    return res.status(400).json({ success: false, reason: jsRes.reason });
  }

  // Sync to GTP if active
  if (gtp.isAvailable) {
    try {
      await gtp.playMove(color, vertex);
    } catch (e) {
      console.warn('GTP sync move error:', e.message);
    }
  }

  res.json({
    success: true,
    vertex: jsRes.vertex,
    color,
    captured: jsRes.captured,
    capturedTotal: jsEngine.capturedStones,
    lastMove: jsEngine.lastMove,
    grid: jsEngine.grid
  });
});

// Genmove (AI plays move)
app.post('/api/game/genmove', async (req, res) => {
  const { color = 'W' } = req.body;
  let chosenVertex = null;

  if (gtp.isAvailable) {
    try {
      chosenVertex = await gtp.genMove(color);
    } catch (e) {
      console.warn('GTP genmove failed, falling back to JS Engine:', e.message);
    }
  }

  if (!chosenVertex || chosenVertex === 'PASS' || chosenVertex === 'resign') {
    const fallbackMoves = jsEngine.getLegalMovesWithScores(color, 1);
    if (fallbackMoves.length > 0) {
      chosenVertex = fallbackMoves[0].vertex;
    } else {
      chosenVertex = 'PASS';
    }
  }

  // Play chosen move in JS Engine
  const jsRes = jsEngine.playMove(chosenVertex, color);

  res.json({
    success: jsRes.success,
    vertex: chosenVertex,
    color,
    captured: jsRes.captured || 0,
    capturedTotal: jsEngine.capturedStones,
    grid: jsEngine.grid,
    lastMove: jsEngine.lastMove,
    pass: chosenVertex.toUpperCase() === 'PASS',
    resign: chosenVertex.toLowerCase() === 'resign'
  });
});

// Get Hints, Play-Ahead Demo, and LLM Explanation
app.post('/api/game/suggest', async (req, res) => {
  const {
    color = 'B',
    vendor = 'heuristic',
    apiKey = '',
    moveNumber = 1,
    userQuestion = ''
  } = req.body;

  let topCandidateMoves = [];

  // Get candidates from GNU Go GTP if available
  if (gtp.isAvailable) {
    try {
      topCandidateMoves = await gtp.getTopMoves(5);
    } catch (e) {
      console.warn('GTP getTopMoves error:', e.message);
    }
  }

  // Fallback / complement from JS Go Engine
  if (topCandidateMoves.length === 0) {
    topCandidateMoves = jsEngine.getLegalMovesWithScores(color, 5);
  }

  // Filter out any candidates that are already occupied on the board
  topCandidateMoves = topCandidateMoves.filter(m => {
    const coords = jsEngine.gtpToCoords(m.vertex);
    if (!coords) return false;
    const idx = jsEngine.index(coords.r, coords.c);
    return idx >= 0 && jsEngine.grid[idx] === null;
  });

  if (topCandidateMoves.length === 0) {
    return res.json({
      success: false,
      reason: 'No valid moves found'
    });
  }

  const bestMove = topCandidateMoves[0].vertex;

  // Generate Play-Ahead Demonstration (4-8 moves forward sequence)
  const playAheadSequence = jsEngine.simulatePlayAhead(bestMove, color, 6);

  // Generate Natural English Explanation (via LLM or Heuristic)
  const explanationObj = await generateMoveExplanation({
    vendor,
    apiKey,
    boardSize: currentBoardSize,
    moveColor: color,
    suggestedMove: bestMove,
    topMoves: topCandidateMoves,
    playAhead: playAheadSequence,
    capturedStones: jsEngine.capturedStones,
    moveNumber,
    userQuestion
  });

  res.json({
    success: true,
    suggestedMove: bestMove,
    topMoves: topCandidateMoves,
    playAhead: playAheadSequence,
    explanation: explanationObj
  });
});

// Undo
app.post('/api/game/undo', async (req, res) => {
  const { count = 1 } = req.body;

  for (let i = 0; i < count; i++) {
    if (jsEngine.history.length > 0) {
      jsEngine.history.pop();
      jsEngine.grid = jsEngine.history.length > 0 ? [...jsEngine.history[jsEngine.history.length - 1]] : Array(currentBoardSize * currentBoardSize).fill(null);
    }
    if (gtp.isAvailable) {
      try {
        await gtp.undo();
      } catch (e) {}
    }
  }

  res.json({
    success: true,
    grid: jsEngine.grid,
    capturedTotal: jsEngine.capturedStones
  });
});

// Score Estimation
app.post('/api/game/estimate', async (req, res) => {
  let est = 'Unknown';
  if (gtp.isAvailable) {
    try {
      est = await gtp.estimateScore();
    } catch (e) {}
  }
  res.json({ success: true, estimate: est });
});

app.listen(PORT, () => {
  console.log(`[Go Tutor Backend] Server running at http://localhost:${PORT}`);
});
