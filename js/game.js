import { questions, getDifficultyBand } from "./data/questions.js";
import { storage } from "./storage.js";

const SOLO_BANDS = ["easy", "easy", "easy", "medium", "medium", "medium", "medium", "hard", "hard", "hard"];
const DUEL_BANDS = [...SOLO_BANDS];

function shuffle(items) {
  const res = [...items];
  for (let i = res.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [res[i], res[j]] = [res[j], res[i]];
  }
  return res;
}

function publicQuestion(q) {
  return q ? { id: q.id, category: q.category, difficulty: q.difficulty, question: q.question, options: [...q.options], points: q.points, hint: q.hint } : null;
}

function pointsFor(q, hintUsed) {
  return hintUsed ? Math.round(q.points / 2) : q.points;
}

// Efek Buff & Debuff
const BASE_BUFF = [
  { id: "wifi-dewa", type: "buff", name: "Wi-Fi Dewa", description: "Poin x2!", pointMultiplier: 2, timeDelta: 0 },
  { id: "kopi-roket", type: "buff", name: "Kopi Roket", description: "Waktu +8 dtk & poin x5.", pointMultiplier: 5, timeDelta: 8 },
  { id: "dukun-matematika", type: "buff", name: "Dukun Matematika", description: "Poin +50%.", pointMultiplier: 1.5, timeDelta: 0 },
  { id: "jimat-keberuntungan", type: "buff", name: "Jimat Keberuntungan", description: "Waktu +5 dtk & poin +25%.", pointMultiplier: 1.25, timeDelta: 5 },
];

const BASE_DEBUFF = [
  { id: "siput-wifi", type: "debuff", name: "Wi-Fi Siput", description: "Waktu -10 dtk.", pointMultiplier: 1, timeDelta: -10 },
  { id: "pajak-poin", type: "debuff", name: "Pajak Jawaban", description: "Poin -30%.", pointMultiplier: 0.7, timeDelta: 0 },
  { id: "kulkas-otak", type: "debuff", name: "Otak Masuk Kulkas", description: "Waktu -4 dtk & poin -20%.", pointMultiplier: 0.8, timeDelta: -4 },
  { id: "beban-semesta", type: "debuff", name: "Beban Semesta", description: "Waktu -12 dtk.", pointMultiplier: 1, timeDelta: -12 },
];

const SOLO_BUFF = [
  { id: "teropong", type: "buff", name: "Teropong", description: "Hint gratis.", pointMultiplier: 1, timeDelta: 0, revealHint: true },
  { id: "kucing-hoki", type: "buff", name: "Kucing Hoki", description: "Bonus 15 poin jika salah.", pointMultiplier: 1, timeDelta: 0, wrongAnswerBonus: 15 },
  { id: "magnet-poin", type: "buff", name: "Magnet Poin", description: "Bonus 10 poin jika benar.", pointMultiplier: 1, timeDelta: 0, correctBonus: 10 },
  { id: "sedekah-pizza", type: "buff", name: "Sedekah Pizza", description: "Bonus 20 poin jika benar.", pointMultiplier: 1, timeDelta: 0, correctBonus: 20 },
  { id: "perisai", type: "buff", name: "Perisai", description: "Waktu +4 dtk.", pointMultiplier: 1, timeDelta: 4, timeoutPenalty: 0 },
];

const SOLO_DEBUFF = [
  { id: "panci", type: "debuff", name: "Timpuk Panci", description: "Waktu -3 dtk.", pointMultiplier: 1, timeDelta: -3 },
  { id: "sinyal-regal", type: "debuff", name: "Sinyal Regal", description: "Waktu -5 dtk.", pointMultiplier: 1, timeDelta: -5 },
  { id: "bocor-alus", type: "debuff", name: "Bocor Alus", description: "Timeout kurangi 10 poin.", pointMultiplier: 1, timeDelta: 0, timeoutPenalty: 10 },
  { id: "radio-rusak", type: "debuff", name: "Radio Rusak", description: "Poin soal -15%.", pointMultiplier: 0.85, timeDelta: 0 },
  { id: "es-batu", type: "debuff", name: "Es Batu", description: "Waktu -8 dtk.", pointMultiplier: 0.9, timeDelta: -8 },
  { id: "jurang", type: "debuff", name: "Masuk Jurang", description: "Salah 3x reset skor ke 0.", pointMultiplier: 1, timeDelta: 0, resetOnThirdWrong: true },
];

