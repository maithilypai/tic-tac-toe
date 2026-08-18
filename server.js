const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

let score = {
  X: 0,
  O: 0,
  draws: 0
};

app.get('/api/score', (req, res) => {
  res.json(score);
});

app.post('/api/score', (req, res) => {
  const { winner } = req.body || {};

  if (winner === 'X') {
    score.X += 1;
  } else if (winner === 'O') {
    score.O += 1;
  } else if (winner === 'draw') {
    score.draws += 1;
  } else {
    return res.status(400).json({ error: 'Invalid winner value' });
  }

  return res.json(score);
});

app.post('/api/reset', (req, res) => {
  score = {
    X: 0,
    O: 0,
    draws: 0
  };

  res.json(score);
});

const publicDir = path.join(__dirname, 'public');
app.use(express.static(publicDir));

app.get('*', (req, res) => {
  res.sendFile(path.join(publicDir, 'index.html'));
});

app.listen(PORT, () => {
  console.log('Tic-Tac-Toe server running at http://localhost:3000');
});
