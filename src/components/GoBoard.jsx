import React, { useRef, useEffect, useState, useCallback } from 'react';

export default function GoBoard({
  boardSize = 19,
  grid = [],
  lastMove = null,
  turn = 'B',
  onIntersectionClick = () => {},
  topMoves = [],
  playAhead = [],
  activePlayAheadStep = null,
  showCoordinates = true,
  interactive = true
}) {
  const canvasRef = useRef(null);
  const [hoverCoord, setHoverCoord] = useState(null);

  // Helper to convert GTP column (A-T excluding I) to index
  const gtpToColIndex = useCallback((colChar) => {
    const code = colChar.toUpperCase().charCodeAt(0);
    let idx = code - 65;
    if (code > 73) idx -= 1; // Skip 'I'
    return idx;
  }, []);

  const colIndexToGtp = useCallback((c) => {
    let charCode = 65 + c;
    if (charCode >= 73) charCode += 1;
    return String.fromCharCode(charCode);
  }, []);

  // GTP vertex to (r, c)
  const vertexToCoords = useCallback((vertex) => {
    if (!vertex || vertex.toUpperCase() === 'PASS') return null;
    const v = vertex.trim().toUpperCase();
    const colStr = v[0];
    const rowNum = parseInt(v.slice(1), 10);
    const c = gtpToColIndex(colStr);
    const r = boardSize - rowNum;
    return { r, c };
  }, [boardSize, gtpToColIndex]);

  // Star Points calculation
  const getStarPoints = useCallback((size) => {
    if (size === 19) {
      return [
        { r: 3, c: 3 }, { r: 3, c: 9 }, { r: 3, c: 15 },
        { r: 9, c: 3 }, { r: 9, c: 9 }, { r: 9, c: 15 },
        { r: 15, c: 3 }, { r: 15, c: 9 }, { r: 15, c: 15 }
      ];
    } else if (size === 13) {
      return [
        { r: 3, c: 3 }, { r: 3, c: 9 }, { r: 6, c: 6 },
        { r: 9, c: 3 }, { r: 9, c: 9 }
      ];
    } else if (size === 9) {
      return [
        { r: 2, c: 2 }, { r: 2, c: 6 }, { r: 4, c: 4 },
        { r: 6, c: 2 }, { r: 6, c: 6 }
      ];
    }
    return [];
  }, []);

  // Draw translucent glass stone
  const drawGlassStone = useCallback((ctx, x, y, radius, color, alpha = 1.0, label = null, badge = null) => {
    ctx.save();
    ctx.globalAlpha = alpha;

    // 1. Drop Shadow onto Wood Board
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = radius * 0.4;
    ctx.shadowOffsetX = radius * 0.15;
    ctx.shadowOffsetY = radius * 0.25;

    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = color === 'B' ? 'rgba(15, 15, 18, 0.95)' : 'rgba(240, 243, 248, 0.9)';
    ctx.fill();

    // Reset shadow
    ctx.shadowColor = 'transparent';

    if (color === 'B') {
      // --- BLACK GLASS STONE ---
      // Base translucent radial gradient
      const baseGrad = ctx.createRadialGradient(
        x - radius * 0.3, y - radius * 0.3, radius * 0.1,
        x, y, radius
      );
      baseGrad.addColorStop(0, 'rgba(50, 52, 60, 0.95)');
      baseGrad.addColorStop(0.6, 'rgba(20, 22, 28, 0.92)');
      baseGrad.addColorStop(1, 'rgba(8, 10, 14, 0.98)');

      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fillStyle = baseGrad;
      ctx.fill();

      // Bottom Refraction Caustic Arc (gives translucency look)
      const refrGrad = ctx.createRadialGradient(
        x, y + radius * 0.5, radius * 0.2,
        x, y + radius * 0.5, radius * 0.7
      );
      refrGrad.addColorStop(0, 'rgba(100, 140, 180, 0.35)');
      refrGrad.addColorStop(0.5, 'rgba(50, 80, 120, 0.15)');
      refrGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

      ctx.beginPath();
      ctx.arc(x, y, radius * 0.9, 0, Math.PI * 2);
      ctx.fillStyle = refrGrad;
      ctx.fill();

      // Top Glass Specular Highlight (Curved Shine)
      const shineGrad = ctx.createLinearGradient(
        x - radius * 0.5, y - radius * 0.8,
        x + radius * 0.3, y + radius * 0.1
      );
      shineGrad.addColorStop(0, 'rgba(255, 255, 255, 0.65)');
      shineGrad.addColorStop(0.4, 'rgba(255, 255, 255, 0.2)');
      shineGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');

      ctx.beginPath();
      ctx.ellipse(
        x - radius * 0.22, y - radius * 0.32,
        radius * 0.45, radius * 0.22,
        -Math.PI / 6, 0, Math.PI * 2
      );
      ctx.fillStyle = shineGrad;
      ctx.fill();

      // Outer glass rim border
      ctx.beginPath();
      ctx.arc(x, y, radius - 0.5, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.lineWidth = 1;
      ctx.stroke();

    } else {
      // --- WHITE GLASS STONE ---
      // Translucent Opal/Milk Glass Radial Gradient
      const baseGrad = ctx.createRadialGradient(
        x - radius * 0.25, y - radius * 0.3, radius * 0.05,
        x, y, radius
      );
      baseGrad.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
      baseGrad.addColorStop(0.5, 'rgba(240, 244, 250, 0.92)');
      baseGrad.addColorStop(0.85, 'rgba(215, 225, 238, 0.88)');
      baseGrad.addColorStop(1, 'rgba(180, 195, 215, 0.82)');

      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fillStyle = baseGrad;
      ctx.fill();

      // Top Glass Highlight
      const shineGrad = ctx.createLinearGradient(
        x - radius * 0.4, y - radius * 0.7,
        x + radius * 0.2, y + radius * 0.2
      );
      shineGrad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      shineGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.4)');
      shineGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');

      ctx.beginPath();
      ctx.ellipse(
        x - radius * 0.25, y - radius * 0.35,
        radius * 0.42, radius * 0.2,
        -Math.PI / 6, 0, Math.PI * 2
      );
      ctx.fillStyle = shineGrad;
      ctx.fill();

      // Inner refraction ring
      ctx.beginPath();
      ctx.arc(x, y, radius - 1, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(160, 180, 210, 0.4)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // Optional Label / Step Number on Stone
    if (label !== null) {
      ctx.font = `bold ${Math.round(radius * 0.9)}px 'Plus Jakarta Sans', sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = color === 'B' ? '#ffffff' : '#1a1a1a';
      ctx.shadowColor = color === 'B' ? 'rgba(0,0,0,0.8)' : 'rgba(255,255,255,0.8)';
      ctx.shadowBlur = 3;
      ctx.fillText(String(label), x, y + 1);
      ctx.shadowColor = 'transparent';
    }

    // Optional Candidate Badge
    if (badge) {
      ctx.beginPath();
      ctx.arc(x, y, radius * 0.55, 0, Math.PI * 2);
      ctx.fillStyle = badge.bgColor || '#d97706';
      ctx.fill();

      ctx.font = `bold ${Math.round(radius * 0.65)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = badge.textColor || '#ffffff';
      ctx.fillText(String(badge.text), x, y + 1);
    }

    ctx.restore();
  }, []);

  // Render Full Canvas Board
  const renderBoard = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const width = canvas.width;
    const height = canvas.height;
    const dpr = window.devicePixelRatio || 1;

    ctx.clearRect(0, 0, width, height);

    // Padding for coordinates
    const margin = showCoordinates ? Math.round(width * 0.07) : Math.round(width * 0.04);
    const boardWidth = width - margin * 2;
    const cellSize = boardWidth / (boardSize - 1);
    const stoneRadius = cellSize * 0.47;

    // --- 1. Wood Board Texture & Background ---
    const woodGrad = ctx.createLinearGradient(0, 0, width, height);
    woodGrad.addColorStop(0, '#e5a35c');
    woodGrad.addColorStop(0.3, '#dba058');
    woodGrad.addColorStop(0.7, '#cc8f4a');
    woodGrad.addColorStop(1, '#b87c38');

    // Rounded Wood Table Outer Shadow & Border
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
    ctx.shadowBlur = 20;
    ctx.shadowOffsetY = 10;

    ctx.beginPath();
    ctx.roundRect(4, 4, width - 8, height - 8, 16);
    ctx.fillStyle = woodGrad;
    ctx.fill();
    ctx.restore();

    // Subtle Wood Grain Simulation Lines
    ctx.save();
    ctx.globalAlpha = 0.04;
    ctx.strokeStyle = '#3e2207';
    ctx.lineWidth = 1.5;
    for (let i = 10; i < height; i += 8) {
      ctx.beginPath();
      ctx.moveTo(0, i + Math.sin(i * 0.05) * 4);
      ctx.lineTo(width, i + Math.cos(i * 0.03) * 6);
      ctx.stroke();
    }
    ctx.restore();

    // Wood Bevel Edge Ring
    ctx.beginPath();
    ctx.roundRect(6, 6, width - 12, height - 12, 14);
    ctx.strokeStyle = 'rgba(255, 230, 180, 0.25)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // --- 2. Grid Lines ---
    ctx.save();
    ctx.strokeStyle = '#2b1b0c';
    ctx.lineWidth = Math.max(1, Math.round(dpr * 0.8));

    // Outer Grid Border Line (thick)
    ctx.strokeRect(margin, margin, boardWidth, boardWidth);

    // Inner Grid Lines
    for (let i = 0; i < boardSize; i++) {
      const pos = margin + i * cellSize;

      // Vertical line
      ctx.beginPath();
      ctx.moveTo(pos, margin);
      ctx.lineTo(pos, margin + boardWidth);
      ctx.stroke();

      // Horizontal line
      ctx.beginPath();
      ctx.moveTo(margin, pos);
      ctx.lineTo(margin + boardWidth, pos);
      ctx.stroke();
    }

    // --- 3. Star Points (Hoshi) ---
    const starPoints = getStarPoints(boardSize);
    for (const sp of starPoints) {
      const sx = margin + sp.c * cellSize;
      const sy = margin + sp.r * cellSize;
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(2.5, cellSize * 0.09), 0, Math.PI * 2);
      ctx.fillStyle = '#2b1b0c';
      ctx.fill();
    }

    // --- 4. Coordinates (Letters A-T & Numbers 1-19) ---
    if (showCoordinates) {
      ctx.font = `600 ${Math.round(cellSize * 0.38)}px 'Plus Jakarta Sans', sans-serif`;
      ctx.fillStyle = '#4a3219';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let i = 0; i < boardSize; i++) {
        const pos = margin + i * cellSize;
        const colLetter = colIndexToGtp(i);
        const rowNumber = String(boardSize - i);

        // Top & Bottom Columns
        ctx.fillText(colLetter, pos, margin * 0.45);
        ctx.fillText(colLetter, pos, height - margin * 0.45);

        // Left & Right Rows
        ctx.fillText(rowNumber, margin * 0.45, pos);
        ctx.fillText(rowNumber, width - margin * 0.45, pos);
      }
    }

    // --- 5. Placed Stones ---
    for (let r = 0; r < boardSize; r++) {
      for (let c = 0; c < boardSize; c++) {
        const stoneColor = grid[r * boardSize + c];
        if (stoneColor) {
          const sx = margin + c * cellSize;
          const sy = margin + r * cellSize;
          drawGlassStone(ctx, sx, sy, stoneRadius, stoneColor);
        }
      }
    }

    // --- 6. Last Move Indicator Ring ---
    if (lastMove && !lastMove.pass) {
      const { r, c } = lastMove;
      if (r >= 0 && r < boardSize && c >= 0 && c < boardSize) {
        const lx = margin + c * cellSize;
        const ly = margin + r * cellSize;
        const stoneColor = grid[r * boardSize + c] || lastMove.color;

        ctx.save();
        ctx.beginPath();
        ctx.arc(lx, ly, stoneRadius * 0.45, 0, Math.PI * 2);
        ctx.strokeStyle = stoneColor === 'B' ? '#fbbf24' : '#2563eb';
        ctx.lineWidth = 2.5;
        ctx.shadowColor = stoneColor === 'B' ? '#f59e0b' : '#3b82f6';
        ctx.shadowBlur = 8;
        ctx.stroke();
        ctx.restore();
      }
    }

    // --- 7. Play-Ahead Variation Overlay ---
    if (playAhead && playAhead.length > 0) {
      const maxStep = activePlayAheadStep !== null ? activePlayAheadStep : playAhead.length;

      for (let i = 0; i < maxStep; i++) {
        const item = playAhead[i];
        if (!item || !item.coords) continue;
        const { r, c } = item.coords;
        const vx = margin + c * cellSize;
        const vy = margin + r * cellSize;

        // Draw translucent variation ghost stone
        drawGlassStone(ctx, vx, vy, stoneRadius, item.color, 0.82, item.step);
      }
    }

    // --- 8. Top Candidate Move Suggestions (Badges) ---
    if (topMoves && topMoves.length > 0 && (!playAhead || playAhead.length === 0)) {
      topMoves.forEach((moveObj, idx) => {
        const coords = vertexToCoords(moveObj.vertex);
        if (!coords) return;
        const { r, c } = coords;
        const tx = margin + c * cellSize;
        const ty = margin + r * cellSize;

        // Skip if intersection already has stone
        if (grid[r * boardSize + c]) return;

        const badgeColor = idx === 0 ? '#d97706' : idx === 1 ? '#2563eb' : '#059669';
        drawGlassStone(ctx, tx, ty, stoneRadius, turn, 0.65, null, {
          text: String(idx + 1),
          bgColor: badgeColor
        });
      });
    }

    // --- 9. Hover Ghost Stone ---
    if (interactive && hoverCoord && !grid[hoverCoord.r * boardSize + hoverCoord.c]) {
      const hx = margin + hoverCoord.c * cellSize;
      const hy = margin + hoverCoord.r * cellSize;
      drawGlassStone(ctx, hx, hy, stoneRadius, turn, 0.45);
    }

    ctx.restore();
  }, [
    boardSize,
    grid,
    lastMove,
    turn,
    topMoves,
    playAhead,
    activePlayAheadStep,
    showCoordinates,
    interactive,
    hoverCoord,
    getStarPoints,
    colIndexToGtp,
    vertexToCoords,
    drawGlassStone
  ]);

  // Handle Canvas Resizing & DPR setup
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleResize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;

      const size = Math.min(parent.clientWidth - 16, 680);
      const dpr = window.devicePixelRatio || 1;

      if (canvas.width !== Math.floor(size * dpr) || canvas.height !== Math.floor(size * dpr)) {
        canvas.style.width = `${size}px`;
        canvas.style.height = `${size}px`;
        canvas.width = Math.floor(size * dpr);
        canvas.height = Math.floor(size * dpr);
      }

      renderBoard();
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [boardSize, showCoordinates, renderBoard]);

  // Ensure board redraws immediately whenever state or renderBoard changes
  useEffect(() => {
    renderBoard();
  }, [renderBoard]);

  // Mouse / Touch Interaction mapping
  const getCanvasCoords = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;

    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;

    const x = (clientX - rect.left) * (canvas.width / rect.width);
    const y = (clientY - rect.top) * (canvas.height / rect.height);

    const margin = showCoordinates ? Math.round(canvas.width * 0.07) : Math.round(canvas.width * 0.04);
    const boardWidth = canvas.width - margin * 2;
    const cellSize = boardWidth / (boardSize - 1);

    const c = Math.round((x - margin) / cellSize);
    const r = Math.round((y - margin) / cellSize);

    if (r >= 0 && r < boardSize && c >= 0 && c < boardSize) {
      return { r, c };
    }
    return null;
  };

  const handleMouseMove = (e) => {
    if (!interactive) return;
    const coords = getCanvasCoords(e);
    if (coords) {
      if (!hoverCoord || hoverCoord.r !== coords.r || hoverCoord.c !== coords.c) {
        setHoverCoord(coords);
      }
    } else {
      setHoverCoord(null);
    }
  };

  const handleMouseLeave = () => {
    setHoverCoord(null);
  };

  const handleClick = (e) => {
    if (!interactive) return;
    const coords = getCanvasCoords(e);
    if (coords) {
      onIntersectionClick(coords.r, coords.c, colIndexToGtp(coords.c) + (boardSize - coords.r));
    }
  };

  return (
    <div className="relative flex justify-center items-center w-full select-none">
      <canvas
        ref={canvasRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onClick={handleClick}
        className="cursor-pointer rounded-2xl shadow-2xl transition-transform duration-200 hover:scale-[1.002]"
      />
    </div>
  );
}
