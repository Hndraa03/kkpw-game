import { QuizChaosGame, startTurnTimer } from "./game.js";
import { questions } from "./data/questions.js";
import { storage, levelStorage } from "./storage.js";
import { getUser, logout } from "./auth.js";
import { sound } from "./sound.js";

const game = new QuizChaosGame();
const main = document.querySelector("#main-content");
const header = document.querySelector("#site-header");
const liveRegion = document.querySelector("#live-region");

const categories = ["Semua", ...new Set(questions.map((q) => q.category))];

let timer = null;
let remainingSeconds = 20;
let activeTurn = null;
let feedback = null;
let leaderboardTab = "solo";
let menuOpen = false;
let duelSelections = [0, 0];
let timeSoundPlayed = false;

const escapeHtml = (val) =>
  String(val ?? "").replace(/[&<>"']/g, (m) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  }[m]));

function announce(msg) {
  liveRegion.textContent = "";
  setTimeout(() => { liveRegion.textContent = msg; }, 40);
}

const route = () => location.hash.replace(/^#/, "").split("?")[0] || "home";
const setupMode = () => location.hash.includes("duel") ? "duel" : "solo";
const stopTimer = () => { if (timer) timer.stop(); timer = null; };
const categoryOptions = () => categories.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");

// ===============================
// TEXT DEBUFF ENGINE
// ===============================
function applyTextDebuff(value, mode) {
  const text = String(value ?? "");
  if (!mode) return { text, className: "", dir: "auto" };

  const maps = {
    german: { Siapa: "Wer", siapa: "wer", Apa: "Was", apa: "was", Kapan: "Wann", kapan: "wann", Dimana: "Wo", dimana: "wo", ibukota: "Hauptstadt", Ibukota: "Hauptstadt", planet: "Planet", adalah: "ist", yang: "welche", dari: "aus", dan: "und" },
    alay: { a: "4", i: "1", e: "3", o: "0", s: "5", A: "4", I: "1", E: "3", O: "0", S: "5" },
    alien: { a: "∆", b: "ß", c: "¢", d: "Ð", e: "Ξ", f: "Ғ", g: "Ǥ", h: "Ħ", i: "¡", j: "Ј", k: "Ҡ", l: "Ł", m: "Μ", n: "И", o: "Ø", p: "Þ", q: "Ҩ", r: "Я", s: "§", t: "Ŧ", u: "Ц", v: "Ѵ", w: "Ш", x: "Ж", y: "Ұ", z: "Ƶ" },
    japanese: { a: "ア", i: "イ", u: "ウ", e: "エ", o: "オ", ka: "カ", ki: "キ", ku: "ク", ke: "ケ", ko: "コ", sa: "サ", shi: "シ", su: "ス", se: "セ", so: "ソ", ta: "タ", chi: "チ", tsu: "ツ", te: "テ", to: "ト", na: "ナ", ni: "ニ", nu: "ヌ", ne: "ネ", no: "ノ", ha: "ハ", hi: "ヒ", fu: "フ", he: "ヘ", ho: "ホ", ma: "マ", mi: "ミ", mu: "ム", me: "メ", mo: "モ", ya: "ヤ", yu: "ユ", yo: "ヨ", ra: "ラ", ri: "リ", ru: "ル", re: "レ", ro: "ロ", wa: "ワ", wo: "ヲ", n: "ン" }
  };

  if (mode === "censor") {
    let i = 0;
    return { text: text.replace(/[A-Za-zÀ-ÿ]+/g, (w) => ++i % 2 === 0 && w.length > 2 ? "██████" : w), className: "", dir: "auto" };
  }
  if (mode === "typo") {
    return { text: text.replace(/[A-Za-zÀ-ÿ]{5,}/g, (w) => w[0] + w.slice(1, -1).split("").reverse().join("") + w.at(-1)), className: "", dir: "auto" };
  }
  if (mode === "emoji") {
    const icons = ["🤔", "📜", "💡", "👀", "🧠", "❓", "🛸", "✨"];
    return { text: icons.slice(0, Math.max(3, Math.min(7, Math.ceil(text.length / 12)))).join(" "), className: "text-debuff-emoji", dir: "auto" };
  }
  if (mode === "alay") return { text: [...text].map((c) => maps.alay[c] || c).join(""), className: "", dir: "auto" };
  if (mode === "alien") return { text: [...text.toLowerCase()].map((c) => maps.alien[c] || c).join(""), className: "", dir: "auto" };
  if (mode === "german") return { text: text.replace(/\b[\p{L}]+\b/gu, (w) => maps.german[w] || w), className: "", dir: "auto" };
  if (mode === "japanese") {
    let out = text.toLowerCase();
    for (const [l, k] of Object.entries(maps.japanese).sort((a, b) => b[0].length - a[0].length)) {
      out = out.replaceAll(l, k);
    }
    return { text: out, className: "", dir: "auto" };
  }
  if (mode === "arabic") {
    const latin = { a: "ا", b: "ب", c: "ك", d: "د", e: "ي", f: "ف", g: "ج", h: "ه", i: "ي", j: "ج", k: "ك", l: "ل", m: "م", n: "ن", o: "و", p: "ب", q: "ق", r: "ر", s: "س", t: "ت", u: "و", v: "ف", w: "و", x: "كس", y: "ي", z: "ز" };
    return { text: [...text.toLowerCase()].map((c) => latin[c] || c).join(""), className: "", dir: "rtl" };
  }
  if (mode === "typewriter") return { text, className: "text-debuff-typewriter", dir: "auto" };
  if (mode === "jump") return { text, className: "text-debuff-jump", dir: "auto" };
  return { text, className: "", dir: "auto" };
}

const renderDebuffedText = (val, mode, extra = "") => {
  const res = applyTextDebuff(val, mode);
  return `<span class="${extra} ${res.className}" dir="${res.dir}">${escapeHtml(res.text)}</span>`;
};

const visualDebuffClass = (eff) => eff?.visualMode ? `debuff-${eff.visualMode}` : "";

// ===============================
// HEADER & LEVEL MODAL
// ===============================
function renderHeader() {
  const cur = route();
  const username = getUser() ?? "Pengguna";
  const level = levelStorage.get();
  const curFor = (t) => cur === t ? ' aria-current="page"' : "";

  header.innerHTML = `
    <nav class="nav-wrap" aria-label="Navigasi utama">
      <a class="brand" href="#home" aria-label="Chaos Quiz, beranda"><span class="brand-mark" aria-hidden="true">?</span> Chaos Quiz</a>
      <div class="nav-links ${menuOpen ? "is-open" : ""}" id="primary-navigation">
        <a href="#setup"${curFor("setup")}>Main</a>
        <a href="#leaderboard"${curFor("leaderboard")}>Peringkat</a>
        <a href="#catalog"${curFor("catalog")}>Katalog</a>
      </div>
      <div class="nav-right">
        <button class="menu-button" type="button" data-action="toggle-menu" aria-label="${menuOpen ? "Tutup menu" : "Buka menu"}" aria-controls="primary-navigation" aria-expanded="${menuOpen}">☰</button>
        <div class="user-menu" id="user-menu">
          <button class="user-avatar-btn" type="button" data-action="toggle-user-menu" aria-label="Menu pengguna: ${escapeHtml(username)}" aria-haspopup="true" aria-expanded="false" id="user-avatar-btn">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>
          </button>
          <div class="user-dropdown" id="user-dropdown" role="menu" aria-hidden="true">
            <div class="user-dropdown-info"><span class="user-dropdown-label">Masuk sebagai</span><strong class="user-dropdown-name">${escapeHtml(username)}</strong></div>
            <div class="user-dropdown-divider"></div>
            <div class="user-dropdown-level">
              <span class="user-dropdown-label">Level saat ini</span>
              <div class="user-level-row">
                <span class="level-badge level-badge--${levelStorage.color(level)}">${levelStorage.label(level)}</span>
                <button class="user-level-change-btn" type="button" data-action="open-level-modal" role="menuitem" aria-label="Ubah level kesulitan">Ubah</button>
              </div>
            </div>
            <div class="user-dropdown-divider"></div>
            <button class="user-dropdown-logout" type="button" data-action="logout" role="menuitem">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg> Keluar
            </button>
          </div>
        </div>
      </div>
    </nav>`;
}

function renderLevelModal() {
  document.getElementById("level-modal")?.remove();
  const level = levelStorage.get();
  const levels = [
    { key: "easy", label: "Mudah", color: "mint", desc: "Soal dasar, santai." },
    { key: "medium", label: "Sedang", color: "yellow", desc: "Butuh pikiran ekstra." },
    { key: "hard", label: "Sulit", color: "coral", desc: "Tantangan maksimal." },
    { key: "random", label: "Acak", color: "purple", desc: "Level berubah tiap soal." }
  ];

  const options = levels.map((l) => `
    <button type="button" class="level-modal-btn ${level === l.key ? "is-active" : ""}" data-action="set-level" data-level="${l.key}" aria-pressed="${level === l.key}">
      <span class="level-modal-dot level-modal-dot--${l.color}"></span>
      <span class="level-modal-info"><strong>${l.label}</strong><small>${l.desc}</small></span>
      <span class="level-modal-check" aria-hidden="true">✓</span>
    </button>`).join("");

  const overlay = document.createElement("div");
  overlay.id = "level-modal";
  overlay.className = "level-modal-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.innerHTML = `
    <div class="level-modal-box">
      <div class="level-modal-head"><h2>Pilih Level</h2><button type="button" class="level-modal-close" data-action="close-level-modal">✕</button></div>
      <p class="level-modal-sub">Level berlaku untuk permainan berikutnya.</p>
      <div class="level-modal-options">${options}</div>
    </div>`;

  document.body.appendChild(overlay);
  overlay.addEventListener("click", (e) => { if (e.target === overlay) closeLevelModal(); });
  overlay.querySelector(".level-modal-btn.is-active")?.focus();
}

function closeLevelModal() {
  document.getElementById("level-modal")?.remove();
  renderHeader();
  document.getElementById("user-avatar-btn")?.focus();
}

// ===============================
// PAGES RENDERERS
// ===============================
function renderHome() {
  const data = storage.getAll();
  main.innerHTML = `
    <section class="page">
      <div class="hero">
        <div>
          <h1>Main cepat, mikir cerdas</h1>
          <p class="lead">Jawab soal, kalahkan timer, dan kumpulkan poin. Main sendiri atau adu cepat dengan temanmu.</p>
          <div class="cta-row"><a class="button button-primary" href="#setup">Mulai bermain</a><a class="button button-secondary" href="#leaderboard">Lihat peringkat</a></div>
        </div>
        <div class="hero-art" aria-hidden="true">
          <span class="shape shape-one"></span><span class="shape shape-two"></span><span class="shape shape-three"></span>
          <div class="hero-card"><small>SOAL #07 · SAINS</small><strong>Planet merah itu apa?</strong><div class="hero-bar"><span></span></div></div>
        </div>
      </div>
      <section class="section">
        <div class="section-title"><div><p class="eyebrow">Pilih gaya mainmu</p><h2>Masuk ke arena</h2></div></div>
        <div class="grid feature-grid">
          <article class="card feature-card"><span class="feature-icon">01</span><h3>Solo sprint</h3><p>Hadapi 10 soal bertingkat dan kejar skor tertinggi dalam 20 detik tiap soal.</p></article>
          <article class="card feature-card"><span class="feature-icon">VS</span><h3>Duel teman</h3><p>Jawab soal secara bersamaan dalam 10 ronde untuk menentukan siapa yang paling cepat berpikir.</p></article>
          <article class="card feature-card"><span class="feature-icon">50%</span><h3>Hint cerdas</h3><p>Butuh bantuan? Buka hint sekali, tapi poin maksimal soal akan berkurang setengah.</p></article>
        </div>
      </section>
      <section class="section">
        <div class="section-title"><div><p class="eyebrow">Perjalananmu</p><h2>Statistik lokal</h2></div></div>
        <div class="grid stat-grid">
          <article class="card"><strong class="stat-value">${data.soloLeaderboard.length}</strong><span class="stat-label">Permainan solo tersimpan</span></article>
          <article class="card"><strong class="stat-value">${data.duelLeaderboard.length}</strong><span class="stat-label">Duel tersimpan</span></article>
          <article class="card"><strong class="stat-value">${data.unlockedQuestionIds.length}/${questions.length}</strong><span class="stat-label">Soal di katalog terbuka</span></article>
        </div>
      </section>
    </section>`;
}

function renderSetup() {
  const mode = setupMode();
  const duelFields = mode === "duel" ? `<div class="field"><label for="player-two">Nama pemain 2 *</label><input id="player-two" name="player-two" required maxlength="30" placeholder="Contoh: Raka"/></div>` : "";

  main.innerHTML = `
    <section class="page setup-shell setup-page" data-mode="${mode}">
      <p class="eyebrow">Atur pertandingan</p>
      <h1>${mode === "solo" ? "Mulai solo sprint" : "Siapkan duel"}</h1>
      <p class="lead">${mode === "solo" ? "Pilih kategori dan kalahkan waktu." : "Masukkan dua nama, lalu jawab bersamaan di layar terbagi."}</p>
      <div class="setup-card">
        <div class="mode-switch"><a href="#setup?mode=solo" ${mode === "solo" ? 'aria-current="page"' : ""}>Solo</a><a href="#setup?mode=duel" ${mode === "duel" ? 'aria-current="page"' : ""}>Duel</a></div>
        <form id="game-setup" novalidate>
          <div class="form-grid">
            <div class="field"><label for="player-one">${mode === "solo" ? "Nama pemain" : "Nama pemain 1"} *</label><input id="player-one" name="player-one" required maxlength="30" placeholder="Contoh: Dityas"/></div>
            ${duelFields}
            <div class="field"><label for="category">Kategori soal</label><select id="category" name="category">${categoryOptions()}</select><p class="help-text">Setiap permainan terdiri dari 10 soal dengan kesulitan bertingkat.</p></div>
            <p class="form-error" id="setup-error" role="alert"></p>
            <button class="button button-primary" type="submit">${mode === "solo" ? "Mulai Solo" : "Mulai Duel"}</button>
          </div>
        </form>
      </div>
    </section>`;
}

function renderPlay() {
  if (!activeTurn) { location.hash = "#setup"; return; }
  const turn = activeTurn;

  if (turn.mode === "duel") {
    const cards = turn.duelPlayers.map((player, idx) => {
      const isBuff = player.effect.type === "buff";
      return `
        <article class="duel-player-panel ${idx === 0 ? "player-one" : "player-two"} ${player.answered ? "has-answered" : ""} ${visualDebuffClass(player.effect)}">
          <header class="duel-player-head">
            <div><span class="duel-player-label">PLAYER ${idx + 1}</span><h2>${escapeHtml(player.name)}</h2></div>
            <strong>${turn.scores[idx].score} poin</strong>
          </header>
          <div class="duel-effect ${isBuff ? "is-buff" : "is-debuff"}">
            <strong>${isBuff ? "⚡ BUFF" : "☠️ DEBUFF"} · ${escapeHtml(player.effect.name)}</strong>
            <span>${escapeHtml(player.effect.description)}</span>
          </div>
          <p class="duel-question">${renderDebuffedText(player.question.question, player.effect.textMode, "question-debuff-text")}</p>
          <div class="duel-options">
            ${player.question.options.map((opt, oIdx) => `
              <button type="button" class="option duel-option ${duelSelections[idx] === oIdx ? "is-selected" : ""}" data-action="duel-answer" data-player-index="${idx}" data-index="${oIdx}" aria-pressed="${duelSelections[idx] === oIdx}" ${player.answered ? "disabled" : ""}>
                <span class="option-letter">${String.fromCharCode(65 + oIdx)}</span>
                ${renderDebuffedText(opt, player.effect.textMode, "option-debuff-text")}
              </button>`).join("")}
          </div>
          <p class="duel-controls">${player.answered ? "Jawaban terkunci · menunggu lawan" : (idx === 0 ? "W / S untuk memilih · SPACE untuk menjawab" : "↑ / ↓ untuk memilih · ENTER untuk menjawab")}</p>
        </article>`;
    }).join("");

    main.innerHTML = `
      <section class="game-page play-page duel-play-page">
        <div class="game-top"><span class="progress-copy">Ronde ${turn.round} dari ${turn.totalRounds}</span><span class="timer" id="timer">${remainingSeconds} dtk</span></div>
        <div class="progress-track"><span style="width: ${(turn.round / turn.totalRounds) * 100}%"></span></div>
        <div class="duel-split-screen">${cards}</div>
      </section>`;
    startTimer(remainingSeconds || turn.timeLimit);
    return;
  }

  const current = turn.questionNumber;
  const total = turn.totalQuestions;
  const progress = (current / total) * 100;
  const diff = ["", "Mudah", "Mudah", "Sedang", "Sulit", "Sulit"][turn.question.difficulty];
  const isBuff = turn.effect.type === "buff";

  main.innerHTML = `
    <section class="game-page play-page solo-play-page">
      <div class="game-top"><span class="progress-copy">Soal ${current} dari ${total}</span><span class="timer" id="timer">${remainingSeconds} dtk</span></div>
      <div class="progress-track"><span style="width: ${progress}%"></span></div>
      <article class="duel-player-panel solo-player-panel ${visualDebuffClass(turn.effect)}">
        <header class="duel-player-head"><div><span class="duel-player-label">SOLO SPRINT</span><h2>${escapeHtml(turn.playerName)}</h2></div><strong>${turn.score} poin</strong></header>
        <div class="duel-effect ${isBuff ? "is-buff" : "is-debuff"}">
          <strong>${isBuff ? "⚡ BUFF" : "☠️ DEBUFF"} · ${escapeHtml(turn.effect.name)}</strong>
          <span>${escapeHtml(turn.effect.description)}</span>
        </div>
        <div class="solo-question-meta"><span class="tag">${escapeHtml(turn.question.category)}</span><span class="tag">${diff}</span><span class="tag tag-points">Maks. ${turn.pointsAvailable} poin</span></div>
        <p class="duel-question">${renderDebuffedText(turn.question.question, turn.effect.textMode, "question-debuff-text")}</p>
        <div class="duel-options">
          ${turn.question.options.map((opt, i) => `
            <button type="button" class="option duel-option" data-action="answer" data-index="${i}">
              <span class="option-letter">${String.fromCharCode(65 + i)}</span>
              ${renderDebuffedText(opt, turn.effect.textMode, "option-debuff-text")}
            </button>`).join("")}
        </div>
        <div class="solo-hint-area">
          <p class="hint-copy ${turn.hintUsed || turn.autoHint ? "is-open" : ""}"><strong>Hint:</strong> ${escapeHtml(turn.question.hint)} <span>(maks. ${turn.pointsAvailable} poin)</span></p>
          <button class="button button-ghost" type="button" data-action="hint" ${turn.hintUsed || turn.autoHint ? "disabled" : ""}>${turn.autoHint ? "Hint gratis aktif" : turn.hintUsed ? "Hint dipakai" : "Pakai hint"}</button>
        </div>
      </article>
    </section>`;
  startTimer(remainingSeconds || turn.timeLimit);
}

function renderFeedback() {
  if (feedback.roundResults) {
    const cards = feedback.roundResults.map((res, i) => {
      const isTimeout = res.status === "timeout" || res.selectedAnswer == null;
      const isCorrect = res.isCorrect;
      const penalty = res.scoreReset ? "Masuk jurang! Skor kembali 0." : res.scorePenalty ? `Bocor alus! Skor −${res.scorePenalty} poin.` : "";
      return `
        <article class="duel-result-card ${isCorrect ? "is-correct" : "is-wrong"}">
          <div class="duel-result-header">
            <div class="duel-player-info">
              <span class="player-avatar ${i === 1 ? "is-player-two" : ""}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg></span>
              <div><span class="duel-player-tag">PLAYER ${i + 1}</span><h2 class="duel-player-name">${escapeHtml(res.playerName)}</h2></div>
            </div>
            <span class="duel-status-badge ${isCorrect ? "is-correct" : "is-wrong"}">${isTimeout ? "⏱ Waktu Habis" : isCorrect ? "✓ Benar" : "✕ Salah"}</span>
          </div>
          <div class="duel-answer-box">
            <div class="duel-answer-item"><span class="answer-label">Jawabanmu</span><p class="answer-value user-answer">${isTimeout ? "Tidak menjawab" : escapeHtml(res.selectedAnswer ?? "")}</p></div>
            ${!isCorrect ? `<div class="duel-answer-item is-solution"><span class="answer-label">Jawaban Benar</span><p class="answer-value correct-answer">${escapeHtml(res.correctAnswer)}</p></div>` : ""}
          </div>
          <div class="duel-result-footer"><span class="points-earned ${(res.pointsEarned ?? 0) > 0 ? "has-points" : ""}">+${res.pointsEarned ?? 0} poin</span><span class="total-score">Total Skor: <strong>${res.score}</strong></span></div>
          ${penalty ? `<p class="duel-result-note">${penalty}</p>` : ""}
        </article>`;
    }).join("");

    main.innerHTML = `
      <section class="page results-shell">
        <article class="results-card feedback duel-feedback-card">
          <p class="eyebrow">Ronde selesai</p><h1 class="feedback-title">Hasil kedua pemain</h1>
          <div class="duel-results-grid">${cards}</div>
          <div class="cta-row"><button class="button button-primary" data-action="continue" type="button">${feedback.finished ? "Lihat hasil akhir" : "Ronde berikutnya"}</button></div>
        </article>
      </section>`;
    return;
  }

  const correct = feedback.isCorrect;
  main.innerHTML = `
    <section class="page results-shell">
      <article class="results-card feedback">
        <div class="feedback-mark ${correct ? "" : "is-wrong"}" aria-hidden="true">${correct ? "✓" : "!"}</div>
        <p class="eyebrow">${feedback.status === "timeout" ? "Waktu habis" : correct ? "Jawaban benar" : "Belum tepat"}</p>
        <h1 class="feedback-title">${correct ? `+${feedback.pointsEarned} poin!` : feedback.pointsEarned > 0 ? `Bonus hiburan +${feedback.pointsEarned} poin!` : "Tetap semangat!"}</h1>
        <p class="feedback-answer">Jawaban yang benar: <strong>${escapeHtml(feedback.correctAnswer)}</strong></p>
        <p>${escapeHtml(feedback.explanation)}</p>
        ${feedback.scorePenalty ? `<p class="help-text">Bocor alus! Skor berkurang ${feedback.scorePenalty} poin.</p>` : ""}
        <div class="cta-row"><button class="button button-primary" data-action="continue" type="button">${feedback.finished ? "Lihat hasil" : "Soal berikutnya"}</button></div>
      </article>
    </section>`;
  announce(feedback.status === "timeout" ? "Waktu habis. Jawaban benar ditampilkan." : correct ? "Jawaban benar." : "Jawaban belum tepat.");
}

function renderResults() {
  const res = game.getResult();
  if (!res) { location.hash = "#home"; return; }

  const content = res.mode === "solo" ? `
    <p class="eyebrow">Permainan selesai</p>
    <h1>Kerja bagus, ${escapeHtml(res.playerName)}!</h1>
    <p class="result-number">${res.score}<span> poin</span></p>
    <div class="result-summary"><div><strong>${res.correctCount}</strong><span>Benar</span></div><div><strong>${res.wrongCount}</strong><span>Salah</span></div><div><strong>${Math.round((res.correctCount / res.totalQuestions) * 100)}%</strong><span>Akurasi</span></div></div>` : `
    <p class="eyebrow">Duel selesai</p>
    <h1>${res.winner === "Seri" ? "Duel berakhir seri!" : `${escapeHtml(res.winner)} menang!`}</h1>
    <div class="result-summary">
      <div><strong>${escapeHtml(res.player1.name)}</strong><span>${res.player1.score} poin · ${res.player1.correctCount} benar</span></div>
      <div><strong>VS</strong><span>10 ronde</span></div>
      <div><strong>${escapeHtml(res.player2.name)}</strong><span>${res.player2.score} poin · ${res.player2.correctCount} benar</span></div>
    </div>`;

  main.innerHTML = `<section class="page results-shell"><article class="results-card">${content}<div class="cta-row"><a class="button button-primary" href="#setup">Main lagi</a><a class="button button-secondary" href="#leaderboard">Lihat peringkat</a></div></article></section>`;
  announce("Permainan selesai. Hasil ditampilkan.");
}

function renderLeaderboard() {
  const board = game.getLeaderboard()[leaderboardTab];
  const rows = board.length ? board.map((e, i) => `
    <li class="rank-row">
      <span class="rank-number">${i + 1}</span>
      <div><span class="rank-name">${escapeHtml(leaderboardTab === "solo" ? e.playerName : (e.winner || "Seri"))}</span><span class="rank-meta">${leaderboardTab === "solo" ? `${e.correctCount}/${e.totalQuestions} benar` : `${escapeHtml(e.player1Name)} vs ${escapeHtml(e.player2Name)}`}</span></div>
      <strong class="rank-score">${leaderboardTab === "solo" ? `${e.score} poin` : `${e.player1Score}–${e.player2Score}`}</strong>
    </li>`).join("") : `<div class="empty-state">Belum ada ${leaderboardTab === "solo" ? "skor solo" : "hasil duel"}.</div>`;

  main.innerHTML = `
    <section class="page">
      <p class="eyebrow">Papan skor lokal</p><h1>Siapa yang paling chaos?</h1><p class="lead">Peringkat tersimpan di perangkat ini.</p>
      <div class="tabs" role="tablist"><button class="tab" data-action="leaderboard-tab" data-tab="solo" role="tab" aria-selected="${leaderboardTab === "solo"}">Solo</button><button class="tab" data-action="leaderboard-tab" data-tab="duel" role="tab" aria-selected="${leaderboardTab === "duel"}">Duel</button></div>
      <ol class="ranking-list">${rows}</ol>
    </section>`;
}

function renderCatalog() {
  const catalog = game.getLearningCatalog();
  const list = catalog.length ? catalog.map((item) => `
    <details class="card catalog-item">
      <summary><span class="tag">${escapeHtml(item.category)}</span><strong>${escapeHtml(item.question)}</strong></summary>
      <p><strong>Jawaban:</strong> ${escapeHtml(item.correctAnswer)}</p><p>${escapeHtml(item.explanation)}</p>
    </details>`).join("") : `<div class="empty-state">Katalog masih kosong.</div>`;

  main.innerHTML = `<section class="page"><p class="eyebrow">Belajar dari permainan</p><h1>Katalog soal terbuka</h1><p class="lead">Soal yang sudah kamu temui tersimpan di sini.</p><div class="catalog-list">${list}</div></section>`;
}

// ===============================
// TIMER & ACTIONS
// ===============================
function startTimer(secs) {
  stopTimer();
  const el = document.querySelector("#timer");
  timer = startTurnTimer(
    (rem) => {
      remainingSeconds = rem;
      if (!el) return;
      el.textContent = `${rem} dtk`;
      el.classList.toggle("is-urgent", rem <= 5);
      if (rem <= 5 && !timeSoundPlayed) { timeSoundPlayed = true; sound.play("time"); }
    },
    () => activeTurn?.mode === "duel" ? submitDuelTimeout() : submitAnswer(null, true),
    secs
  );
}

function submitDuelTimeout() {
  if (!activeTurn || feedback || activeTurn.mode !== "duel") return;
  stopTimer();
  const res = game.timeoutDuel();
  if (!res.roundResults) return;
  feedback = res;
  location.hash = "#feedback";
}

function submitDuelAnswer(pIdx, oIdx) {
  if (!activeTurn || feedback || activeTurn.mode !== "duel" || activeTurn.duelPlayers[pIdx]?.answered) return;
  const res = game.answerDuel(pIdx, oIdx);
  if (res.ignored) return;
  if (res.waitingForOpponent) { activeTurn = res.nextTurn; render(); return; }
  stopTimer();
  feedback = res;
  location.hash = "#feedback";
}

function submitAnswer(idx, timedOut = false) {
  if (!activeTurn || feedback) return;
  stopTimer();
  feedback = activeTurn.mode === "solo" ? (timedOut ? game.timeoutSolo() : game.answerSolo(idx)) : (timedOut ? game.timeoutDuel() : game.answerDuel(idx));
  feedback.status = timedOut ? "timeout" : "answered";
  location.hash = "#feedback";
}

// ===============================
// ROUTER & EVENTS
// ===============================
function render() {
  stopTimer();
  menuOpen = false;
  const cur = route();
  document.body.dataset.route = cur;
  renderHeader();

  if (["home", "setup", "leaderboard", "catalog"].includes(cur)) sound.startBgm("mainBgm");
  if (cur === "play") { sound.startGameBgm(); timeSoundPlayed = false; }
  if (cur === "results") { sound.stopBgm(); sound.play("done"); }

  const views = { setup: renderSetup, play: renderPlay, feedback: renderFeedback, results: renderResults, leaderboard: renderLeaderboard, catalog: renderCatalog };
  (views[cur] || renderHome)();
  main.focus({ preventScroll: true });
}

document.addEventListener("click", (e) => {
  if (e.target.closest("button, a")) sound.play("click");
  const userMenu = document.getElementById("user-menu");
  const dropdown = document.getElementById("user-dropdown");
  if (dropdown?.classList.contains("is-open") && userMenu && !userMenu.contains(e.target)) {
    dropdown.classList.remove("is-open");
    dropdown.setAttribute("aria-hidden", "true");
    document.getElementById("user-avatar-btn")?.setAttribute("aria-expanded", "false");
  }

  const control = e.target.closest("[data-action]");
  if (!control) return;
  const action = control.dataset.action;

  if (action === "toggle-menu") { menuOpen = !menuOpen; renderHeader(); return; }
  if (action === "toggle-user-menu") {
    const isOpen = dropdown.classList.toggle("is-open");
    document.getElementById("user-avatar-btn")?.setAttribute("aria-expanded", isOpen);
    dropdown.setAttribute("aria-hidden", !isOpen);
    return;
  }
  if (action === "open-level-modal") { dropdown?.classList.remove("is-open"); renderLevelModal(); return; }
  if (action === "close-level-modal") { closeLevelModal(); return; }
  if (action === "set-level") {
    levelStorage.set(control.dataset.level);
    document.querySelectorAll(".level-modal-btn").forEach((b) => {
      const active = b.dataset.level === control.dataset.level;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", active);
    });
    closeLevelModal();
    return;
  }
  if (action === "logout") { sound.stopAll(); logout(); return; }
  if (action === "answer") submitAnswer(Number(control.dataset.index));
  if (action === "duel-answer") submitDuelAnswer(Number(control.dataset.playerIndex), Number(control.dataset.index));
  if (action === "hint") {
    const hint = game.useHint();
    if (hint.available) { activeTurn = game.getTurn(); announce(`Hint dibuka. Poin maksimum kini ${hint.pointsAvailable}.`); render(); }
  }
  if (action === "continue") {
    if (feedback.finished) { feedback = null; activeTurn = null; location.hash = "#results"; }
    else { activeTurn = feedback.nextTurn; remainingSeconds = activeTurn.timeLimit; duelSelections = [0, 0]; feedback = null; location.hash = "#play"; }
  }
  if (action === "leaderboard-tab") { leaderboardTab = control.dataset.tab; renderLeaderboard(); }
});

document.addEventListener("submit", (e) => {
  if (e.target.id !== "game-setup") return;
  e.preventDefault();
  const mode = setupMode();
  const form = new FormData(e.target);
  const one = String(form.get("player-one") || "").trim();
  const two = String(form.get("player-two") || "").trim();
  const cat = String(form.get("category") || "Semua");
  const err = document.querySelector("#setup-error");

  if (!one || (mode === "duel" && !two)) {
    err.textContent = "Isi nama pemain terlebih dahulu.";
    document.querySelector(!one ? "#player-one" : "#player-two").focus();
    return;
  }

  try {
    activeTurn = mode === "solo" ? game.startSolo(one, cat) : game.startDuel(one, two, cat);
    remainingSeconds = activeTurn.timeLimit;
    duelSelections = [0, 0];
    feedback = null;
    location.hash = "#play";
  } catch (caught) {
    err.textContent = caught.message || "Permainan belum dapat dimulai.";
  }
});

window.addEventListener("keydown", (e) => {
  if (activeTurn?.mode === "duel" && route() === "play" && !feedback) {
    const key = e.key.toLowerCase();
    if (key === "w" || key === "s") {
      e.preventDefault();
      if (!activeTurn.duelPlayers[0].answered) {
        duelSelections[0] = (duelSelections[0] + (key === "w" ? -1 : 1) + 4) % 4;
        render();
      }
      return;
    }
    if (key === "arrowup" || key === "arrowdown") {
      e.preventDefault();
      if (!activeTurn.duelPlayers[1].answered) {
        duelSelections[1] = (duelSelections[1] + (key === "arrowup" ? -1 : 1) + 4) % 4;
        render();
      }
      return;
    }
    if (key === " " && !activeTurn.duelPlayers[0].answered) { e.preventDefault(); sound.play("click"); submitDuelAnswer(0, duelSelections[0]); return; }
    if (key === "enter" && !activeTurn.duelPlayers[1].answered) { e.preventDefault(); sound.play("click"); submitDuelAnswer(1, duelSelections[1]); return; }
  }
  if (e.key === "Escape") {
    if (menuOpen) { menuOpen = false; renderHeader(); }
    if (document.getElementById("level-modal")) closeLevelModal();
  }
});

window.addEventListener("hashchange", render);
render();
