(() => {
  const BOARD_VIEWBOX = 300;
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const RULES = {
    3: 3,
    4: 4,
    5: 4,
  };

  const state = {
    size: 3,
    winLength: RULES[3],
    board: [],
    currentPlayer: 'O',
    gameOver: false,
    winner: null,
    winningCells: [],
  };

  const boardEl = document.getElementById('board');
  const gridLinesEl = document.getElementById('grid-lines');
  const winLineSvgEl = document.getElementById('win-line-svg');
  const statusTextEl = document.getElementById('status-text');
  const ruleHintEl = document.getElementById('rule-hint');
  const resetBtn = document.getElementById('reset-btn');
  const sizeButtons = Array.from(document.querySelectorAll('.size-btn'));

  function createSvgEl(tag, attrs = {}) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [key, value] of Object.entries(attrs)) {
      el.setAttribute(key, String(value));
    }
    return el;
  }

  function jitter(seed, amount) {
    const x = Math.sin(seed * 12.9898) * 43758.5453;
    return ((x - Math.floor(x)) - 0.5) * 2 * amount;
  }

  function setAnimatedDash(pathEl) {
    const length = Math.ceil(pathEl.getTotalLength());
    pathEl.style.strokeDasharray = String(length);
    pathEl.style.strokeDashoffset = String(length);
  }

  /**
   * 盤面のグリッド線を手書き風に描画する
   */
  function renderGridLines(size) {
    gridLinesEl.innerHTML = '';
    const cellSize = BOARD_VIEWBOX / size;
    const strokeWidth = size === 3 ? 3.8 : size === 4 ? 3.2 : 2.8;

    // 縦線
    for (let i = 1; i < size; i += 1) {
      const x = i * cellSize;
      const d = [
        `M ${(x + jitter(i * 7 + 1, 1.4)).toFixed(2)} ${3 + jitter(i * 7 + 2, 1.5)}`,
        `Q ${(x + jitter(i * 7 + 3, 2.2)).toFixed(2)} ${BOARD_VIEWBOX / 2}`,
        `${(x + jitter(i * 7 + 4, 1.4)).toFixed(2)} ${BOARD_VIEWBOX - 3 + jitter(i * 7 + 5, 1.5)}`,
      ].join(' ');

      const path = createSvgEl('path', {
        d,
        class: 'grid-line-path',
      });
      path.style.strokeWidth = String(strokeWidth);
      gridLinesEl.appendChild(path);
    }

    // 横線
    for (let i = 1; i < size; i += 1) {
      const y = i * cellSize;
      const d = [
        `M ${3 + jitter(i * 11 + 1, 1.5)} ${(y + jitter(i * 11 + 2, 1.4)).toFixed(2)}`,
        `Q ${BOARD_VIEWBOX / 2} ${(y + jitter(i * 11 + 3, 2.2)).toFixed(2)}`,
        `${BOARD_VIEWBOX - 3 + jitter(i * 11 + 4, 1.5)} ${(y + jitter(i * 11 + 5, 1.4)).toFixed(2)}`,
      ].join(' ');

      const path = createSvgEl('path', {
        d,
        class: 'grid-line-path',
      });
      path.style.strokeWidth = String(strokeWidth);
      gridLinesEl.appendChild(path);
    }
  }

  /**
   * 手書き風の「〇」SVGを生成
   */
  function createOMark(seed) {
    const svg = createSvgEl('svg', {
      viewBox: '0 0 100 100',
      class: 'mark-svg',
      'aria-hidden': 'true',
    });

    const rx = 34 + jitter(seed + 1, 2);
    const ry = 35 + jitter(seed + 2, 2);
    const cx = 50 + jitter(seed + 3, 1.8);
    const cy = 50 + jitter(seed + 4, 1.8);
    const topX = cx + jitter(seed + 5, 2.2);
    const topY = cy - ry;

    // 少しだけ閉じた先が重なる手書き風の円
    const d = [
      `M ${topX.toFixed(1)} ${topY.toFixed(1)}`,
      `C ${(cx + rx * 0.72).toFixed(1)} ${(cy - ry * 1.02).toFixed(1)}, ${(cx + rx * 1.06).toFixed(1)} ${(cy - ry * 0.36).toFixed(1)}, ${(cx + rx).toFixed(1)} ${(cy + jitter(seed + 6, 2)).toFixed(1)}`,
      `C ${(cx + rx * 0.98).toFixed(1)} ${(cy + ry * 0.74).toFixed(1)}, ${(cx + rx * 0.35).toFixed(1)} ${(cy + ry * 1.05).toFixed(1)}, ${(cx + jitter(seed + 7, 2)).toFixed(1)} ${(cy + ry).toFixed(1)}`,
      `C ${(cx - rx * 0.68).toFixed(1)} ${(cy + ry * 0.98).toFixed(1)}, ${(cx - rx * 1.05).toFixed(1)} ${(cy + ry * 0.32).toFixed(1)}, ${(cx - rx).toFixed(1)} ${(cy + jitter(seed + 8, 2)).toFixed(1)}`,
      `C ${(cx - rx * 0.96).toFixed(1)} ${(cy - ry * 0.72).toFixed(1)}, ${(cx - rx * 0.38).toFixed(1)} ${(cy - ry * 1.06).toFixed(1)}, ${(topX + 4).toFixed(1)} ${(topY + 2).toFixed(1)}`,
    ].join(' ');

    const path = createSvgEl('path', {
      d,
      class: 'mark-o-path',
    });
    path.style.strokeWidth = state.size === 5 ? '8.5' : '7.5';
    svg.appendChild(path);
    return svg;
  }

  /**
   * 手書き風の「×」SVGを生成
   */
  function createXMark(seed) {
    const svg = createSvgEl('svg', {
      viewBox: '0 0 100 100',
      class: 'mark-svg',
      'aria-hidden': 'true',
    });

    const sw = state.size === 5 ? '8.5' : '7.5';

    const d1 = [
      `M ${(22 + jitter(seed + 1, 3)).toFixed(1)} ${(21 + jitter(seed + 2, 3)).toFixed(1)}`,
      `Q ${(50 + jitter(seed + 3, 4)).toFixed(1)} ${(50 + jitter(seed + 4, 4)).toFixed(1)}`,
      `${(79 + jitter(seed + 5, 3)).toFixed(1)} ${(79 + jitter(seed + 6, 3)).toFixed(1)}`,
    ].join(' ');

    const d2 = [
      `M ${(79 + jitter(seed + 7, 3)).toFixed(1)} ${(21 + jitter(seed + 8, 3)).toFixed(1)}`,
      `Q ${(50 + jitter(seed + 9, 4)).toFixed(1)} ${(50 + jitter(seed + 10, 4)).toFixed(1)}`,
      `${(21 + jitter(seed + 11, 3)).toFixed(1)} ${(79 + jitter(seed + 12, 3)).toFixed(1)}`,
    ].join(' ');

    const p1 = createSvgEl('path', { d: d1, class: 'mark-x-path mark-x-path-1' });
    const p2 = createSvgEl('path', { d: d2, class: 'mark-x-path mark-x-path-2' });
    p1.style.strokeWidth = sw;
    p2.style.strokeWidth = sw;

    svg.appendChild(p1);
    svg.appendChild(p2);
    return svg;
  }

  /**
   * 勝利判定（横・縦・斜め）
   */
  function checkWinner(board, size, winLength, lastRow, lastCol, player) {
    const directions = [
      [0, 1],  // 横
      [1, 0],  // 縦
      [1, 1],  // 右下がり斜め
      [1, -1], // 左下がり斜め
    ];

    for (const [dr, dc] of directions) {
      const cells = [{ r: lastRow, c: lastCol }];

      // 正方向
      let r = lastRow + dr;
      let c = lastCol + dc;
      while (r >= 0 && r < size && c >= 0 && c < size && board[r][c] === player) {
        cells.push({ r, c });
        r += dr;
        c += dc;
      }

      // 逆方向
      r = lastRow - dr;
      c = lastCol - dc;
      while (r >= 0 && r < size && c >= 0 && c < size && board[r][c] === player) {
        cells.unshift({ r, c });
        r -= dr;
        c -= dc;
      }

      if (cells.length >= winLength) {
        return cells;
      }
    }

    return null;
  }

  function isBoardFull(board) {
    return board.every((row) => row.every((cell) => cell !== null));
  }

  /**
   * 勝利ラインに手書き風の赤線を引く
   */
  function drawWinningLine(cells) {
    winLineSvgEl.innerHTML = '';
    const cellSize = BOARD_VIEWBOX / state.size;
    const first = cells[0];
    const last = cells[cells.length - 1];

    const startX = (first.c + 0.5) * cellSize;
    const startY = (first.r + 0.5) * cellSize;
    const endX = (last.c + 0.5) * cellSize;
    const endY = (last.r + 0.5) * cellSize;

    const dx = endX - startX;
    const dy = endY - startY;
    const dist = Math.hypot(dx, dy) || 1;
    const ux = dx / dist;
    const uy = dy / dist;

    // 端のマスを少し突き抜けるくらいに延長
    const pad = cellSize * 0.34;
    const x1 = startX - ux * pad;
    const y1 = startY - uy * pad;
    const x2 = endX + ux * pad;
    const y2 = endY + uy * pad;

    // わずかな垂直方向のふくらみで手書き感を出す
    const midX = (x1 + x2) / 2 - uy * 3.5;
    const midY = (y1 + y2) / 2 + ux * 3.5;

    const d = `M ${x1.toFixed(2)} ${y1.toFixed(2)} Q ${midX.toFixed(2)} ${midY.toFixed(2)} ${x2.toFixed(2)} ${y2.toFixed(2)}`;
    const path = createSvgEl('path', {
      d,
      class: 'win-line-path',
    });
    path.style.strokeWidth = state.size === 3 ? '9' : state.size === 4 ? '7.5' : '6.5';

    winLineSvgEl.appendChild(path);
    setAnimatedDash(path);
  }

  function updateStatus() {
    statusTextEl.classList.remove('is-win', 'is-draw');

    if (state.winner) {
      const symbol = state.winner === 'O' ? '〇' : '×';
      const cls = state.winner === 'O' ? 'mark-o' : 'mark-x';
      statusTextEl.innerHTML = `<span class="mark-badge ${cls}">${symbol}</span> の勝ち！`;
      statusTextEl.classList.add('is-win');
    } else if (state.gameOver) {
      statusTextEl.textContent = '引き分け！';
      statusTextEl.classList.add('is-draw');
    } else {
      const symbol = state.currentPlayer === 'O' ? '〇' : '×';
      const cls = state.currentPlayer === 'O' ? 'mark-o' : 'mark-x';
      statusTextEl.innerHTML = `<span class="mark-badge ${cls}">${symbol}</span> の番です`;
    }

    ruleHintEl.textContent = `縦・横・斜めに ${state.winLength}つ 並べたら勝ち`;
    boardEl.dataset.turn = state.currentPlayer;
  }

  function getCellButton(row, col) {
    return boardEl.querySelector(`[data-row="${row}"][data-col="${col}"]`);
  }

  function disableAllCells() {
    boardEl.querySelectorAll('.cell').forEach((cell) => {
      cell.disabled = true;
    });
  }

  function handleCellClick(row, col) {
    if (state.gameOver || state.board[row][col] !== null) {
      return;
    }

    const player = state.currentPlayer;
    state.board[row][col] = player;

    const cellBtn = getCellButton(row, col);
    cellBtn.disabled = true;
    const symbolLabel = player === 'O' ? '〇' : '×';
    cellBtn.setAttribute('aria-label', `${row + 1}行${col + 1}列: ${symbolLabel}`);

    const seed = row * 31 + col * 17 + (player === 'O' ? 3 : 9);
    const markSvg = player === 'O' ? createOMark(seed) : createXMark(seed);
    cellBtn.appendChild(markSvg);
    markSvg.querySelectorAll('path').forEach((path) => setAnimatedDash(path));

    const winCells = checkWinner(state.board, state.size, state.winLength, row, col, player);

    if (winCells) {
      state.gameOver = true;
      state.winner = player;
      state.winningCells = winCells;
      disableAllCells();
      winCells.forEach(({ r, c }) => {
        const btn = getCellButton(r, c);
        if (btn) {
          btn.classList.add('is-winning-cell');
        }
      });
      drawWinningLine(winCells);
    } else if (isBoardFull(state.board)) {
      state.gameOver = true;
      disableAllCells();
    } else {
      state.currentPlayer = player === 'O' ? 'X' : 'O';
    }

    updateStatus();
  }

  function initGame(size = state.size) {
    state.size = size;
    state.winLength = RULES[size];
    state.board = Array.from({ length: size }, () => Array(size).fill(null));
    state.currentPlayer = 'O'; // 毎回「〇」が先攻
    state.gameOver = false;
    state.winner = null;
    state.winningCells = [];

    winLineSvgEl.innerHTML = '';
    renderGridLines(size);

    boardEl.innerHTML = '';
    boardEl.style.gridTemplateColumns = `repeat(${size}, 1fr)`;
    boardEl.style.gridTemplateRows = `repeat(${size}, 1fr)`;

    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'cell';
        cell.dataset.row = String(r);
        cell.dataset.col = String(c);
        cell.setAttribute('role', 'gridcell');
        cell.setAttribute('aria-label', `${r + 1}行${c + 1}列: 空`);
        cell.addEventListener('click', () => handleCellClick(r, c));
        boardEl.appendChild(cell);
      }
    }

    updateStatus();
  }

  sizeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextSize = Number(btn.dataset.size);
      sizeButtons.forEach((b) => {
        const isActive = b === btn;
        b.classList.toggle('is-active', isActive);
        b.setAttribute('aria-checked', String(isActive));
      });
      initGame(nextSize);
    });
  });

  resetBtn.addEventListener('click', () => {
    initGame(state.size);
  });

  // 初期表示
  initGame(3);
})();
