import { QuizChaosGame, startTurnTimer } from "./game.js";
import { questions } from "./data/questions.js";
import { storage } from "./storage.js";

const game = new QuizChaosGame();
const main = document.querySelector("#main-content");
const header = document.querySelector("#site-header");
const liveRegion = document.querySelector("#live-region");
const categories = [
  "Semua",
  ...new Set(questions.map((question) => question.category)),
];
let timer = null;
let remainingSeconds = 20;
let activeTurn = null;
let feedback = null;
let leaderboardTab = "solo";
let menuOpen = false;

const escapeHtml = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

function announce(message) {
  liveRegion.textContent = "";
  window.setTimeout(() => {
    liveRegion.textContent = message;
  }, 40);
}

function route() {
  return location.hash.replace(/^#/, "").split("?")[0] || "home";
}

function setupMode() {
  return location.hash.includes("duel") ? "duel" : "solo";
}

function stopTimer() {
  if (timer) timer.stop();
  timer = null;
}

function categoryOptions() {
  return categories
    .map(
      (category) =>
        `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`,
    )
    .join("");
}

function renderHeader() {
  const current = route();
  const currentFor = (target) =>
    current === target ? ' aria-current="page"' : "";
  header.innerHTML = `
    <nav class="nav-wrap" aria-label="Navigasi utama">
      <a class="brand" href="#home" aria-label="Chaos Quiz, beranda"><span class="brand-mark" aria-hidden="true">?</span>Chaos Quiz</a>
      <button class="menu-button" type="button" data-action="toggle-menu" aria-label="${menuOpen ? "Tutup menu" : "Buka menu"}" aria-controls="primary-navigation" aria-expanded="${menuOpen}">☰</button>
      <div class="nav-links ${menuOpen ? "is-open" : ""}" id="primary-navigation">
        <a href="#setup"${currentFor("setup")}>Main</a>
        <a href="#leaderboard"${currentFor("leaderboard")}>Peringkat</a>
        <a href="#catalog"${currentFor("catalog")}>Katalog</a>
      </div>
    </nav>`;
}

function renderHome() {
  const data = storage.getAll();
  main.innerHTML = `
    <section class="page">
      <div class="hero">
        <div>
          <p class="eyebrow">Main cepat, mikir cerdas</p>
          <h1>Siap bikin otakmu jadi chaos?</h1>
          <p class="lead">Jawab soal, kalahkan timer, dan kumpulkan poin. Main sendiri atau adu cepat dengan temanmu.</p>
          <div class="cta-row"><a class="button button-primary" href="#setup">Mulai bermain</a><a class="button button-secondary" href="#leaderboard">Lihat peringkat</a></div>
        </div>
        <div class="hero-art" aria-hidden="true"><span class="shape shape-one"></span><span class="shape shape-two"></span><span class="shape shape-three"></span><div class="hero-card"><small>SOAL #07 · SAINS</small><strong>Planet merah itu apa?</strong><div class="hero-bar"><span></span></div></div></div>
      </div>
      <section class="section" aria-labelledby="mode-title"><div class="section-title"><div><p class="eyebrow">Pilih gaya mainmu</p><h2 id="mode-title">Masuk ke arena</h2></div></div><div class="grid feature-grid"><article class="card feature-card"><span class="feature-icon" aria-hidden="true">01</span><h3>Solo sprint</h3><p>Hadapi 10 soal bertingkat dan kejar skor tertinggi dalam 20 detik tiap soal.</p></article><article class="card feature-card"><span class="feature-icon" aria-hidden="true">VS</span><h3>Duel teman</h3><p>Bergantian menjawab dalam 10 ronde untuk menentukan siapa yang paling cepat berpikir.</p></article><article class="card feature-card"><span class="feature-icon" aria-hidden="true">50%</span><h3>Hint cerdas</h3><p>Butuh bantuan? Buka hint sekali, tapi poin maksimal soal akan berkurang setengah.</p></article></div></section>
      <section class="section" aria-labelledby="stats-title"><div class="section-title"><div><p class="eyebrow">Perjalananmu</p><h2 id="stats-title">Statistik lokal</h2></div></div><div class="grid stat-grid"><article class="card"><strong class="stat-value">${data.soloLeaderboard.length}</strong><span class="stat-label">Permainan solo tersimpan</span></article><article class="card"><strong class="stat-value">${data.duelLeaderboard.length}</strong><span class="stat-label">Duel tersimpan</span></article><article class="card"><strong class="stat-value">${data.unlockedQuestionIds.length}/${questions.length}</strong><span class="stat-label">Soal di katalog terbuka</span></article></div></section>
    </section>`;
}

function renderSetup() {
  const mode = setupMode();
  const duelFields =
    mode === "duel"
      ? `<div class="field"><label for="player-two">Nama pemain 2 <span aria-hidden="true">*</span></label><input id="player-two" name="player-two" autocomplete="nickname" required maxlength="30" placeholder="Contoh: Raka" /></div>`
      : "";
  main.innerHTML = `<section class="page setup-shell setup-page" data-mode="${mode}"><p class="eyebrow">Atur pertandingan</p><h1>${mode === "solo" ? "Mulai solo sprint" : "Siapkan duel"}</h1><p class="lead">${mode === "solo" ? "Pilih kategori dan kalahkan waktu." : "Masukkan dua nama, lalu bergantian menjawab tiap ronde."}</p><div class="setup-card"><div class="mode-switch" aria-label="Pilih mode permainan"><a href="#setup?mode=solo" ${mode === "solo" ? 'aria-current="page"' : ""}>Solo</a><a href="#setup?mode=duel" ${mode === "duel" ? 'aria-current="page"' : ""}>Duel</a></div><form id="game-setup" novalidate><div class="form-grid"><div class="field"><label for="player-one">${mode === "solo" ? "Nama pemain" : "Nama pemain 1"} <span aria-hidden="true">*</span></label><input id="player-one" name="player-one" autocomplete="nickname" required maxlength="30" placeholder="Contoh: Dityas" /></div>${duelFields}<div class="field"><label for="category">Kategori soal</label><select id="category" name="category">${categoryOptions()}</select><p class="help-text">Setiap permainan terdiri dari 10 soal dengan kesulitan bertingkat.</p></div><p class="form-error" id="setup-error" role="alert"></p><button class="button button-primary" type="submit">${mode === "solo" ? "Mulai Solo" : "Mulai Duel"}</button></div></form></div></section>`;
}

function scoreBoard(turn) {
  if (turn.mode === "solo")
    return `<div class="scoreboard"><div class="score-chip is-active"><span>Pemain</span><strong class="score-name" title="${escapeHtml(turn.playerName)}">${escapeHtml(turn.playerName)}</strong></div><div class="score-chip"><span>Skor</span><strong class="score-name">${turn.score} poin</strong></div></div>`;
  return `<div class="scoreboard">${turn.scores.map((player, index) => `<div class="score-chip ${index === turn.playerIndex ? "is-active" : ""}"><span>${index === turn.playerIndex ? "Giliran aktif" : "Menunggu"}</span><strong class="score-name" title="${escapeHtml(player.name)}">${escapeHtml(player.name)} · ${player.score}</strong></div>`).join("")}</div>`;
}

function renderPlay() {
  if (!activeTurn) {
    location.hash = "#setup";
    return;
  }
  const turn = activeTurn;
  const current = turn.mode === "solo" ? turn.questionNumber : turn.round;
  const total = turn.mode === "solo" ? turn.totalQuestions : turn.totalRounds;
  const progress = (current / total) * 100;
  const difficulty = ["", "Mudah", "Mudah", "Sedang", "Sulit", "Sulit"][
    turn.question.difficulty
  ];
  const hintText = turn.hintUsed
    ? `<p class="hint-copy is-open"><strong>Hint:</strong> ${escapeHtml(turn.question.hint)} <span>(maks. ${turn.pointsAvailable} poin)</span></p>`
    : `<p class="hint-copy">Buka hint untuk bantuan. Poin maksimum menjadi ${Math.round(turn.question.points / 2)}.</p>`;
  main.innerHTML = `<section class="game-page play-page"><div class="game-top"><span class="progress-copy">${turn.mode === "solo" ? `Soal ${current} dari ${total}` : `Ronde ${current} dari ${total}`}</span><span class="timer" id="timer" aria-label="Sisa waktu">${remainingSeconds} dtk</span></div><div class="progress-track" aria-label="Progres permainan"><span style="width:${progress}%"></span></div>${scoreBoard(turn)}<article class="question-card"><div class="question-meta"><span class="tag">${escapeHtml(turn.question.category)}</span><span class="tag">${difficulty}</span><span class="tag tag-points">Maks. ${turn.pointsAvailable} poin</span></div><h1>${escapeHtml(turn.question.question)}</h1><div class="options" aria-label="Pilihan jawaban">${turn.question.options.map((option, index) => `<button type="button" class="option" data-action="answer" data-index="${index}"><span class="option-letter" aria-hidden="true">${String.fromCharCode(65 + index)}</span><span>${escapeHtml(option)}</span></button>`).join("")}</div><div class="hint-area">${hintText}<button class="button button-ghost" type="button" data-action="hint" ${turn.hintUsed ? "disabled" : ""}>${turn.hintUsed ? "Hint dipakai" : "Pakai hint"}</button></div></article></section>`;
  startTimer(remainingSeconds || turn.timeLimit);
}

function startTimer(seconds) {
  stopTimer();
  const timerElement = document.querySelector("#timer");
  timer = startTurnTimer(
    (remaining) => {
      remainingSeconds = remaining;
      if (!timerElement) return;
      timerElement.textContent = `${remaining} dtk`;
      timerElement.classList.toggle("is-urgent", remaining <= 5);
    },
    () => submitAnswer(null, true),
    seconds,
  );
}

function renderFeedback() {
  const correct = feedback.isCorrect;
  main.innerHTML = `<section class="page results-shell"><article class="results-card feedback"><div class="feedback-mark ${correct ? "" : "is-wrong"}" aria-hidden="true">${correct ? "✓" : "!"}</div><p class="eyebrow">${feedback.status === "timeout" ? "Waktu habis" : correct ? "Jawaban benar" : "Belum tepat"}</p><h1>${correct ? `+${feedback.pointsEarned} poin!` : "Tetap semangat!"}</h1><p class="feedback-answer">Jawaban yang benar: <strong>${escapeHtml(feedback.correctAnswer)}</strong></p><p>${escapeHtml(feedback.explanation)}</p>${feedback.hintUsed ? `<p class="help-text">Hint dipakai: poin maksimum soal ini menjadi ${feedback.pointsPossible}.</p>` : ""}<div class="cta-row"><button class="button button-primary" data-action="continue" type="button">${feedback.finished ? "Lihat hasil" : "Soal berikutnya"}</button></div></article></section>`;
  announce(
    feedback.status === "timeout"
      ? "Waktu habis. Jawaban benar ditampilkan."
      : correct
        ? "Jawaban benar."
        : "Jawaban belum tepat.",
  );
}

function renderResults() {
  const result = game.getResult();
  if (!result) {
    location.hash = "#home";
    return;
  }
  let content;
  if (result.mode === "solo") {
    const accuracy = Math.round(
      (result.correctCount / result.totalQuestions) * 100,
    );
    content = `<p class="eyebrow">Permainan selesai</p><h1>Kerja bagus, ${escapeHtml(result.playerName)}!</h1><p class="result-number">${result.score}<span> poin</span></p><div class="result-summary"><div><strong>${result.correctCount}</strong><span>Benar</span></div><div><strong>${result.wrongCount}</strong><span>Salah</span></div><div><strong>${accuracy}%</strong><span>Akurasi</span></div></div>`;
  } else {
    const tie = result.winner === "Seri";
    content = `<p class="eyebrow">Duel selesai</p><h1>${tie ? "Duel berakhir seri!" : `${escapeHtml(result.winner)} menang!`}</h1><div class="result-summary"><div><strong>${escapeHtml(result.player1.name)}</strong><span>${result.player1.score} poin · ${result.player1.correctCount} benar</span></div><div><strong>VS</strong><span>10 ronde</span></div><div><strong>${escapeHtml(result.player2.name)}</strong><span>${result.player2.score} poin · ${result.player2.correctCount} benar</span></div></div>`;
  }
  main.innerHTML = `<section class="page results-shell"><article class="results-card">${content}<div class="cta-row"><a class="button button-primary" href="#setup">Main lagi</a><a class="button button-secondary" href="#leaderboard">Lihat peringkat</a></div></article></section>`;
  announce("Permainan selesai. Hasil ditampilkan.");
}

function renderLeaderboard() {
  const board = game.getLeaderboard()[leaderboardTab];
  const rows = board.length
    ? board
        .map((entry, index) => {
          const meta =
            leaderboardTab === "solo"
              ? `${entry.correctCount}/${entry.totalQuestions} benar`
              : `${escapeHtml(entry.player1Name)} vs ${escapeHtml(entry.player2Name)}`;
          const name =
            leaderboardTab === "solo"
              ? entry.playerName
              : entry.winner || "Seri";
          const score =
            leaderboardTab === "solo"
              ? `${entry.score} poin`
              : `${entry.player1Score}–${entry.player2Score}`;
          return `<li class="rank-row"><span class="rank-number">${index + 1}</span><div><span class="rank-name">${escapeHtml(name)}</span><span class="rank-meta">${meta}</span></div><strong class="rank-score">${score}</strong></li>`;
        })
        .join("")
    : `<div class="empty-state">Belum ada ${leaderboardTab === "solo" ? "skor solo" : "hasil duel"}. Mulai bermain untuk mengisi papan peringkat.</div>`;
  main.innerHTML = `<section class="page"><p class="eyebrow">Papan skor lokal</p><h1>Siapa yang paling chaos?</h1><p class="lead">Peringkat tersimpan di perangkat ini.</p><div class="tabs" role="tablist" aria-label="Jenis peringkat"><button class="tab" data-action="leaderboard-tab" data-tab="solo" role="tab" aria-selected="${leaderboardTab === "solo"}">Solo</button><button class="tab" data-action="leaderboard-tab" data-tab="duel" role="tab" aria-selected="${leaderboardTab === "duel"}">Duel</button></div><ol class="ranking-list">${rows}</ol></section>`;
}

function renderCatalog() {
  const catalog = game.getLearningCatalog();
  const list = catalog.length
    ? catalog
        .map(
          (item) =>
            `<details class="card catalog-item"><summary><span class="tag">${escapeHtml(item.category)}</span> <strong>${escapeHtml(item.question)}</strong></summary><p><strong>Jawaban:</strong> ${escapeHtml(item.correctAnswer)}</p><p>${escapeHtml(item.explanation)}</p></details>`,
        )
        .join("")
    : `<div class="empty-state">Katalog masih kosong. Jawab soal dalam permainan untuk membuka rangkuman belajarnya.</div>`;
  main.innerHTML = `<section class="page"><p class="eyebrow">Belajar dari permainan</p><h1>Katalog soal terbuka</h1><p class="lead">Soal yang sudah kamu temui tersimpan di sini bersama jawaban dan penjelasannya.</p><div class="catalog-list">${list}</div></section>`;
}

function render() {
  stopTimer();
  menuOpen = false;
  const currentRoute = route();
  document.body.dataset.route = currentRoute;
  renderHeader();
  switch (currentRoute) {
    case "setup":
      renderSetup();
      break;
    case "play":
      renderPlay();
      break;
    case "feedback":
      renderFeedback();
      break;
    case "results":
      renderResults();
      break;
    case "leaderboard":
      renderLeaderboard();
      break;
    case "catalog":
      renderCatalog();
      break;
    default:
      renderHome();
      break;
  }
  main.focus({ preventScroll: true });
}

function submitAnswer(index, timedOut = false) {
  if (!activeTurn || feedback) return;
  stopTimer();
  feedback =
    activeTurn.mode === "solo"
      ? timedOut
        ? game.timeoutSolo()
        : game.answerSolo(index)
      : timedOut
        ? game.timeoutDuel()
        : game.answerDuel(index);
  feedback.status = timedOut ? "timeout" : "answered";
  location.hash = "#feedback";
}

document.addEventListener("click", (event) => {
  const control = event.target.closest("[data-action]");
  if (!control) return;
  const action = control.dataset.action;
  if (action === "toggle-menu") {
    menuOpen = !menuOpen;
    renderHeader();
    return;
  }
  if (action === "answer") submitAnswer(Number(control.dataset.index));
  if (action === "hint") {
    const hint = game.useHint();
    if (hint.available) {
      activeTurn = game.getTurn();
      announce(`Hint dibuka. Poin maksimum kini ${hint.pointsAvailable}.`);
      render();
    }
  }
  if (action === "continue") {
    if (feedback.finished) {
      feedback = null;
      activeTurn = null;
      location.hash = "#results";
    } else {
      activeTurn = feedback.nextTurn;
      remainingSeconds = activeTurn.timeLimit;
      feedback = null;
      location.hash = "#play";
    }
  }
  if (action === "leaderboard-tab") {
    leaderboardTab = control.dataset.tab;
    renderLeaderboard();
  }
});

document.addEventListener("submit", (event) => {
  if (event.target.id !== "game-setup") return;
  event.preventDefault();
  const mode = setupMode();
  const form = new FormData(event.target);
  const one = String(form.get("player-one") || "").trim();
  const two = String(form.get("player-two") || "").trim();
  const category = String(form.get("category") || "Semua");
  const error = document.querySelector("#setup-error");
  if (!one || (mode === "duel" && !two)) {
    error.textContent = "Isi nama pemain terlebih dahulu.";
    document.querySelector(!one ? "#player-one" : "#player-two").focus();
    return;
  }
  try {
    activeTurn =
      mode === "solo"
        ? game.startSolo(one, category)
        : game.startDuel(one, two, category);
    remainingSeconds = activeTurn.timeLimit;
    feedback = null;
    location.hash = "#play";
  } catch (caught) {
    error.textContent =
      caught.message || "Permainan belum dapat dimulai. Coba kategori lain.";
  }
});

window.addEventListener("hashchange", render);
window.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menuOpen) {
    menuOpen = false;
    renderHeader();
  }
});
render();
