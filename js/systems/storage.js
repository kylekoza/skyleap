// Persistent high-score leaderboard via localStorage. Keeps the top scores over
// time, each stamped with the date it was achieved. Fails safe if storage is
// unavailable (private mode, etc.).
const KEY = 'skyleap.scores';
const MAX_ENTRIES = 10;

function getScores() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function getBest() {
  const s = getScores();
  return s.length ? s[0].score : 0;
}

// Records a score, returns { rank (0-based, or -1 if it didn't make the board),
// isBest, scores }.
function addScore(score) {
  score = Math.floor(score);
  const scores = getScores();
  const entry = { score, date: Date.now() };
  scores.push(entry);
  scores.sort((a, b) => b.score - a.score);
  const top = scores.slice(0, MAX_ENTRIES);

  try {
    localStorage.setItem(KEY, JSON.stringify(top));
  } catch {
    // Ignore — storage disabled.
  }

  const rank = top.indexOf(entry);
  return { rank, isBest: rank === 0 && score > 0, scores: top };
}
