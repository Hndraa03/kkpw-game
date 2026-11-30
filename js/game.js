import { questions, getDifficultyBand } from "./data/questions.js";
import { storage } from "./storage.js";

const SOLO_BANDS = [
  "easy",
  "easy",
  "easy",
  "medium",
  "medium",
  "medium",
  "medium",
  "hard",
  "hard",
  "hard",
];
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
    hint: question.hint,
  };
}

function pointsFor(question, hintUsed) {
  return hintUsed ? Math.round(question.points / 2) : question.points;
}

// Efek diacak sekali untuk setiap giliran dan disimpan agar tidak berubah
// ketika UI melakukan render ulang.
const BASE_BUFF_EFFECTS = [
  {
    id: "wifi-dewa",
    type: "buff",
    name: "Wi-Fi Dewa",
    description: "Otak tersambung ke satelit. Poin x2!",
    pointMultiplier: 2,
    timeDelta: 0,
  },
  {
    id: "kopi-roket",
    type: "buff",
    name: "Kopi Roket",
    description: "Adrenalin naik! Waktu +8 detik dan poin x5.",
    pointMultiplier: 5,
    timeDelta: 8,
  },
  {
    id: "dukun-matematika",
    type: "buff",
    name: "Dukun Matematika",
    description: "Aura jenius aktif. Poin +50%.",
    pointMultiplier: 1.5,
    timeDelta: 0,
  },
  {
    id: "jimat-keberuntungan",
    type: "buff",
    name: "Jimat Keberuntungan",
    description: "Semesta mendukungmu. Waktu +5 detik dan poin +25%.",
    pointMultiplier: 1.25,
    timeDelta: 5,
  },
];

const BASE_DEBUFF_EFFECTS = [
  {
    id: "siput-wifi",
    type: "debuff",
    name: "Wi-Fi Siput",
    description: "Pikiran buffering. Waktu -10 detik.",
    pointMultiplier: 1,
    timeDelta: -10,
  },
  {
    id: "pajak-poin",
    type: "debuff",
    name: "Pajak Jawaban",
    description: "Pemerintah mengambil 30% poin soal ini.",
    pointMultiplier: 0.7,
    timeDelta: 0,
  },
  {
    id: "kulkas-otak",
    type: "debuff",
    name: "Otak Masuk Kulkas",
    description: "Membeku sesaat. Waktu -4 detik dan poin -20%.",
    pointMultiplier: 0.8,
    timeDelta: -4,
  },
  {
    id: "beban-semesta",
    type: "debuff",
    name: "Beban Semesta",
    description: "Semua masalah dunia ditanggungmu. Waktu -12 detik.",
    pointMultiplier: 1,
    timeDelta: -12,
  },
];

// Buff yang membutuhkan mekanik khusus solo (hint atau aturan skor solo).
const SOLO_BUFF_EFFECTS = [
  {
    id: "teropong-masa-depan",
    type: "buff",
    name: "Teropong Masa Depan",
    description: "Bocoran kecil dari semesta: hint soal ini terbuka gratis.",
    pointMultiplier: 1,
    timeDelta: 0,
    revealHint: true,
  },
  {
    id: "kucing-hoki",
    type: "buff",
    name: "Kucing Hoki",
    description: "Kalau salah, kucing menghiburmu dengan bonus 15 poin.",
    pointMultiplier: 1,
    timeDelta: 0,
    wrongAnswerBonus: 15,
  },
  {
    id: "magnet-poin",
    type: "buff",
    name: "Magnet Poin",
    description: "Jawaban benar menarik tambahan 10 poin.",
    pointMultiplier: 1,
    timeDelta: 0,
    correctBonus: 10,
  },
  {
    id: "sedekah-pizza",
    type: "buff",
    name: "Sedekah Pizza",
    description: "Pizza keberuntungan! Jawaban benar mendapat bonus 20 poin.",
    pointMultiplier: 1,
    timeDelta: 0,
    correctBonus: 20,
  },
  {
    id: "perisai-casing",
    type: "buff",
    name: "Perisai Casing HP",
    description: "Casing tebal melindungi skor: tidak ada pengurangan poin.",
    pointMultiplier: 1,
    timeDelta: 4,
    timeoutPenalty: 0,
  },
];