const TEXT_DEBUFF = [
  { id: "german", type: "debuff", name: "Jerman", description: "Bahasa Jerman. Waktu -2 dtk.", pointMultiplier: 1, timeDelta: -2, textMode: "german" },
  { id: "japanese", type: "debuff", name: "Wibu Mode", description: "Katakana. Waktu -2 dtk.", pointMultiplier: 1, timeDelta: -2, textMode: "japanese" },
  { id: "arabic", type: "debuff", name: "Arab", description: "Kanan ke kiri.", pointMultiplier: 1, timeDelta: -2, textMode: "arabic" },
  { id: "alien", type: "debuff", name: "Alien", description: "Simbol alien.", pointMultiplier: 1, timeDelta: -2, textMode: "alien" },
  { id: "typo", type: "debuff", name: "Typo", description: "Huruf diacak.", pointMultiplier: 1, timeDelta: -2, textMode: "typo" },
  { id: "censor", type: "debuff", name: "Sensor", description: "Sensor hitam.", pointMultiplier: 1, timeDelta: -2, textMode: "censor" },
  { id: "alay", type: "debuff", name: "Alay", description: "Bahasa alay.", pointMultiplier: 1, timeDelta: -2, textMode: "alay" },
  { id: "emoji", type: "debuff", name: "Emoji", description: "Teks jadi emoji.", pointMultiplier: 1, timeDelta: -2, textMode: "emoji" },
  { id: "typewriter", type: "debuff", name: "Kuno", description: "Mesin ketik. Waktu -3 dtk.", pointMultiplier: 1, timeDelta: -3, textMode: "typewriter" },
  { id: "jump", type: "debuff", name: "Loncat", description: "Huruf bergoyang. Waktu -2 dtk.", pointMultiplier: 1, timeDelta: -2, textMode: "jump" },
];

const VISUAL_DEBUFF = [
  { id: "blackout", type: "debuff", name: "Mati Lampu", description: "Layar gelap.", pointMultiplier: 1, timeDelta: -10, visualMode: "blackout" },
  { id: "flip", type: "debuff", name: "Terbalik", description: "Putar 180°.", pointMultiplier: 1, timeDelta: 0, visualMode: "flip" },
  { id: "earthquake", type: "debuff", name: "Gempa", description: "Bergetar.", pointMultiplier: 1, timeDelta: 0, visualMode: "earthquake" },
  { id: "blur", type: "debuff", name: "Rabun", description: "Blur.", pointMultiplier: 1, timeDelta: 0, visualMode: "blur" },
  { id: "disco", type: "debuff", name: "Disko", description: "Kedip-kedip.", pointMultiplier: 1, timeDelta: 0, visualMode: "disco" },
];

const SHARED_DEBUFF = [...BASE_DEBUFF, ...SOLO_DEBUFF, ...TEXT_DEBUFF, ...VISUAL_DEBUFF];
const SOLO_EFFECTS = [...BASE_BUFF, ...SOLO_BUFF, ...SHARED_DEBUFF];
const DUEL_EFFECTS = [...BASE_BUFF, ...SHARED_DEBUFF];

function selectQuestions(bands, category = "Semua") {
  const used = new Set();
  return bands.map((band) => {
    const candidates = questions.filter(
      (q) => getDifficultyBand(q.difficulty) === band && (category === "Semua" || q.category === category) && !used.has(q.id)
    );
    if (!candidates.length) throw new Error(`Soal kurang untuk: ${category} / ${band}`);
    const selected = shuffle(candidates)[0];
    used.add(selected.id);
    return selected;
  });
}

export class QuizChaosGame {
  constructor() {
    this.mode = null;
    this.state = null;
  }

