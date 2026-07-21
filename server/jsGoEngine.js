// JS Go Engine for fallback, state validation, and variation play-ahead generation

export class GoBoardEngine {
  constructor(size = 19) {
    this.size = size;
    this.grid = Array(size * size).fill(null); // 'B', 'W', or null
    this.history = []; // Array of previous grid snapshots for Ko & undo
    this.capturedStones = { B: 0, W: 0 };
    this.lastMove = null;
  }

  clone() {
    const copy = new GoBoardEngine(this.size);
    copy.grid = [...this.grid];
    copy.capturedStones = { ...this.capturedStones };
    copy.lastMove = this.lastMove ? { ...this.lastMove } : null;
    copy.history = [...this.history];
    return copy;
  }

  index(r, c) {
    if (r < 0 || r >= this.size || c < 0 || c >= this.size) return -1;
    return r * this.size + c;
  }

  coordsFromIdx(idx) {
    const r = Math.floor(idx / this.size);
    const c = idx % this.size;
    return { r, c };
  }

  gtpToCoords(vertex) {
    if (!vertex || vertex.toUpperCase() === 'PASS') return null;
    const v = vertex.trim().toUpperCase();
    const colStr = v[0];
    const rowStr = v.slice(1);

    // Skip 'I' in GTP column notation (A B C D E F G H J K L M N O P Q R S T)
    let c = colStr.charCodeAt(0) - 65;
    if (colStr > 'I') c -= 1;

    const rowNum = parseInt(rowStr, 10);
    const r = this.size - rowNum;
    return { r, c };
  }

  coordsToGtp(r, c) {
    if (r < 0 || r >= this.size || c < 0 || c >= this.size) return 'PASS';
    let colCharCode = 65 + c;
    if (colCharCode >= 73) colCharCode += 1; // Skip 'I'
    const colStr = String.fromCharCode(colCharCode);
    const rowNum = this.size - r;
    return `${colStr}${rowNum}`;
  }