// Debuff non-teks yang sebelumnya hanya muncul di solo.
const SOLO_DEBUFF_EFFECTS = [
  {
    id: "panci-terbang",
    type: "debuff",
    name: "Kena Timpuk Panci",
    description: "CLING! Konsentrasi buyar. Waktu -3 detik.",
    pointMultiplier: 1,
    timeDelta: -3,
  },
  {
    id: "sinyal-regal",
    type: "debuff",
    name: "Sinyal Biskuit Regal",
    description: "Loading... loading... Waktu -5 detik.",
    pointMultiplier: 1,
    timeDelta: -5,
  },
  {
    id: "bocor-alus",
    type: "debuff",
    name: "Bocor Alus",
    description: "Kalau waktu habis, 10 poin bocor dari skor total.",
    pointMultiplier: 1,
    timeDelta: 0,
    timeoutPenalty: 10,
  },
  {
    id: "radio-rusak",
    type: "debuff",
    name: "Radio Rusak",
    description: "Suara kresek-kresek mengganggu fokus. Poin soal ini -15%.",
    pointMultiplier: 0.85,
    timeDelta: 0,
  },
  {
    id: "es-batu",
    type: "debuff",
    name: "Es Batu di Celana",
    description: "Pikiran ikut kedinginan. Waktu -8 detik.",
    pointMultiplier: 0.9,
    timeDelta: -8,
  },
  {
    id: "masuk-jurang",
    type: "debuff",
    name: "Masuk Jurang",
    description: "Jika salah 3 kali berturut-turut, skor kembali ke 0.",
    pointMultiplier: 1,
    timeDelta: 0,
    resetOnThirdWrong: true,
  },
];

// Debuff visual teks. Sekarang dipakai oleh mode solo maupun duel.
const TEXT_DEBUFF_EFFECTS = [
  {
    id: "google-translate-nyasar",
    type: "debuff",
    name: "Google Translate Nyasar",
    description:
      "Teks soal dan opsi berubah ke gaya bahasa Jerman. Waktu -2 detik.",
    pointMultiplier: 1,
    timeDelta: -2,
    textMode: "german",
  },
  {
    id: "wibu-mode",
    type: "debuff",
    name: "Wibu Mode",
    description: "Tulisan berubah ke gaya Katakana. Nani?! Waktu -2 detik.",
    pointMultiplier: 1,
    timeDelta: -2,
    textMode: "japanese",
  },
  {
    id: "istighfar-nulis",
    type: "debuff",
    name: "Istighfar Sambil Nulis",
    description: "Huruf ditampilkan bergaya Arab dari kanan ke kiri.",
    pointMultiplier: 1,
    timeDelta: -2,
    textMode: "arabic",
  },
  {
    id: "bahasa-alien",
    type: "debuff",
    name: "Bahasa Alien / Mars",
    description: "Huruf berubah menjadi simbol alien yang sulit dibaca.",
    pointMultiplier: 1,
    timeDelta: -2,
    textMode: "alien",
  },
  {
    id: "typo-massal",
    type: "debuff",
    name: "Typo Massal",
    description: "Huruf di dalam kata diacak seperti autocorrect setan.",
    pointMultiplier: 1,
    timeDelta: -2,
    textMode: "typo",
  },
  {
    id: "sensor-sensor",
    type: "debuff",
    name: "Sensor Sensor Sensor",
    description: "Sebagian kata soal dan opsi tertutup sensor hitam.",
    pointMultiplier: 1,
    timeDelta: -2,
    textMode: "censor",
  },
  {
    id: "tulisan-alay",
    type: "debuff",
    name: "Tulisan Alay 2010",
    description: "Teks berubah menjadi tulisan alay penuh angka.",
    pointMultiplier: 1,
    timeDelta: -2,
    textMode: "alay",
  },
  {
    id: "bahasa-kalbu",
    type: "debuff",
    name: "Mode Bahasa Kalbu",
    description: "Teks diganti emoji. Tebak maksud semesta!	",
    pointMultiplier: 1,
    timeDelta: -2,
    textMode: "emoji",
  },
  {
    id: "gulungan-kuno",
    type: "debuff",
    name: "Gulungan Kuno Jebol",
    description: "Teks muncul perlahan seperti mesin ketik tua.",
    pointMultiplier: 1,
    timeDelta: -3,
    textMode: "typewriter",
  },
  {
    id: "huruf-loncat",
    type: "debuff",
    name: "Huruf Loncat-Loncat",
    description: "Huruf bergoyang dan melompat saat dibaca.",
    pointMultiplier: 1,
    timeDelta: -2,
    textMode: "jump",
  },
];

