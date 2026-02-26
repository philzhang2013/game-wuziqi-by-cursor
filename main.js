const BOARD_SIZE = 15;
const PLAYER_BLACK = 1; // 玩家
const PLAYER_WHITE = 2; // 电脑

let board = [];
let currentPlayer = PLAYER_BLACK;
let gameOver = false;
let moves = [];
let aiMoveTimeoutId = null;

const boardEl = document.getElementById("board");
const statusEl = document.getElementById("game-status");
const hintEl = document.getElementById("game-hint");
const restartBtn = document.getElementById("restart-btn");
const undoBtn = document.getElementById("undo-btn");

function initBoardState() {
  board = Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, () => 0)
  );
  currentPlayer = PLAYER_BLACK;
  gameOver = false;
  moves = [];
   if (aiMoveTimeoutId !== null) {
    clearTimeout(aiMoveTimeoutId);
    aiMoveTimeoutId = null;
  }
  updateStatusText();
}

function createBoardDom() {
  boardEl.innerHTML = "";
  for (let y = 0; y < BOARD_SIZE; y++) {
    for (let x = 0; x < BOARD_SIZE; x++) {
      const cell = document.createElement("div");
      cell.className = "cell";
      // 星位：3、7、11 交叉点
      const starIndex = [3, 7, 11];
      if (starIndex.includes(x) && starIndex.includes(y)) {
        cell.classList.add("star");
      }
      cell.dataset.x = String(x);
      cell.dataset.y = String(y);
      cell.addEventListener("click", handleCellClick);
      boardEl.appendChild(cell);
    }
  }
}

function updateStatusText(text) {
  if (text) {
    statusEl.textContent = text;
    return;
  }
  const playerText = currentPlayer === PLAYER_BLACK ? "黑子" : "白子";
  statusEl.textContent = `当前轮到：${playerText}`;
}

function handleCellClick(event) {
  if (gameOver) return;
  // 玩家只扮演黑子，白子由电脑下
  if (currentPlayer !== PLAYER_BLACK) return;
  const target = event.currentTarget;
  const x = Number(target.dataset.x);
  const y = Number(target.dataset.y);
  if (!Number.isInteger(x) || !Number.isInteger(y)) return;
  if (board[y][x] !== 0) return;

  placeStone(x, y);
  if (!gameOver) {
    if (aiMoveTimeoutId !== null) {
      clearTimeout(aiMoveTimeoutId);
    }
    aiMoveTimeoutId = setTimeout(() => {
      aiMoveTimeoutId = null;
      if (!gameOver && currentPlayer === PLAYER_WHITE) {
        performAiMove();
      }
    }, 350);
  }
}

function placeStone(x, y) {
  board[y][x] = currentPlayer;
  moves.push({ x, y, player: currentPlayer });

  renderStone(x, y, currentPlayer);
  highlightLastMove();

  const winInfo = checkWin(x, y);
  if (winInfo.win) {
    gameOver = true;
    updateStatusText(`${winInfo.player === PLAYER_BLACK ? "黑子" : "白子"} 获胜！`);
    hintEl.textContent = "点击“重新开始”可以再来一局";
    if (winInfo.line) {
      highlightWinLine(winInfo.line);
    }
    return;
  }

  if (moves.length === BOARD_SIZE * BOARD_SIZE) {
    gameOver = true;
    updateStatusText("平局！");
    hintEl.textContent = "棋盘已满，点击“重新开始”重新开局";
    return;
  }

  currentPlayer = currentPlayer === PLAYER_BLACK ? PLAYER_WHITE : PLAYER_BLACK;
  updateStatusText();
  hintEl.textContent = "点击棋盘交叉点落子";
}

function renderStone(x, y, player) {
  const selector = `.cell[data-x="${x}"][data-y="${y}"]`;
  const cell = boardEl.querySelector(selector);
  if (!cell) return;
  cell.classList.add("occupied");
  const stone = document.createElement("div");
  stone.className = "stone " + (player === PLAYER_BLACK ? "black" : "white");
  cell.innerHTML = "";
  cell.appendChild(stone);
}

function highlightLastMove() {
  const stones = boardEl.querySelectorAll(".stone");
  stones.forEach((s) => s.classList.remove("last-move"));
  const last = moves[moves.length - 1];
  if (!last) return;
  const selector = `.cell[data-x="${last.x}"][data-y="${last.y}"] .stone`;
  const lastStone = boardEl.querySelector(selector);
  if (lastStone) {
    lastStone.classList.add("last-move");
  }
}