  getNeighbors(r, c) {
    const neighbors = [];
    const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < this.size && nc >= 0 && nc < this.size) {
        neighbors.push({ r: nr, c: nc, idx: this.index(nr, nc) });
      }
    }
    return neighbors;
  }

  getGroupAndLiberties(r, c) {
    const idx = this.index(r, c);
    const color = this.grid[idx];
    if (!color) return { group: [], liberties: new Set() };

    const visited = new Set();
    const group = [];
    const liberties = new Set();
    const queue = [{ r, c }];
    visited.add(idx);

    while (queue.length > 0) {
      const curr = queue.shift();
      const currIdx = this.index(curr.r, curr.c);
      group.push(currIdx);

      for (const n of this.getNeighbors(curr.r, curr.c)) {
        const nColor = this.grid[n.idx];
        if (nColor === null) {
          liberties.add(n.idx);
        } else if (nColor === color && !visited.has(n.idx)) {
          visited.add(n.idx);
          queue.push({ r: n.r, c: n.c });
        }
      }
    }

    return { group, liberties };
  }

  playMove(r, c, color) {
    if (typeof r === 'string') {
      // Overloaded signature: playMove(vertex, color)
      color = c || 'B';
      const coords = this.gtpToCoords(r);
      if (!coords) {
        // Pass
        this.history.push([...this.grid]);
        this.lastMove = { pass: true, color };
        return { success: true, captured: 0, pass: true };
      }
      r = coords.r;
      c = coords.c;
    }

    const idx = this.index(r, c);
    if (idx < 0 || this.grid[idx] !== null) {
      return { success: false, reason: 'Intersection occupied or out of bounds' };
    }

    const opponent = color === 'B' ? 'W' : 'B';
    const nextGrid = [...this.grid];
    nextGrid[idx] = color;

    // Check captured enemy groups
    let capturedIndices = [];
    const neighbors = this.getNeighbors(r, c);
    
    // Create temporary board state to check captures
    this.grid[idx] = color;
    for (const n of neighbors) {
      if (this.grid[n.idx] === opponent) {
        const { group, liberties } = this.getGroupAndLiberties(n.r, n.c);
        if (liberties.size === 0) {
          capturedIndices.push(...group);
        }
      }
    }

    // Remove captured stones
    for (const capIdx of capturedIndices) {
      this.grid[capIdx] = null;
    }

    // Check if player's own group has liberties (suicide rule)
    const { liberties: ownLiberties } = this.getGroupAndLiberties(r, c);
    if (ownLiberties.size === 0) {
      // Revert
      this.grid[idx] = null;
      for (const capIdx of capturedIndices) {
        this.grid[capIdx] = opponent;
      }
      return { success: false, reason: 'Suicidal move' };
    }

    // Ko Rule check
    const currentBoardStr = this.grid.join('');
    if (this.history.length > 0 && this.history[this.history.length - 1].join('') === currentBoardStr) {
      // Revert
      this.grid[idx] = null;
      for (const capIdx of capturedIndices) {
        this.grid[capIdx] = opponent;
      }
      return { success: false, reason: 'Ko rule violation' };
    }

    // Move is valid!
    this.history.push([...this.grid]);
    this.capturedStones[color] += capturedIndices.length;
    this.lastMove = { r, c, color, vertex: this.coordsToGtp(r, c) };

    return {
      success: true,
      captured: capturedIndices.length,
      vertex: this.coordsToGtp(r, c),
      r,
      c
    };
  }

  // Find candidate moves with heuristic scoring
  getLegalMovesWithScores(color, limit = 5) {
    const moves = [];
    const opponent = color === 'B' ? 'W' : 'B';
    const half = Math.floor(this.size / 2);

    for (let r = 0; r < this.size; r++) {
      for (let c = 0; c < this.size; c++) {
        if (this.grid[this.index(r, c)] !== null) continue;

        // Test move on clone
        const sim = this.clone();
        const res = sim.playMove(r, c, color);
        if (!res.success) continue;

        let score = 0;

        // Captures score
        score += res.captured * 15;

        // Opening / Star point / Edge positioning
        const edgeR = Math.min(r, this.size - 1 - r);
        const edgeC = Math.min(c, this.size - 1 - c);
        
        if (edgeR === 3 && edgeC === 3) score += 8; // 4-4 star point
        else if (edgeR === 2 && edgeC === 3) score += 7; // 3-4 point
        else if (edgeR === 2 && edgeC === 2) score += 6; // 3-3 point
        else if (edgeR === 0 || edgeC === 0) score -= 4; // 1st line usually poor early
        else if (edgeR === 1 || edgeC === 1) score += 1;

        // Liberties of move group
        const { liberties, group } = sim.getGroupAndLiberties(r, c);
        if (liberties.size === 1) score -= 12; // Atari warning
        else if (liberties.size === 2) score += 1;
        else if (liberties.size >= 4) score += 4;

        // Neighbor influence (connecting or attacking)
        for (const n of this.getNeighbors(r, c)) {
          const nColor = this.grid[n.idx];
          if (nColor === opponent) {
            const { liberties: enemyLibs } = this.getGroupAndLiberties(n.r, n.c);
            if (enemyLibs.size === 1) score += 18; // Capture opportunity!
            else if (enemyLibs.size === 2) score += 6; // Pressure
          } else if (nColor === color) {
            const { liberties: friendLibs } = this.getGroupAndLiberties(n.r, n.c);
            if (friendLibs.size === 1) score += 14; // Save group from atari!
            else score += 3;
          }
        }

        moves.push({ vertex: this.coordsToGtp(r, c), r, c, score });
      }
    }

    moves.sort((a, b) => b.score - a.score);
    return moves.slice(0, limit);
  }

  // Simulate play-ahead sequence (N moves forward)
  simulatePlayAhead(startVertex, startColor, depth = 6) {
    const variation = [];
    const sim = this.clone();

    let currColor = startColor;
    let currVertex = startVertex;

    for (let step = 0; step < depth; step++) {
      if (!currVertex) break;
      const res = sim.playMove(currVertex, currColor);
      if (!res.success) break;

      variation.push({
        step: step + 1,
        color: currColor,
        vertex: currVertex,
        coords: sim.gtpToCoords(currVertex),
        captured: res.captured
      });

      // Switch color and pick best response
      currColor = currColor === 'B' ? 'W' : 'B';
      const bestResponses = sim.getLegalMovesWithScores(currColor, 1);
      if (bestResponses.length === 0) break;
      currVertex = bestResponses[0].vertex;
    }

    return variation;
  }
}