// Debuff visual yang mengganggu tampilan kartu soal/panel pemain.
const VISUAL_DEBUFF_EFFECTS = [
  {
    id: "mati-lampu",
    type: "debuff",
    name: "Mati Lampu",
    description:
      "Token listrik habis! Layar gelap gulita 3,5 detik. Rabalah posisi tombolnya!",
    pointMultiplier: 1,
    timeDelta: -10,
    visualMode: "blackout",
  },
  {
    id: "layar-terbalik",
    type: "debuff",
    name: "Layar Terbalik",
    description: "Kartu soal berputar 180 derajat. Baca sambil jungkir balik!",
    pointMultiplier: 1,
    timeDelta: 0,
    visualMode: "flip",
  },
  {
    id: "gempa-tektonik",
    type: "debuff",
    name: "Gempa Tektonik",
    description: "Kartu soal bergetar kencang terus-menerus. Pegang erat-erat!",
    pointMultiplier: 1,
    timeDelta: 0,
    visualMode: "earthquake",
  },
  {
    id: "rabun-jauh",
    type: "debuff",
    name: "Rabun Jauh",
    description: "Pandangan mengabur parah, lalu perlahan fokus kembali.",
    pointMultiplier: 1,
    timeDelta: 0,
    visualMode: "blur",
  },
  {
    id: "disko-klub",
    type: "debuff",
    name: "Disko Klub",
    description: "Lampu disko menyala! Warna latar kartu berkedip-kedip cepat.",
    pointMultiplier: 1,
    timeDelta: 0,
    visualMode: "disco",
  },
];

// Semua debuff dipakai bersama agar variasi di solo dan duel identik.
const SHARED_DEBUFF_EFFECTS = [
  ...BASE_DEBUFF_EFFECTS,
  ...SOLO_DEBUFF_EFFECTS,
  ...TEXT_DEBUFF_EFFECTS,
  ...VISUAL_DEBUFF_EFFECTS,
];

const SOLO_CHAOS_EFFECTS = [
  ...BASE_BUFF_EFFECTS,
  ...SOLO_BUFF_EFFECTS,
  ...SHARED_DEBUFF_EFFECTS,
];

const DUEL_CHAOS_EFFECTS = [...BASE_BUFF_EFFECTS, ...SHARED_DEBUFF_EFFECTS];

