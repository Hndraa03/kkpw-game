import { questions, getDifficultyBand } from "./data/questions.js";
import { storage } from "./storage.js";

const SOLO_BANDS = ["easy", "easy", "easy", "medium", "medium", "medium", "medium", "hard", "hard", "hard"];
const DUEL_BANDS = [...SOLO_BANDS];

function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function publicQuestion(question) {
  if (!question) return null;
  return {
    id: question.id,
    category: question.category,
    difficulty: question.difficulty,
    question: question.question,
    // Urutan pilihan dipertahankan dulu agar index jawaban konsisten.
    // Pengacakan opsi ditambahkan saat UI sudah mengelola mapping pilihan.
    options: [...question.options],
    points: question.points,
    hint: question.hint
  };
}

function pointsFor(question, hintUsed) {
  return hintUsed ? Math.round(question.points / 2) : question.points;
}

function selectQuestions(bands, category = "Semua") {
  const used = new Set();
  return bands.map(band => {
    const candidates = questions.filter(q =>
      getDifficultyBand(q.difficulty) === band &&
      (category === "Semua" || q.category === category) &&
      !used.has(q.id)
    );
    if (!candidates.length) {
      throw new Error(`Bank soal tidak cukup untuk kategori/kesulitan: ${category} / ${band}`);
    }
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
    const selected = selectQuestions(SOLO_BANDS, category);
    this.mode = "solo";
    this.state = {
      playerName: playerName.trim() || "Player 1",
      questions: selected,
      currentIndex: 0,
      score: 0,
      correctCount: 0,
      wrongCount: 0,
      status: "playing",
      answers: [],
      hintedTurns: []
    };
    return this.getTurn();
  }

  answerSolo(optionIndex) {
    this.#ensurePlaying("solo");
    const q = this.state.questions[this.state.currentIndex];
    const isCorrect = q.options[optionIndex] === q.options[q.answer];
    return this.#recordSoloAnswer(q, isCorrect, "answered");
  }

  timeoutSolo() {
    this.#ensurePlaying("solo");
    const q = this.state.questions[this.state.currentIndex];
    return this.#recordSoloAnswer(q, false, "timeout");
  }

  useHint() {
    this.#ensurePlaying(this.mode);
    const question = this.mode === "solo"
      ? this.state.questions[this.state.currentIndex]
      : this.#currentDuelQuestion();
    const turnKey = this.#turnKey();

    if (this.state.hintedTurns.includes(turnKey)) {
      return { available: false, hint: question.hint, pointsAvailable: pointsFor(question, true) };
    }

    this.state.hintedTurns.push(turnKey);
    return { available: true, hint: question.hint, pointsAvailable: pointsFor(question, true) };
  }

  #recordSoloAnswer(q, isCorrect, answerStatus) {
    if (this.state.answers.some(a => a.questionId === q.id)) {
      throw new Error("Soal ini sudah dijawab.");
    }
    const hintUsed = this.#isHintUsed();
    const earnedPoints = isCorrect ? pointsFor(q, hintUsed) : 0;
    if (isCorrect) {
      this.state.score += earnedPoints;
      this.state.correctCount++;
    } else {
      this.state.wrongCount++;
    }
    this.state.answers.push({
      questionId: q.id,
      selectedCorrectly: isCorrect,
      status: answerStatus,
      hintUsed
    });
    storage.unlockQuestion(q.id);

    const result = {
      isCorrect,
      correctAnswer: q.options[q.answer],
      explanation: q.explanation,
      pointsEarned: earnedPoints,
      pointsPossible: pointsFor(q, hintUsed),
      hintUsed,
      score: this.state.score
    };

    this.state.currentIndex++;
    if (this.state.currentIndex >= this.state.questions.length) {
      this.state.status = "finished";
      storage.saveSoloResult({
        playerName: this.state.playerName,
        score: this.state.score,
        correctCount: this.state.correctCount,
        totalQuestions: this.state.questions.length
      });
      return { ...result, finished: true, finalResult: this.getResult() };
    }
    return { ...result, finished: false, nextTurn: this.getTurn() };
  }

  startDuel(player1Name, player2Name, category = "Semua") {
    const selectedByBand = DUEL_BANDS.map(band => {
      const candidates = shuffle(questions.filter(q =>
        getDifficultyBand(q.difficulty) === band &&
        (category === "Semua" || q.category === category)
      ));
      if (candidates.length < 2) {
        throw new Error(`Duel membutuhkan minimal 2 soal ${band} yang berbeda. Tambahkan bank soal atau pilih Semua kategori.`);
      }
      return candidates.slice(0, 2);
    });

    const rounds = selectedByBand.map(pair => shuffle(pair));
    this.mode = "duel";
    this.state = {
      players: [
        { name: player1Name.trim() || "Player 1", score: 0, correctCount: 0, wrongCount: 0 },
        { name: player2Name.trim() || "Player 2", score: 0, correctCount: 0, wrongCount: 0 }
      ],
      rounds,
      roundIndex: 0,
      playerIndex: 0,
      status: "playing",
      answers: [],
      hintedTurns: []
    };
    return this.getTurn();
  }

  answerDuel(optionIndex) {
    this.#ensurePlaying("duel");
    const q = this.#currentDuelQuestion();
    const isCorrect = q.options[optionIndex] === q.options[q.answer];
    return this.#recordDuelAnswer(q, isCorrect, "answered");
  }

  timeoutDuel() {
    this.#ensurePlaying("duel");
    const q = this.#currentDuelQuestion();
    return this.#recordDuelAnswer(q, false, "timeout");
  }

  #recordDuelAnswer(q, isCorrect, answerStatus) {
    const player = this.state.players[this.state.playerIndex];
    const hintUsed = this.#isHintUsed();
    const earnedPoints = isCorrect ? pointsFor(q, hintUsed) : 0;
    if (isCorrect) {
      player.score += earnedPoints;
      player.correctCount++;
    } else {
      player.wrongCount++;
    }
    this.state.answers.push({
      playerName: player.name,
      questionId: q.id,
      selectedCorrectly: isCorrect,
      status: answerStatus,
      hintUsed
    });
    storage.unlockQuestion(q.id);

    const result = {
      playerName: player.name,
      isCorrect,
      correctAnswer: q.options[q.answer],
      explanation: q.explanation,
      pointsEarned: earnedPoints,
      pointsPossible: pointsFor(q, hintUsed),
      hintUsed,
      playerScore: player.score
    };

    if (this.state.playerIndex === 0) {
      this.state.playerIndex = 1;
    } else {
      this.state.playerIndex = 0;
      this.state.roundIndex++;
    }

    if (this.state.roundIndex >= this.state.rounds.length) {
      this.state.status = "finished";
      const [p1, p2] = this.state.players;
      const winner = p1.score === p2.score ? null : (p1.score > p2.score ? p1.name : p2.name);
      storage.saveDuelResult({
        player1Name: p1.name,
        player2Name: p2.name,
        player1Score: p1.score,
        player2Score: p2.score,
        winner
      });
      return { ...result, finished: true, finalResult: this.getResult() };
    }
    return { ...result, finished: false, nextTurn: this.getTurn() };
  }

  #currentDuelQuestion() {
    return this.state.rounds[this.state.roundIndex][this.state.playerIndex];
  }

  #turnKey() {
    if (this.mode === "solo") return `solo:${this.state.currentIndex}`;
    return `duel:${this.state.roundIndex}:${this.state.playerIndex}`;
  }

  #isHintUsed() {
    return this.state.hintedTurns.includes(this.#turnKey());
  }

  #ensurePlaying(mode) {
    if (this.mode !== mode || !this.state || this.state.status !== "playing") {
      throw new Error("Tidak ada permainan aktif untuk mode ini.");
    }
  }

  getTurn() {
    if (!this.state || this.state.status !== "playing") return null;

    if (this.mode === "solo") {
      const q = this.state.questions[this.state.currentIndex];
      return {
        mode: "solo",
        playerName: this.state.playerName,
        questionNumber: this.state.currentIndex + 1,
        totalQuestions: this.state.questions.length,
        timeLimit: 20,
        score: this.state.score,
        hintUsed: this.#isHintUsed(),
        pointsAvailable: pointsFor(q, this.#isHintUsed()),
        question: publicQuestion(q)
      };
    }

    const q = this.#currentDuelQuestion();
    return {
      mode: "duel",
      round: this.state.roundIndex + 1,
      totalRounds: this.state.rounds.length,
      playerName: this.state.players[this.state.playerIndex].name,
      playerIndex: this.state.playerIndex,
      scores: this.state.players.map(p => ({ name: p.name, score: p.score })),
      timeLimit: 20,
      hintUsed: this.#isHintUsed(),
      pointsAvailable: pointsFor(q, this.#isHintUsed()),
      question: publicQuestion(q)
    };
  }

  getResult() {
    if (!this.state || this.state.status !== "finished") return null;
    if (this.mode === "solo") {
      return {
        mode: "solo",
        playerName: this.state.playerName,
        score: this.state.score,
        correctCount: this.state.correctCount,
        wrongCount: this.state.wrongCount,
        totalQuestions: this.state.questions.length
      };
    }
    const [p1, p2] = this.state.players;
    return {
      mode: "duel",
      player1: { ...p1 },
      player2: { ...p2 },
      winner: p1.score === p2.score ? "Seri" : (p1.score > p2.score ? p1.name : p2.name)
    };
  }

  getLearningCatalog() {
    const unlocked = new Set(storage.getUnlockedQuestionIds());
    return questions
      .filter(q => unlocked.has(q.id))
      .map(q => ({
        id: q.id,
        category: q.category,
        difficulty: q.difficulty,
        question: q.question,
        correctAnswer: q.options[q.answer],
        explanation: q.explanation
      }));
  }

  getLeaderboard() {
    return {
      solo: storage.getSoloLeaderboard(),
      duel: storage.getDuelLeaderboard()
    };
  }
}

// Helper timer. Panggil dari UI, lalu hentikan saat pemain menjawab.
export function startTurnTimer(onTick, onTimeout, seconds = 20) {
  let remaining = seconds;
  onTick(remaining);

  const timerId = setInterval(() => {
    remaining -= 1;
    onTick(remaining);

    if (remaining <= 0) {
      clearInterval(timerId);
      onTimeout();
    }
  }, 1000);

  return {
    stop() {
      clearInterval(timerId);
    },
    getRemaining() {
      return remaining;
    }
  };
}
