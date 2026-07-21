import { spawn } from 'child_process';
import readline from 'readline';

export class GTPBridge {
  constructor(enginePath = '/opt/homebrew/bin/gnugo', level = 8) {
    this.enginePath = enginePath;
    this.level = level;
    this.process = null;
    this.commandId = 1;
    this.pendingQueue = [];
    this.activeCommand = null;
    this.outputBuffer = '';
    this.isAvailable = false;
  }

  start() {
    try {
      this.process = spawn(this.enginePath, ['--mode', 'gtp', '--level', String(this.level)], {
        stdio: ['pipe', 'pipe', 'ignore']
      });

      this.process.on('error', (err) => {
        console.warn(`[GTP] Engine spawn error (${this.enginePath}):`, err.message);
        this.isAvailable = false;
      });

      this.process.on('exit', (code) => {
        console.log(`[GTP] Engine process exited with code ${code}`);
        this.isAvailable = false;
      });

      const rl = readline.createInterface({
        input: this.process.stdout,
        crlfDelay: Infinity
      });

      rl.on('line', (line) => {
        this.handleLine(line);
      });

      this.isAvailable = true;
      return true;
    } catch (e) {
      console.warn('[GTP] Failed to start GTP engine:', e.message);
      this.isAvailable = false;
      return false;
    }
  }

  handleLine(line) {
    if (!this.activeCommand) return;

    if (line.trim() === '') {
      if (this.outputBuffer.length > 0) {
        const fullResponse = this.outputBuffer.trim();
        const cmd = this.activeCommand;
        this.activeCommand = null;
        this.outputBuffer = '';

        if (fullResponse.startsWith('=')) {
          // Success
          const content = fullResponse.replace(/^=\s*\d*\s*/, '').trim();
          cmd.resolve(content);
        } else if (fullResponse.startsWith('?')) {
          const errMessage = fullResponse.replace(/^\?\s*\d*\s*/, '').trim();
          cmd.reject(new Error(errMessage));
        } else {
          cmd.resolve(fullResponse);
        }

        this.processNextInQueue();
      }
    } else {
      this.outputBuffer += line + '\n';
    }
  }

  processNextInQueue() {
    if (this.activeCommand || this.pendingQueue.length === 0) return;
    if (!this.process || !this.isAvailable) {
      const cmd = this.pendingQueue.shift();
      cmd.reject(new Error('GTP process not available'));
      return;
    }

    const next = this.pendingQueue.shift();
    this.activeCommand = next;
    const gtpLine = `${next.id} ${next.command}\n`;
    this.process.stdin.write(gtpLine);
  }

  sendCommand(command) {
    return new Promise((resolve, reject) => {
      const id = this.commandId++;
      this.pendingQueue.push({ id, command, resolve, reject });
      this.processNextInQueue();
    });
  }

  async initGame(boardSize = 19, komi = 6.5) {
    await this.sendCommand(`boardsize ${boardSize}`);
    await this.sendCommand(`clear_board`);
    await this.sendCommand(`komi ${komi}`);
  }

  async playMove(color, vertex) {
    return await this.sendCommand(`play ${color} ${vertex}`);
  }

  async genMove(color) {
    return await this.sendCommand(`genmove ${color}`);
  }

  async getTopMoves(count = 5) {
    try {
      const res = await this.sendCommand(`top_moves`);
      // GNU Go top_moves returns space separated pairs: vertex score vertex score ...
      const tokens = res.split(/\s+/).filter(Boolean);
      const moves = [];
      for (let i = 0; i < tokens.length; i += 2) {
        if (tokens[i] && tokens[i+1]) {
          moves.push({ vertex: tokens[i], score: parseFloat(tokens[i+1]) || 0 });
        }
      }
      return moves.slice(0, count);
    } catch {
      return [];
    }
  }

  async estimateScore() {
    try {
      return await this.sendCommand('estimate_score');
    } catch {
      return 'Unknown';
    }
  }

  async undo() {
    try {
      return await this.sendCommand('undo');
    } catch {
      return null;
    }
  }

  async stop() {
    if (this.process) {
      try {
        this.sendCommand('quit').catch(() => {});
        this.process.kill();
      } catch {}
      this.process = null;
      this.isAvailable = false;
    }
  }
}
