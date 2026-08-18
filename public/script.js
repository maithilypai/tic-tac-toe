const cells = Array.from(document.querySelectorAll('.cell'));
const modeButtons = Array.from(document.querySelectorAll('.mode-btn'));
const playGameButton = document.getElementById('play-game-btn');
const dashboardButton = document.getElementById('dashboard-btn');
const resetScoreButton = document.getElementById('reset-score-btn');
const restartRoundButton = document.getElementById('restart-round-btn');
const playAgainButton = document.getElementById('play-again-btn');
const backDashboardButton = document.getElementById('back-dashboard-btn');
const navLinks = Array.from(document.querySelectorAll('.nav-link'));
const scoreboardElement = document.getElementById('scoreboard');
const gameStatusElement = document.getElementById('game-status');
const dashboardScreen = document.getElementById('dashboard-screen');
const gameScreen = document.getElementById('game-screen');
const resultScreen = document.getElementById('result-screen');
const resultTitleElement = document.getElementById('result-title');
const resultSubtitleElement = document.getElementById('result-subtitle');
const resultMessageElement = document.getElementById('result-message');

const WINNING_COMBINATIONS = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6]
];

const THINK_DELAY = 450;

const state = {
  screen: 'dashboard',
  mode: 'pvp',
  board: Array(9).fill(''),
  currentPlayer: 'X',
  gameActive: false,
  winner: null,
  winningCombo: [],
  computerThinking: false,
  computerTimer: null,
  score: { X: 0, O: 0, draws: 0 }
};

const resultCopy = {
  p1win: {
    title: '🎉 PLAYER 1 WINS!',
    subtitle: "Don't worry! You can win the next game.",
    message: 'Great game! Keep playing and improve your strategy.'
  },
  p2win: {
    title: '🎉 PLAYER 2 WINS!',
    subtitle: 'Great job! Ready for another match?',
    message: 'Excellent play! You are on a winning streak.'
  },
  playerwin: {
    title: '🎉 YOU WIN!',
    subtitle: 'Excellent move! You defeated the computer.',
    message: 'Your strategy was sharp!'
  },
  computerwin: {
    title: '🤖 COMPUTER WINS!',
    subtitle: "Don't worry! You can win in the next game.",
    message: 'The computer played a strong round. Try another match.'
  },
  draw: {
    title: "🤝 IT'S A DRAW!",
    subtitle: 'That was a close game! Try again and claim the win.',
    message: 'Both sides played well. One more round?'
  }
};

function syncNavigation() {
  navLinks.forEach((link) => {
    const isActive = link.dataset.screen === state.screen;
    link.classList.toggle('active', isActive);
  });
}

function showScreen(screenName) {
  state.screen = screenName;
  dashboardScreen.classList.toggle('active', screenName === 'dashboard');
  gameScreen.classList.toggle('active', screenName === 'game');
  resultScreen.classList.toggle('active', screenName === 'result');
  syncNavigation();
}

async function fetchScore() {
  try {
    const response = await fetch('/api/score');
    if (!response.ok) {
      throw new Error('Failed to fetch score');
    }

    state.score = await response.json();
    renderScoreboard();
  } catch (error) {
    console.error('Error fetching score:', error);
  }
}

async function updateScoreOnServer(winner) {
  try {
    const response = await fetch('/api/score', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ winner })
    });

    if (!response.ok) {
      throw new Error('Failed to update score');
    }

    state.score = await response.json();
    renderScoreboard();
  } catch (error) {
    console.error('Error updating score:', error);
  }
}

async function resetScoreOnServer() {
  try {
    const response = await fetch('/api/reset', { method: 'POST' });
    if (!response.ok) {
      throw new Error('Failed to reset score');
    }

    state.score = await response.json();
    renderScoreboard();
  } catch (error) {
    console.error('Error resetting score:', error);
  }
}

function renderScoreboard() {
  if (state.mode === 'pvp') {
    scoreboardElement.innerHTML = `
      <div class="score-card x">
        <span class="score-label">PLAYER 1</span>
        <strong class="score-value">${state.score.X}</strong>
      </div>
      <div class="score-card draw">
        <span class="score-label">DRAWS</span>
        <strong class="score-value">${state.score.draws}</strong>
      </div>
      <div class="score-card o">
        <span class="score-label">PLAYER 2</span>
        <strong class="score-value">${state.score.O}</strong>
      </div>
    `;
    return;
  }

  scoreboardElement.innerHTML = `
    <div class="score-card x">
      <span class="score-label">PLAYER</span>
      <strong class="score-value">${state.score.X}</strong>
    </div>
    <div class="score-card draw">
      <span class="score-label">DRAWS</span>
      <strong class="score-value">${state.score.draws}</strong>
    </div>
    <div class="score-card o">
      <span class="score-label">COMPUTER</span>
      <strong class="score-value">${state.score.O}</strong>
    </div>
  `;
}

function updateStatus() {
  if (state.mode === 'pvp') {
    const label = state.currentPlayer === 'X' ? "Player 1's Turn" : "Player 2's Turn";
    gameStatusElement.textContent = label;
    return;
  }

  gameStatusElement.textContent = state.currentPlayer === 'X' ? "Player X's Turn" : "Computer's Turn";
}

function renderBoard() {
  cells.forEach((cell) => {
    const index = Number(cell.dataset.index);
    const value = state.board[index];
    const isWinnerCell = state.winningCombo.includes(index);

    cell.textContent = value;
    cell.classList.remove('x', 'o', 'win');

    if (value) {
      cell.classList.add(value.toLowerCase());
    }

    if (isWinnerCell) {
      cell.classList.add('win');
    }

    const isBlocked = !state.gameActive || state.computerThinking || value !== '';
    cell.disabled = isBlocked;
  });
}