  startSolo(playerName, category = "Semua") {
    this.mode = "solo";
    this.state = {
      playerName: playerName.trim() || "Player 1",
      questions: selectQuestions(SOLO_BANDS, category),
      currentIndex: 0, score: 0, correctCount: 0, wrongCount: 0, wrongStreak: 0,
      status: "playing", answers: [], hintedTurns: [], effects: {},
    };
    return this.getTurn();
  }

  answerSolo(optionIndex) {
    this.#ensurePlaying("solo");
    const q = this.state.questions[this.state.currentIndex];
    return this.#recordSoloAnswer(q, q.options[optionIndex] === q.options[q.answer], "answered");
  }

  timeoutSolo() {
    this.#ensurePlaying("solo");
    return this.#recordSoloAnswer(this.state.questions[this.state.currentIndex], false, "timeout");
  }

  useHint() {
    this.#ensurePlaying(this.mode);
    const q = this.mode === "solo" ? this.state.questions[this.state.currentIndex] : this.#currentDuelQuestion();
    const key = this.#turnKey();
    if (this.state.hintedTurns.includes(key)) return { available: false, hint: q.hint, pointsAvailable: this.#points(q, true) };
    this.state.hintedTurns.push(key);
    return { available: true, hint: q.hint, pointsAvailable: this.#points(q, true) };
  }

  #recordSoloAnswer(q, isCorrect, status) {
    if (this.state.answers.some((a) => a.questionId === q.id)) throw new Error("Sudah dijawab.");
    const hintUsed = this.#isHintUsed();
    const effect = this.#effect();
    let earned = isCorrect ? this.#points(q, hintUsed) : 0;
    let penalty = 0;

    if (isCorrect) {
      this.state.score += earned; this.state.correctCount++; this.state.wrongStreak = 0;
    } else {
      this.state.wrongCount++; this.state.wrongStreak++;
      if (status === "timeout" && effect.timeoutPenalty) {
        penalty = Math.min(this.state.score, effect.timeoutPenalty);
        this.state.score -= penalty;
      }
      if (effect.wrongAnswerBonus) { earned = effect.wrongAnswerBonus; this.state.score += earned; }
      if (effect.resetOnThirdWrong && this.state.wrongStreak >= 3) { this.state.score = 0; this.state.wrongStreak = 0; }
    }

    this.state.answers.push({ questionId: q.id, selectedCorrectly: isCorrect, status, hintUsed });
    storage.unlockQuestion(q.id);

    const res = { isCorrect, correctAnswer: q.options[q.answer], explanation: q.explanation, pointsEarned: earned, pointsPossible: this.#points(q, hintUsed), hintUsed, scorePenalty: penalty, score: this.state.score };
    this.state.currentIndex++;

    if (this.state.currentIndex >= this.state.questions.length) {
      this.state.status = "finished";
      storage.saveSoloResult({ playerName: this.state.playerName, score: this.state.score, correctCount: this.state.correctCount, totalQuestions: this.state.questions.length });
      return { ...res, finished: true, finalResult: this.getResult() };
    }
    return { ...res, finished: false, nextTurn: this.getTurn() };
  }

  startDuel(p1Name, p2Name, category = "Semua") {
    const rounds = DUEL_BANDS.map((band) => {
      const candidates = shuffle(questions.filter((q) => getDifficultyBand(q.difficulty) === band && (category === "Semua" || q.category === category)));
      if (candidates.length < 2) throw new Error("Soal duel kurang.");
      return shuffle(candidates.slice(0, 2));
    });

    this.mode = "duel";
    this.state = {
      players: [
        { name: p1Name.trim() || "Player 1", score: 0, correctCount: 0, wrongCount: 0, wrongStreak: 0 },
        { name: p2Name.trim() || "Player 2", score: 0, correctCount: 0, wrongCount: 0, wrongStreak: 0 },
      ],
      rounds, roundIndex: 0, playerIndex: 0, status: "playing", answers: [], hintedTurns: [], effects: {}, duelAnswers: {},
    };
    return this.getTurn();
  }

  answerDuel(playerIndex, optionIndex) {
    this.#ensurePlaying("duel");
    if (optionIndex === undefined) { optionIndex = playerIndex; playerIndex = 0; }
    return this.#recordDuelAnswer(playerIndex, optionIndex, "answered");
  }

  timeoutDuel() {
    this.#ensurePlaying("duel");
    let res = null;
    for (let i = 0; i < 2; i++) {
      if (!this.state.duelAnswers[i]) res = this.#recordDuelAnswer(i, null, "timeout");
    }
    return res || { finished: false, nextTurn: this.getTurn(), alreadyAnswered: true };
  }

  #recordDuelAnswer(playerIndex, optionIndex, status) {
    if (![0, 1].includes(playerIndex)) throw new Error("Invalid player.");
    if (this.state.duelAnswers[playerIndex]) return { ignored: true, nextTurn: this.getTurn() };

    const q = this.state.rounds[this.state.roundIndex][playerIndex];
    const player = this.state.players[playerIndex];
    const isCorrect = status !== "timeout" && q.options[optionIndex] === q.options[q.answer];
    const effect = this.#duelEffect(playerIndex);
    const earned = isCorrect ? Math.max(0, Math.round(q.points * effect.pointMultiplier)) : 0;
    let penalty = 0, reset = false;

    if (isCorrect) {
      player.score += earned; player.correctCount++; player.wrongStreak = 0;
    } else {
      player.wrongCount++; player.wrongStreak++;
      if (status === "timeout" && effect.timeoutPenalty) {
        penalty = Math.min(player.score, effect.timeoutPenalty);
        player.score -= penalty;
      }
      if (effect.resetOnThirdWrong && player.wrongStreak >= 3) { player.score = 0; player.wrongStreak = 0; reset = true; }
    }

    const selectedAnswer = status === "timeout" ? null : q.options[optionIndex];
    this.state.duelAnswers[playerIndex] = { isCorrect, status, earnedPoints: earned, selectedAnswer, scorePenalty: penalty, scoreReset: reset };
    this.state.answers.push({ playerName: player.name, questionId: q.id, selectedCorrectly: isCorrect, status, hintUsed: false });
    storage.unlockQuestion(q.id);

    if (Object.keys(this.state.duelAnswers).length < 2) {
      return { waitingForOpponent: true, playerName: player.name, playerIndex, isCorrect, pointsEarned: earned, nextTurn: this.getTurn() };
    }

    const roundResults = [0, 1].map((i) => {
      const question = this.state.rounds[this.state.roundIndex][i];
      const ans = this.state.duelAnswers[i];
      return {
        playerIndex: i, playerName: this.state.players[i].name, isCorrect: ans.isCorrect, status: ans.status,
        pointsEarned: ans.earnedPoints, selectedAnswer: ans.selectedAnswer, correctAnswer: question.options[question.answer],
        score: this.state.players[i].score, scorePenalty: ans.scorePenalty, scoreReset: ans.scoreReset, explanation: question.explanation,
      };
    });

    this.state.duelAnswers = {};
    this.state.roundIndex++;

    if (this.state.roundIndex >= this.state.rounds.length) {
      this.state.status = "finished";
      const [p1, p2] = this.state.players;
      const winner = p1.score === p2.score ? "Seri" : p1.score > p2.score ? p1.name : p2.name;
      storage.saveDuelResult({ player1Name: p1.name, player2Name: p2.name, player1Score: p1.score, player2Score: p2.score, winner });
      return { finished: true, roundResults, finalResult: this.getResult() };
    }
    return { finished: false, roundResults, nextTurn: this.getTurn() };
  }

  #currentDuelQuestion(i = 0) { return this.state.rounds[this.state.roundIndex][i]; }
  #duelEffect(i) {
    const key = `duel:${this.state.roundIndex}:${i}`;
    if (!this.state.effects[key]) this.state.effects[key] = shuffle(DUEL_EFFECTS)[0];
    return this.state.effects[key];
  }
  #effect() {
    const key = this.#turnKey();
    if (!this.state.effects[key]) {
      this.state.effects[key] = shuffle(this.mode === "solo" ? SOLO_EFFECTS : DUEL_EFFECTS)[0];
    }
    return this.state.effects[key];
  }
  #points(q, hintUsed) {
    const base = pointsFor(q, hintUsed);
    const eff = this.#effect();
    return Math.max(0, Math.round(base * eff.pointMultiplier) + (eff.correctBonus || 0));
  }
  #turnKey() { return this.mode === "solo" ? `solo:${this.state.currentIndex}` : `duel:${this.state.roundIndex}:${this.state.playerIndex}`; }
  #isHintUsed() { return this.state.hintedTurns.includes(this.#turnKey()); }
  #ensurePlaying(mode) {
    if (this.mode !== mode || !this.state || this.state.status !== "playing") throw new Error("Tidak ada game aktif.");
  }

  getTurn() {
    if (!this.state || this.state.status !== "playing") return null;
    if (this.mode === "solo") {
      const q = this.state.questions[this.state.currentIndex];
      return {
        mode: "solo", playerName: this.state.playerName, questionNumber: this.state.currentIndex + 1,
        totalQuestions: this.state.questions.length, timeLimit: Math.max(8, Math.min(28, 20 + this.#effect().timeDelta)),
        effect: this.#effect(), autoHint: Boolean(this.#effect().revealHint), score: this.state.score,
        hintUsed: this.#isHintUsed(), pointsAvailable: this.#points(q, this.#isHintUsed()), question: publicQuestion(q),
      };
    }

    const duelPlayers = [0, 1].map((i) => {
      const q = this.#currentDuelQuestion(i);
      const eff = this.#duelEffect(i);
      return {
        playerIndex: i, name: this.state.players[i].name, question: publicQuestion(q), effect: eff,
        answered: Boolean(this.state.duelAnswers[i]), timeLimit: Math.max(8, Math.min(28, 20 + eff.timeDelta)),
        pointsAvailable: Math.max(0, Math.round(q.points * eff.pointMultiplier)),
      };
    });

    return {
      mode: "duel", round: this.state.roundIndex + 1, totalRounds: this.state.rounds.length,
      scores: this.state.players.map((p) => ({ name: p.name, score: p.score })),
      timeLimit: Math.min(...duelPlayers.map((p) => p.timeLimit)), duelPlayers,
      playerIndex: 0, playerName: duelPlayers[0].name, effect: duelPlayers[0].effect,
      hintUsed: false, pointsAvailable: duelPlayers[0].pointsAvailable, question: duelPlayers[0].question,
    };
  }

  getResult() {
    if (!this.state || this.state.status !== "finished") return null;
    if (this.mode === "solo") {
      return { mode: "solo", playerName: this.state.playerName, score: this.state.score, correctCount: this.state.correctCount, wrongCount: this.state.wrongCount, totalQuestions: this.state.questions.length };
    }
    const [p1, p2] = this.state.players;
    return { mode: "duel", player1: { ...p1 }, player2: { ...p2 }, winner: p1.score === p2.score ? "Seri" : p1.score > p2.score ? p1.name : p2.name };
  }

  getLearningCatalog() {
    const unlocked = new Set(storage.getUnlockedQuestionIds());
    return questions.filter((q) => unlocked.has(q.id)).map((q) => ({
      id: q.id, category: q.category, difficulty: q.difficulty, question: q.question, correctAnswer: q.options[q.answer], explanation: q.explanation,
    }));
  }

  getLeaderboard() {
    return { solo: storage.getSoloLeaderboard(), duel: storage.getDuelLeaderboard() };
  }
}

export function startTurnTimer(onTick, onTimeout, seconds = 20) {
  let remaining = seconds;
  onTick(remaining);
  const timerId = setInterval(() => {
    remaining -= 1;
    onTick(remaining);
    if (remaining <= 0) { clearInterval(timerId); onTimeout(); }
  }, 1000);
  return { stop() { clearInterval(timerId); }, getRemaining() { return remaining; } };
}