function clearWinLineHighlight() {
  const stones = boardEl.querySelectorAll(".stone");
  stones.forEach((s) => s.classList.remove("win-line"));
}

function highlightWinLine(line) {
  clearWinLineHighlight();
  line.forEach(({ x, y }) => {
    const selector = `.cell[data-x="${x}"][data-y="${y}"] .stone`;
    const stone = boardEl.querySelector(selector);
    if (stone) {
      stone.classList.add("win-line");
    }
  });
}

function checkWin(x, y) {
  const player = board[y][x];
  if (!player) return { win: false };

  const directions = [
    { dx: 1, dy: 0 }, // 横
    { dx: 0, dy: 1 }, // 竖
    { dx: 1, dy: 1 }, // 斜 \
    { dx: 1, dy: -1 }, // 斜 /
  ];

  for (const { dx, dy } of directions) {
    const lineCoords = [{ x, y }];

    let count = 1;
    let tx = x + dx;
    let ty = y + dy;
    while (isInside(tx, ty) && board[ty][tx] === player) {
      lineCoords.push({ x: tx, y: ty });
      count++;
      tx += dx;
      ty += dy;
    }

    tx = x - dx;
    ty = y - dy;
    while (isInside(tx, ty) && board[ty][tx] === player) {
      lineCoords.unshift({ x: tx, y: ty });
      count++;
      tx -= dx;
      ty -= dy;
    }

    if (count >= 5) {
      // 只保留连续的前 5 个用于高亮
      const winLine = lineCoords.slice(0, 5);
      return { win: true, player, line: winLine };
    }
  }

  return { win: false };
}

function isInside(x, y) {
  return x >= 0 && x < BOARD_SIZE && y >= 0 && y < BOARD_SIZE;
}

function restartGame() {
  initBoardState();
  createBoardDom();
  hintEl.textContent = "你是黑子，电脑是白子，点击棋盘交叉点先手落子";
}

function undoMove() {
  if (moves.length === 0) return;

  const last = moves.pop();
  board[last.y][last.x] = 0;

  const selector = `.cell[data-x="${last.x}"][data-y="${last.y}"]`;
  const cell = boardEl.querySelector(selector);
  if (cell) {
    cell.classList.remove("occupied");
    cell.innerHTML = "";
  }

  clearWinLineHighlight();
  gameOver = false;
  currentPlayer = last.player;
  updateStatusText();
  hintEl.textContent = "已悔棋，继续落子";
  highlightLastMove();
}

function performAiMove() {
  if (gameOver) return;
  const move = findBestAiMove();
  if (!move) return;
  placeStone(move.x, move.y);
}

function findBestAiMove() {
  const empties = [];
  for (let y = 0; y < BOARD_SIZE; y++) {
    for (let x = 0; x < BOARD_SIZE; x++) {
      if (board[y][x] === 0) {
        empties.push({ x, y });
      }
    }
  }
  if (empties.length === 0) return null;

  // 1. 优先找能直接获胜的位置（电脑自己成五）
  for (const { x, y } of empties) {
    board[y][x] = PLAYER_WHITE;
    const winInfo = checkWin(x, y);
    board[y][x] = 0;
    if (winInfo.win && winInfo.player === PLAYER_WHITE) {
      return { x, y };
    }
  }

  // 2. 其次堵对方马上能成五的位置
  for (const { x, y } of empties) {
    board[y][x] = PLAYER_BLACK;
    const winInfo = checkWin(x, y);
    board[y][x] = 0;
    if (winInfo.win && winInfo.player === PLAYER_BLACK) {
      return { x, y };
    }
  }

  // 3. 否则选择离棋盘中心最近的位置
  const center = (BOARD_SIZE - 1) / 2;
  let best = empties[0];
  let bestDist = Infinity;
  for (const { x, y } of empties) {
    const dx = x - center;
    const dy = y - center;
    const dist = dx * dx + dy * dy;
    if (dist < bestDist) {
      bestDist = dist;
      best = { x, y };
    }
  }
  return best;
}

restartBtn.addEventListener("click", restartGame);
undoBtn.addEventListener("click", undoMove);

initBoardState();
createBoardDom();