function selectMode(mode) {
  state.mode = mode;
  modeButtons.forEach((button) => {
    const isActive = button.dataset.mode === mode;
    button.classList.toggle('active', isActive);
  });
  renderScoreboard();

  if (state.screen === 'game') {
    startNewRound();
  }
}

function startNewRound() {
  clearTimeout(state.computerTimer);
  state.computerTimer = null;
  state.board = Array(9).fill('');
  state.currentPlayer = 'X';
  state.gameActive = true;
  state.winner = null;
  state.winningCombo = [];
  state.computerThinking = false;
  renderBoard();
  updateStatus();
}

function checkWinner(boardState) {
  for (const combo of WINNING_COMBINATIONS) {
    const [a, b, c] = combo;
    if (boardState[a] && boardState[a] === boardState[b] && boardState[a] === boardState[c]) {
      return { winner: boardState[a], combo };
    }
  }

  if (boardState.every((cell) => cell !== '')) {
    return { winner: 'draw', combo: [] };
  }

  return null;
}

function getAvailableMoves(boardState) {
  return boardState
    .map((cell, index) => (cell === '' ? index : null))
    .filter((index) => index !== null);
}

function findBestMove(boardState) {
  const availableMoves = getAvailableMoves(boardState);

  for (const move of availableMoves) {
    const testBoard = [...boardState];
    testBoard[move] = 'O';
    if (checkWinner(testBoard)?.winner === 'O') {
      return move;
    }
  }

  for (const move of availableMoves) {
    const testBoard = [...boardState];
    testBoard[move] = 'X';
    if (checkWinner(testBoard)?.winner === 'X') {
      return move;
    }
  }

  if (boardState[4] === '') {
    return 4;
  }

  const corners = [0, 2, 6, 8].filter((index) => boardState[index] === '');
  if (corners.length > 0) {
    return corners[0];
  }

  return availableMoves[0];
}

function showResult(key) {
  const content = resultCopy[key];
  resultTitleElement.textContent = content.title;
  resultSubtitleElement.textContent = content.subtitle;
  resultMessageElement.textContent = content.message;
  showScreen('result');
}

async function finishRound(result) {
  state.gameActive = false;
  state.computerThinking = false;
  clearTimeout(state.computerTimer);
  state.computerTimer = null;

  if (result.winner === 'draw') {
    state.winningCombo = [];
    renderBoard();
    await updateScoreOnServer('draw');
    setTimeout(() => showResult('draw'), 600);
    return;
  }

  state.winner = result.winner;
  state.winningCombo = result.combo;
  renderBoard();
  await updateScoreOnServer(result.winner);

  let resultKey = 'p1win';
  if (state.mode === 'pvc') {
    resultKey = result.winner === 'X' ? 'playerwin' : 'computerwin';
  } else {
    resultKey = result.winner === 'X' ? 'p1win' : 'p2win';
  }

  setTimeout(() => showResult(resultKey), 650);
}

function triggerComputerTurn() {
  if (!state.gameActive || state.mode !== 'pvc') {
    return;
  }

  state.computerThinking = true;
  gameStatusElement.textContent = "Computer is thinking...";
  renderBoard();

  state.computerTimer = setTimeout(() => {
    const move = findBestMove(state.board);
    if (move !== undefined && state.board[move] === '') {
      state.board[move] = 'O';
      renderBoard();

      const result = checkWinner(state.board);
      if (result) {
        finishRound(result);
        return;
      }

      state.currentPlayer = 'X';
      state.computerThinking = false;
      updateStatus();
      renderBoard();
    }
  }, THINK_DELAY);
}

function handleCellClick(index) {
  if (!state.gameActive || state.board[index] || state.computerThinking) {
    return;
  }

  state.board[index] = state.currentPlayer;
  renderBoard();

  const result = checkWinner(state.board);
  if (result) {
    finishRound(result);
    return;
  }

  state.currentPlayer = state.currentPlayer === 'X' ? 'O' : 'X';
  updateStatus();

  if (state.mode === 'pvc' && state.currentPlayer === 'O') {
    triggerComputerTurn();
  }
}

playGameButton.addEventListener('click', () => {
  showScreen('game');
  startNewRound();
});

dashboardButton.addEventListener('click', () => {
  clearTimeout(state.computerTimer);
  state.computerTimer = null;
  state.computerThinking = false;
  showScreen('dashboard');
});

restartRoundButton.addEventListener('click', () => {
  startNewRound();
});

resetScoreButton.addEventListener('click', async () => {
  const shouldReset = window.confirm('Reset score to 0-0-0?');
  if (!shouldReset) {
    return;
  }

  await resetScoreOnServer();
  renderScoreboard();
});

playAgainButton.addEventListener('click', () => {
  showScreen('game');
  startNewRound();
});

backDashboardButton.addEventListener('click', () => {
  clearTimeout(state.computerTimer);
  state.computerTimer = null;
  state.computerThinking = false;
  showScreen('dashboard');
});

cells.forEach((cell) => {
  cell.addEventListener('click', () => {
    const index = Number(cell.dataset.index);
    handleCellClick(index);
  });
});

modeButtons.forEach((button) => {
  button.addEventListener('click', () => {
    selectMode(button.dataset.mode);
  });
});
navLinks.forEach((link) => {
  link.addEventListener('click', () => {
    const target = link.dataset.screen;
    if (target === 'dashboard') {
      clearTimeout(state.computerTimer);
      state.computerTimer = null;
      state.computerThinking = false;
      showScreen('dashboard');
      return;
    }

    showScreen('game');
    startNewRound();
  });
});
fetchScore();
renderScoreboard();
showScreen('dashboard');
startNewRound();
showScreen('dashboard');
