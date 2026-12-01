const STORAGE_KEY = "quizChaosData";

function readData() {
  try {
    return (
      JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? {
        unlockedQuestionIds: [],
        soloLeaderboard: [],
        duelLeaderboard: [],
        gameHistory: [],
      }
    );
  } catch {
    return {
      unlockedQuestionIds: [],
      soloLeaderboard: [],
      duelLeaderboard: [],
      gameHistory: [],
    };
  }
}

function writeData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export const storage = {
  getAll() {
    return readData();
  },

  unlockQuestion(questionId) {
    const data = readData();
    if (!data.unlockedQuestionIds.includes(questionId)) {
      data.unlockedQuestionIds.push(questionId);
      writeData(data);
    }
  },

  getUnlockedQuestionIds() {
    return readData().unlockedQuestionIds;
  },

  saveSoloResult(result) {
    const data = readData();
    data.soloLeaderboard.push({ ...result, date: new Date().toISOString() });
    data.soloLeaderboard.sort((a, b) => b.score - a.score);
    data.soloLeaderboard = data.soloLeaderboard.slice(0, 20);
    data.gameHistory.push({
      type: "solo",
      ...result,
      date: new Date().toISOString(),
    });
    writeData(data);
  },

  saveDuelResult(result) {
    const data = readData();
    data.duelLeaderboard.push({ ...result, date: new Date().toISOString() });
    data.duelLeaderboard.sort((a, b) => {
      const aDiff = a.player1Score - a.player2Score;
      const bDiff = b.player1Score - b.player2Score;
      return Math.abs(bDiff) - Math.abs(aDiff);
    });
    data.duelLeaderboard = data.duelLeaderboard.slice(0, 20);
    data.gameHistory.push({
      type: "duel",
      ...result,
      date: new Date().toISOString(),
    });
    writeData(data);
  },

  getSoloLeaderboard() {
    return readData().soloLeaderboard;
  },

  getDuelLeaderboard() {
    return readData().duelLeaderboard;
  },

  resetAll() {
    localStorage.removeItem(STORAGE_KEY);
  },
};

// ── Level preference (terpisah dari data game) ──
const LEVEL_KEY = "quizChaosLevel";

export const levelStorage = {
  get() {
    return localStorage.getItem(LEVEL_KEY) || "easy";
  },
  set(level) {
    const valid = ["easy", "medium", "hard", "random"];
    if (valid.includes(level)) {
      localStorage.setItem(LEVEL_KEY, level);
    }
  },
  label(level) {
    const labels = {
      easy: "Mudah",
      medium: "Sedang",
      hard: "Sulit",
      random: "Acak",
    };
    return labels[level] ?? level;
  },
  color(level) {
    const colors = {
      easy: "mint",
      medium: "yellow",
      hard: "coral",
      random: "purple",
    };
    return colors[level] ?? "purple";
  },
};
// localStorage.clear();