function selectQuestions(bands, category = "Semua") {
  const used = new Set();
  return bands.map((band) => {
    const candidates = questions.filter(
      (q) =>
        getDifficultyBand(q.difficulty) === band &&
        (category === "Semua" || q.category === category) &&
        !used.has(q.id),
    );
    if (!candidates.length) {
      throw new Error(
        `Bank soal tidak cukup untuk kategori/kesulitan: ${category} / ${band}`,
      );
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
      wrongStreak: 0,
      status: "playing",
      answers: [],
      hintedTurns: [],
      effects: {},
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
    const question =
      this.mode === "solo"
        ? this.state.questions[this.state.currentIndex]
        : this.#currentDuelQuestion();
    const turnKey = this.#turnKey();

    if (this.state.hintedTurns.includes(turnKey)) {
      return {
        available: false,
        hint: question.hint,
        pointsAvailable: this.#pointsForCurrentTurn(question, true),
      };
    }

    this.state.hintedTurns.push(turnKey);
    return {
      available: true,
      hint: question.hint,
      pointsAvailable: this.#pointsForCurrentTurn(question, true),
    };
  }

  #recordSoloAnswer(q, isCorrect, answerStatus) {
    if (this.state.answers.some((a) => a.questionId === q.id)) {
      throw new Error("Soal ini sudah dijawab.");
    }
    const hintUsed = this.#isHintUsed();
    const effect = this.#effectForCurrentTurn();
    let earnedPoints = isCorrect ? this.#pointsForCurrentTurn(q, hintUsed) : 0;
    let scorePenalty = 0;
    if (isCorrect) {
      this.state.score += earnedPoints;
      this.state.correctCount++;
      this.state.wrongStreak = 0;
    } else {
      this.state.wrongCount++;
      this.state.wrongStreak++;
      if (answerStatus === "timeout" && effect.timeoutPenalty) {
        scorePenalty = Math.min(this.state.score, effect.timeoutPenalty);
        this.state.score -= scorePenalty;
      }
      if (effect.wrongAnswerBonus) {
        earnedPoints = effect.wrongAnswerBonus;
        this.state.score += earnedPoints;
      }
      if (effect.resetOnThirdWrong && this.state.wrongStreak >= 3) {
        this.state.score = 0;
        this.state.wrongStreak = 0;
      }
    }
    this.state.answers.push({
      questionId: q.id,
      selectedCorrectly: isCorrect,
      status: answerStatus,
      hintUsed,
    });
    storage.unlockQuestion(q.id);

    const result = {
      isCorrect,
      correctAnswer: q.options[q.answer],
      explanation: q.explanation,
      pointsEarned: earnedPoints,
      pointsPossible: this.#pointsForCurrentTurn(q, hintUsed),
      hintUsed,
      scorePenalty,
      score: this.state.score,
    };

    this.state.currentIndex++;
    if (this.state.currentIndex >= this.state.questions.length) {
      this.state.status = "finished";
      storage.saveSoloResult({
        playerName: this.state.playerName,
        score: this.state.score,
        correctCount: this.state.correctCount,
        totalQuestions: this.state.questions.length,
      });
      return { ...result, finished: true, finalResult: this.getResult() };
    }
    return { ...result, finished: false, nextTurn: this.getTurn() };
  }

  startDuel(player1Name, player2Name, category = "Semua") {
    const selectedByBand = DUEL_BANDS.map((band) => {
      const candidates = shuffle(
        questions.filter(
          (q) =>
            getDifficultyBand(q.difficulty) === band &&
            (category === "Semua" || q.category === category),
        ),
      );
      if (candidates.length < 2) {
        throw new Error(
          `Duel membutuhkan minimal 2 soal ${band} yang berbeda. Tambahkan bank soal atau pilih Semua kategori.`,
        );
      }
      return candidates.slice(0, 2);
    });

    const rounds = selectedByBand.map((pair) => shuffle(pair));
    this.mode = "duel";
    this.state = {
      players: [
        {
          name: player1Name.trim() || "Player 1",
          score: 0,
          correctCount: 0,
          wrongCount: 0,
          wrongStreak: 0,
        },
        {
          name: player2Name.trim() || "Player 2",
          score: 0,
          correctCount: 0,
          wrongCount: 0,
          wrongStreak: 0,
        },
      ],
      rounds,
      roundIndex: 0,
      playerIndex: 0,
      status: "playing",
      answers: [],
      hintedTurns: [],
      effects: {},
      duelAnswers: {},
    };
    return this.getTurn();
  }

  answerDuel(playerIndex, optionIndex) {
    this.#ensurePlaying("duel");
    // Backward-compatible form: answerDuel(optionIndex)
    if (optionIndex === undefined) {
      optionIndex = playerIndex;
      playerIndex = 0;
    }
    return this.#recordDuelAnswer(playerIndex, optionIndex, "answered");
  }

  timeoutDuel() {
    this.#ensurePlaying("duel");
    let result = null;
    for (let playerIndex = 0; playerIndex < 2; playerIndex++) {
      if (!this.state.duelAnswers[playerIndex]) {
        result = this.#recordDuelAnswer(playerIndex, null, "timeout");
      }
    }
    return (
      result || {
        finished: false,
        nextTurn: this.getTurn(),
        alreadyAnswered: true,
      }
    );
  }

  #recordDuelAnswer(playerIndex, optionIndex, answerStatus) {
    if (![0, 1].includes(playerIndex)) throw new Error("Pemain tidak valid.");
    if (this.state.duelAnswers[playerIndex])
      return { ignored: true, nextTurn: this.getTurn() };
    const q = this.state.rounds[this.state.roundIndex][playerIndex];
    const player = this.state.players[playerIndex];
    const isCorrect =
      answerStatus !== "timeout" &&
      q.options[optionIndex] === q.options[q.answer];
    const effect = this.#effectForDuelPlayer(playerIndex);
    const earnedPoints = isCorrect
      ? Math.max(0, Math.round(q.points * effect.pointMultiplier))
      : 0;
    let scorePenalty = 0;
    let scoreReset = false;
    if (isCorrect) {
      player.score += earnedPoints;
      player.correctCount++;
      player.wrongStreak = 0;
    } else {
      player.wrongCount++;
      player.wrongStreak++;
      if (answerStatus === "timeout" && effect.timeoutPenalty) {
        scorePenalty = Math.min(player.score, effect.timeoutPenalty);
        player.score -= scorePenalty;
      }
      if (effect.resetOnThirdWrong && player.wrongStreak >= 3) {
        player.score = 0;
        player.wrongStreak = 0;
        scoreReset = true;
      }
    }
    const selectedAnswer =
      answerStatus === "timeout" ? null : q.options[optionIndex];
    this.state.duelAnswers[playerIndex] = {
      isCorrect,
      status: answerStatus,
      earnedPoints,
      selectedAnswer,
      scorePenalty,
      scoreReset,
    };
    this.state.answers.push({
      playerName: player.name,
      questionId: q.id,
      selectedCorrectly: isCorrect,
      status: answerStatus,
      hintUsed: false,
    });
    storage.unlockQuestion(q.id);

    if (Object.keys(this.state.duelAnswers).length < 2) {
      return {
        waitingForOpponent: true,
        playerName: player.name,
        playerIndex,
        isCorrect,
        pointsEarned: earnedPoints,
        nextTurn: this.getTurn(),
      };
    }

    const roundResults = [0, 1].map((index) => {
      const question = this.state.rounds[this.state.roundIndex][index];
      const answer = this.state.duelAnswers[index];
      return {
        playerIndex: index,
        playerName: this.state.players[index].name,
        isCorrect: answer.isCorrect,
        status: answer.status,
        pointsEarned: answer.earnedPoints,
        selectedAnswer: answer.selectedAnswer,
        correctAnswer: question.options[question.answer],
        score: this.state.players[index].score,
        scorePenalty: answer.scorePenalty,
        scoreReset: answer.scoreReset,
        explanation: question.explanation,
      };
    });
    this.state.duelAnswers = {};
    this.state.roundIndex++;
    if (this.state.roundIndex >= this.state.rounds.length) {
      this.state.status = "finished";
      const [p1, p2] = this.state.players;
      const winner =
        p1.score === p2.score ? null : p1.score > p2.score ? p1.name : p2.name;
      storage.saveDuelResult({
        player1Name: p1.name,
        player2Name: p2.name,
        player1Score: p1.score,
        player2Score: p2.score,
        winner,
      });
      return { finished: true, roundResults, finalResult: this.getResult() };
    }
    return { finished: false, roundResults, nextTurn: this.getTurn() };
  }

  #currentDuelQuestion(playerIndex = 0) {
    return this.state.rounds[this.state.roundIndex][playerIndex];
  }

  #effectForDuelPlayer(playerIndex) {
    const key = `duel:${this.state.roundIndex}:${playerIndex}`;
    if (!this.state.effects[key])
      this.state.effects[key] = shuffle(DUEL_CHAOS_EFFECTS)[0];
    return this.state.effects[key];
  }

  #effectForCurrentTurn() {
    const key = this.#turnKey();
    if (!this.state.effects[key]) {
      const pool =
        this.mode === "solo" ? SOLO_CHAOS_EFFECTS : DUEL_CHAOS_EFFECTS;
      this.state.effects[key] = shuffle(pool)[0];
    }
    return this.state.effects[key];
  }

  #pointsForCurrentTurn(question, hintUsed) {
    const base = pointsFor(question, hintUsed);
    const effect = this.#effectForCurrentTurn();
    const multiplied = Math.round(base * effect.pointMultiplier);
    return Math.max(0, multiplied + (effect.correctBonus || 0));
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
        timeLimit: Math.max(
          8,
          Math.min(28, 20 + this.#effectForCurrentTurn().timeDelta),
        ),
        effect: this.#effectForCurrentTurn(),
        autoHint: Boolean(this.#effectForCurrentTurn().revealHint),
        score: this.state.score,
        hintUsed: this.#isHintUsed(),
        pointsAvailable: this.#pointsForCurrentTurn(q, this.#isHintUsed()),
        question: publicQuestion(q),
      };
    }

    const duelPlayers = [0, 1].map((index) => {
      const q = this.#currentDuelQuestion(index);
      const effect = this.#effectForDuelPlayer(index);
      return {
        playerIndex: index,
        name: this.state.players[index].name,
        question: publicQuestion(q),
        effect,
        answered: Boolean(this.state.duelAnswers[index]),
        timeLimit: Math.max(8, Math.min(28, 20 + effect.timeDelta)),
        pointsAvailable: Math.max(
          0,
          Math.round(q.points * effect.pointMultiplier),
        ),
      };
    });
    return {
      mode: "duel",
      round: this.state.roundIndex + 1,
      totalRounds: this.state.rounds.length,
      scores: this.state.players.map((p) => ({ name: p.name, score: p.score })),
      timeLimit: Math.min(...duelPlayers.map((player) => player.timeLimit)),
      duelPlayers,
      playerIndex: 0,
      playerName: duelPlayers[0].name,
      effect: duelPlayers[0].effect,
      hintUsed: false,
      pointsAvailable: duelPlayers[0].pointsAvailable,
      question: duelPlayers[0].question,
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
        totalQuestions: this.state.questions.length,
      };
    }
    const [p1, p2] = this.state.players;
    return {
      mode: "duel",
      player1: { ...p1 },
      player2: { ...p2 },
      winner:
        p1.score === p2.score
          ? "Seri"
          : p1.score > p2.score
            ? p1.name
            : p2.name,
    };
  }

  getLearningCatalog() {
    const unlocked = new Set(storage.getUnlockedQuestionIds());
    return questions
      .filter((q) => unlocked.has(q.id))
      .map((q) => ({
        id: q.id,
        category: q.category,
        difficulty: q.difficulty,
        question: q.question,
        correctAnswer: q.options[q.answer],
        explanation: q.explanation,
      }));
  }

  getLeaderboard() {
    return {
      solo: storage.getSoloLeaderboard(),
      duel: storage.getDuelLeaderboard(),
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
    },
  };
}
