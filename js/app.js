import { QuizChaosGame, startTurnTimer } from "./game.js";
import { questions } from "./data/questions.js";
import { storage, levelStorage } from "./storage.js";
import { getUser, logout } from "./auth.js";
import { sound } from "./sound.js";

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

// Pilihan jawaban masing-masing pemain
let duelSelections = [0, 0];

// Flag agar sound timer tidak berulang dalam satu ronde
let timeSoundPlayed = false;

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

// Tampilan debuff teks hanya mengubah visual. Data soal asli tetap dipakai
// oleh game.js untuk memeriksa jawaban berdasarkan index pilihan.
function applyTextDebuff(value, mode) {
  const text = String(value ?? "");
  if (!mode) return { text, className: "", dir: "auto" };

  const maps = {
    german: {
      Siapa: "Wer",
      siapa: "wer",
      Apa: "Was",
      apa: "was",
      Kapan: "Wann",
      kapan: "wann",
      Dimana: "Wo",
      dimana: "wo",
      ibukota: "Hauptstadt",
      Ibukota: "Hauptstadt",
      planet: "Planet",
      adalah: "ist",
      yang: "welche",
      dari: "aus",
      dan: "und",
    },
    alay: {
      a: "4",
      i: "1",
      e: "3",
      o: "0",
      s: "5",
      A: "4",
      I: "1",
      E: "3",
      O: "0",
      S: "5",
    },
    alien: {
      a: "∆",
      b: "ß",
      c: "¢",
      d: "Ð",
      e: "Ξ",
      f: "Ғ",
      g: "Ǥ",
      h: "Ħ",
      i: "¡",
      j: "Ј",
      k: "Ҡ",
      l: "Ł",
      m: "Μ",
      n: "И",
      o: "Ø",
      p: "Þ",
      q: "Ҩ",
      r: "Я",
      s: "§",
      t: "Ŧ",
      u: "Ц",
      v: "Ѵ",
      w: "Ш",
      x: "Ж",
      y: "Ұ",
      z: "Ƶ",
    },
    japanese: {
      a: "ア",
      i: "イ",
      u: "ウ",
      e: "エ",
      o: "オ",
      ka: "カ",
      ki: "キ",
      ku: "ク",
      ke: "ケ",
      ko: "コ",
      sa: "サ",
      shi: "シ",
      su: "ス",
      se: "セ",
      so: "ソ",
      ta: "タ",
      chi: "チ",
      tsu: "ツ",
      te: "テ",
      to: "ト",
      na: "ナ",
      ni: "ニ",
      nu: "ヌ",
      ne: "ネ",
      no: "ノ",
      ha: "ハ",
      hi: "ヒ",
      fu: "フ",
      he: "ヘ",
      ho: "ホ",
      ma: "マ",
      mi: "ミ",
      mu: "ム",
      me: "メ",
      mo: "モ",
      ya: "ヤ",
      yu: "ユ",
      yo: "ヨ",
      ra: "ラ",
      ri: "リ",
      ru: "ル",
      re: "レ",
      ro: "ロ",
      wa: "ワ",
      wo: "ヲ",
      n: "ン",
    },
  };

  if (mode === "censor") {
    let wordIndex = 0;
    return {
      text: text.replace(/[A-Za-zÀ-ÿ]+/g, (word) =>
        ++wordIndex % 2 === 0 && word.length > 2 ? "██████" : word,
      ),
      className: "",
      dir: "auto",
    };
  }
  if (mode === "typo") {
    return {
      text: text.replace(
        /[A-Za-zÀ-ÿ]{5,}/g,
        (word) =>
          word[0] +
          word.slice(1, -1).split("").reverse().join("") +
          word.at(-1),
      ),
      className: "",
      dir: "auto",
    };
  }
  if (mode === "emoji") {
    const icons = ["🤔", "📜", "💡", "👀", "🧠", "❓", "🛸", "✨"];
    return {
      text: icons
        .slice(0, Math.max(3, Math.min(7, Math.ceil(text.length / 12))))
        .join(" "),
      className: "text-debuff-emoji",
      dir: "auto",
    };
  }
  if (mode === "alay")
    return {
      text: [...text].map((char) => maps.alay[char] || char).join(""),
      className: "",
      dir: "auto",
    };
  if (mode === "alien")
    return {
      text: [...text.toLowerCase()]
        .map((char) => maps.alien[char] || char)
        .join(""),
      className: "",
      dir: "auto",
    };
  if (mode === "german") {
    const translated = text.replace(
      /\b[\p{L}]+\b/gu,
      (word) => maps.german[word] || word,
    );
    return { text: translated, className: "", dir: "auto" };
  }
  if (mode === "japanese") {
    const words = text.toLowerCase().split(/(\s+)/);
    const converted = words
      .map((word) => {
        if (/^\s+$/.test(word)) return word;
        let out = word;
        for (const [latin, kana] of Object.entries(maps.japanese).sort(
          (a, b) => b[0].length - a[0].length,
        ))
          out = out.replaceAll(latin, kana);
        return out;
      })
      .join("");
    return { text: converted, className: "", dir: "auto" };
  }
  if (mode === "arabic") {
    const latin = {
      a: "ا",
      b: "ب",
      c: "ك",
      d: "د",
      e: "ي",
      f: "ف",
      g: "ج",
      h: "ه",
      i: "ي",
      j: "ج",
      k: "ك",
      l: "ل",
      m: "م",
      n: "ن",
      o: "و",
      p: "ب",
      q: "ق",
      r: "ر",
      s: "س",
      t: "ت",
      u: "و",
      v: "ف",
      w: "و",
      x: "كس",
      y: "ي",
      z: "ز",
    };
    return {
      text: [...text.toLowerCase()].map((char) => latin[char] || char).join(""),
      className: "",
      dir: "rtl",
    };
  }
  if (mode === "typewriter")
    return { text, className: "text-debuff-typewriter", dir: "auto" };
  if (mode === "jump")
    return { text, className: "text-debuff-jump", dir: "auto" };
  return { text, className: "", dir: "auto" };
}

function renderDebuffedText(value, mode, extraClass = "") {
  const result = applyTextDebuff(value, mode);
  return `<span class="${extraClass} ${result.className}" dir="${result.dir}">${escapeHtml(result.text)}</span>`;
}

function visualDebuffClass(effect) {
  return effect?.visualMode ? `debuff-${effect.visualMode}` : "";
}

// ===============================
// HEADER
// ===============================

function renderHeader() {
  const current = route();
  const username = getUser() ?? "Pengguna";
  const level = levelStorage.get();
  const levelLabel = levelStorage.label(level);
  const levelColor = levelStorage.color(level);

  const currentFor = (target) =>
    current === target ? ' aria-current="page"' : "";

  header.innerHTML = `
    <nav class="nav-wrap" aria-label="Navigasi utama">
      <a class="brand" href="#home" aria-label="Chaos Quiz, beranda">
        <span class="brand-mark" aria-hidden="true">?</span>
        Chaos Quiz
      </a>

      <div class="nav-links ${menuOpen ? "is-open" : ""}" id="primary-navigation">
        <a href="#setup"${currentFor("setup")}>Main</a>
        <a href="#leaderboard"${currentFor("leaderboard")}>Peringkat</a>
        <a href="#catalog"${currentFor("catalog")}>Katalog</a>
      </div>

      <div class="nav-right">
        <button
          class="menu-button"
          type="button"
          data-action="toggle-menu"
          aria-label="${menuOpen ? "Tutup menu" : "Buka menu"}"
          aria-controls="primary-navigation"
          aria-expanded="${menuOpen}"
        >☰</button>

        <div class="user-menu" id="user-menu">
          <button
            class="user-avatar-btn"
            type="button"
            data-action="toggle-user-menu"
            aria-label="Menu pengguna: ${escapeHtml(username)}"
            aria-haspopup="true"
            aria-expanded="false"
            id="user-avatar-btn"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="12" cy="8" r="4"/>
              <path d="M4 21a8 8 0 0 1 16 0"/>
            </svg>
          </button>

          <div class="user-dropdown" id="user-dropdown" role="menu" aria-hidden="true">
            <div class="user-dropdown-info">
              <span class="user-dropdown-label">Masuk sebagai</span>
              <strong class="user-dropdown-name">${escapeHtml(username)}</strong>
            </div>
            <div class="user-dropdown-divider"></div>
            <div class="user-dropdown-level">
              <span class="user-dropdown-label">Level saat ini</span>
              <div class="user-level-row">
                <span class="level-badge level-badge--${levelColor}">${levelLabel}</span>
                <button
                  class="user-level-change-btn"
                  type="button"
                  data-action="open-level-modal"
                  role="menuitem"
                  aria-label="Ubah level kesulitan"
                >Ubah</button>
              </div>
            </div>
            <div class="user-dropdown-divider"></div>
            <button
              class="user-dropdown-logout"
              type="button"
              data-action="logout"
              role="menuitem"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                <polyline points="16 17 21 12 16 7"/>
                <line x1="21" y1="12" x2="9" y2="12"/>
              </svg>
              Keluar
            </button>
          </div>
        </div>
      </div>
    </nav>`;
}

// ===============================
// LEVEL MODAL
// ===============================

function renderLevelModal() {
  // Hapus modal lama jika ada
  document.getElementById("level-modal")?.remove();

  const level = levelStorage.get();

  const levels = [
    { key: "easy", label: "Mudah", color: "mint", desc: "Soal dasar, santai." },
    {
      key: "medium",
      label: "Sedang",
      color: "yellow",
      desc: "Butuh pikiran ekstra.",
    },
    {
      key: "hard",
      label: "Sulit",
      color: "coral",
      desc: "Tantangan maksimal.",
    },
    {
      key: "random",
      label: "Acak",
      color: "purple",
      desc: "Level berubah tiap soal.",
    },
  ];

  const options = levels
    .map(
      (l) => `
        <button
          type="button"
          class="level-modal-btn ${level === l.key ? "is-active" : ""}"
          data-action="set-level"
          data-level="${l.key}"
          aria-pressed="${level === l.key}"
        >
          <span class="level-modal-dot level-modal-dot--${l.color}"></span>
          <span class="level-modal-info">
            <strong>${l.label}</strong>
            <small>${l.desc}</small>
          </span>
          <span class="level-modal-check" aria-hidden="true">✓</span>
        </button>`,
    )
    .join("");

  const overlay = document.createElement("div");
  overlay.id = "level-modal";
  overlay.className = "level-modal-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", "Ubah level kesulitan");
  overlay.innerHTML = `
    <div class="level-modal-box">
      <div class="level-modal-head">
        <h2>Pilih Level</h2>
        <button type="button" class="level-modal-close" data-action="close-level-modal" aria-label="Tutup">✕</button>
      </div>
      <p class="level-modal-sub">Level berlaku untuk permainan berikutnya.</p>
      <div class="level-modal-options">
        ${options}
      </div>
    </div>`;

  document.body.appendChild(overlay);

  // Tutup jika klik di luar box
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) closeLevelModal();
  });

  // Fokus ke tombol aktif
  const activeBtn = overlay.querySelector(".level-modal-btn.is-active");
  activeBtn?.focus();
}

function closeLevelModal() {
  document.getElementById("level-modal")?.remove();
  // Re-render header agar badge level langsung terupdate
  renderHeader();
  // Pulihkan fokus ke tombol user avatar
  document.getElementById("user-avatar-btn")?.focus();
}

// ===============================
// HOME
// ===============================

function renderHome() {
  const data = storage.getAll();

  main.innerHTML = `
    <section class="page">

      <div class="hero">
        <div>

          <h1>Main cepat, mikir cerdas</h1>

          <p class="lead">
            Jawab soal, kalahkan timer, dan kumpulkan poin.
            Main sendiri atau adu cepat dengan temanmu.
          </p>

          <div class="cta-row">
            <a class="button button-primary" href="#setup">
              Mulai bermain
            </a>

            <a class="button button-secondary" href="#leaderboard">
              Lihat peringkat
            </a>
          </div>
        </div>

        <div class="hero-art" aria-hidden="true">
          <span class="shape shape-one"></span>
          <span class="shape shape-two"></span>
          <span class="shape shape-three"></span>

          <div class="hero-card">
            <small>SOAL #07 · SAINS</small>
            <strong>Planet merah itu apa?</strong>
            <div class="hero-bar"><span></span></div>
          </div>
        </div>
      </div>

      <section class="section" aria-labelledby="mode-title">
        <div class="section-title">
          <div>
            <p class="eyebrow">Pilih gaya mainmu</p>
            <h2 id="mode-title">Masuk ke arena</h2>
          </div>
        </div>

        <div class="grid feature-grid">

          <article class="card feature-card">
            <span class="feature-icon" aria-hidden="true">01</span>
            <h3>Solo sprint</h3>
            <p>
              Hadapi 10 soal bertingkat dan kejar skor tertinggi
              dalam 20 detik tiap soal.
            </p>
          </article>

          <article class="card feature-card">
            <span class="feature-icon" aria-hidden="true">VS</span>
            <h3>Duel teman</h3>
            <p>
              Jawab soal secara bersamaan dalam 10 ronde
              untuk menentukan siapa yang paling cepat berpikir.
            </p>
          </article>

          <article class="card feature-card">
            <span class="feature-icon" aria-hidden="true">50%</span>
            <h3>Hint cerdas</h3>
            <p>
              Butuh bantuan? Buka hint sekali, tapi poin
              maksimal soal akan berkurang setengah.
            </p>
          </article>

        </div>
      </section>

      <section class="section" aria-labelledby="stats-title">
        <div class="section-title">
          <div>
            <p class="eyebrow">Perjalananmu</p>
            <h2 id="stats-title">Statistik lokal</h2>
          </div>
        </div>

        <div class="grid stat-grid">

          <article class="card">
            <strong class="stat-value">${data.soloLeaderboard.length}</strong>
            <span class="stat-label">Permainan solo tersimpan</span>
          </article>

          <article class="card">
            <strong class="stat-value">${data.duelLeaderboard.length}</strong>
            <span class="stat-label">Duel tersimpan</span>
          </article>

          <article class="card">
            <strong class="stat-value">
              ${data.unlockedQuestionIds.length}/${questions.length}
            </strong>
            <span class="stat-label">Soal di katalog terbuka</span>
          </article>

        </div>
      </section>

    </section>`;
}

// ===============================
// SETUP GAME
// ===============================

function renderSetup() {
  const mode = setupMode();

  const duelFields =
    mode === "duel"
      ? `
        <div class="field">
          <label for="player-two">
            Nama pemain 2 <span aria-hidden="true">*</span>
          </label>

          <input
            id="player-two"
            name="player-two"
            autocomplete="nickname"
            required
            maxlength="30"
            placeholder="Contoh: Raka"
          />
        </div>`
      : "";

  main.innerHTML = `
    <section class="page setup-shell setup-page" data-mode="${mode}">

      <p class="eyebrow">Atur pertandingan</p>

      <h1>${mode === "solo" ? "Mulai solo sprint" : "Siapkan duel"}</h1>

      <p class="lead">
        ${
          mode === "solo"
            ? "Pilih kategori dan kalahkan waktu."
            : "Masukkan dua nama, lalu jawab bersamaan di layar terbagi."
        }
      </p>

      <div class="setup-card">

        <div class="mode-switch" aria-label="Pilih mode permainan">
          <a
            href="#setup?mode=solo"
            ${mode === "solo" ? 'aria-current="page"' : ""}
          >Solo</a>

          <a
            href="#setup?mode=duel"
            ${mode === "duel" ? 'aria-current="page"' : ""}
          >Duel</a>
        </div>

        <form id="game-setup" novalidate>

          <div class="form-grid">

            <div class="field">
              <label for="player-one">
                ${mode === "solo" ? "Nama pemain" : "Nama pemain 1"}
                <span aria-hidden="true">*</span>
              </label>

              <input
                id="player-one"
                name="player-one"
                autocomplete="nickname"
                required
                maxlength="30"
                placeholder="Contoh: Dityas"
              />
            </div>

            ${duelFields}

            <div class="field">
              <label for="category">Kategori soal</label>

              <select id="category" name="category">
                ${categoryOptions()}
              </select>

              <p class="help-text">
                Setiap permainan terdiri dari 10 soal
                dengan kesulitan bertingkat.
              </p>
            </div>

            <p class="form-error" id="setup-error" role="alert"></p>

            <button class="button button-primary" type="submit">
              ${mode === "solo" ? "Mulai Solo" : "Mulai Duel"}
            </button>

          </div>
        </form>
      </div>
    </section>`;
}

// ===============================
// SCOREBOARD
// ===============================

function scoreBoard(turn) {
  if (turn.mode === "solo") {
    return `
      <div class="scoreboard">

        <div class="score-chip is-active">
          <span>Pemain</span>

          <strong class="score-name" title="${escapeHtml(turn.playerName)}">
            ${escapeHtml(turn.playerName)}
          </strong>
        </div>

        <div class="score-chip">
          <span>Skor</span>
          <strong class="score-name">${turn.score} poin</strong>
        </div>

      </div>`;
  }

  return `
    <div class="scoreboard">
      ${turn.scores
        .map(
          (player, index) => `
            <div class="score-chip ${
              index === turn.playerIndex ? "is-active" : ""
            }">

              <span>
                ${index === turn.playerIndex ? "Giliran aktif" : "Menunggu"}
              </span>

              <strong class="score-name" title="${escapeHtml(player.name)}">
                ${escapeHtml(player.name)} · ${player.score}
              </strong>

            </div>
          `,
        )
        .join("")}
    </div>`;
}

// ===============================
// PLAY GAME
// ===============================

function renderPlay() {
  if (!activeTurn) {
    location.hash = "#setup";
    return;
  }

  const turn = activeTurn;

  // DUEL SPLIT SCREEN
  if (turn.mode === "duel") {
    const cards = turn.duelPlayers
      .map((player, playerIndex) => {
        const effectClass =
          player.effect.type === "buff" ? "is-buff" : "is-debuff";

        const effectLabel =
          player.effect.type === "buff" ? "⚡ BUFF" : "☠️ DEBUFF";

        const controls =
          playerIndex === 0
            ? "W / S untuk memilih · SPACE untuk menjawab"
            : "↑ / ↓ untuk memilih · ENTER untuk menjawab";

        return `
          <article class="
            duel-player-panel
            ${playerIndex === 0 ? "player-one" : "player-two"}
            ${player.answered ? "has-answered" : ""}
            ${visualDebuffClass(player.effect)}
          ">

            <header class="duel-player-head">

              <div>
                <span class="duel-player-label">
                  PLAYER ${playerIndex + 1}
                </span>

                <h2>${escapeHtml(player.name)}</h2>
              </div>

              <strong>${turn.scores[playerIndex].score} poin</strong>

            </header>

            <div class="duel-effect ${effectClass}">
              <strong>
                ${effectLabel} · ${escapeHtml(player.effect.name)}
              </strong>

              <span>${escapeHtml(player.effect.description)}</span>
            </div>

            <p class="duel-question">
              ${renderDebuffedText(player.question.question, player.effect.textMode, "question-debuff-text")}
            </p>

            <div
              class="duel-options"
              aria-label="Pilihan jawaban Player ${playerIndex + 1}"
            >

              ${player.question.options
                .map(
                  (option, index) => `
                    <button
                      type="button"
                      class="
                        option
                        duel-option
                        ${
                          duelSelections[playerIndex] === index
                            ? "is-selected"
                            : ""
                        }
                      "
                      data-action="duel-answer"
                      data-player-index="${playerIndex}"
                      data-index="${index}"
                      aria-pressed="${duelSelections[playerIndex] === index}"
                      ${player.answered ? "disabled" : ""}
                    >

                      <span class="option-letter">
                        ${String.fromCharCode(65 + index)}
                      </span>

                      ${renderDebuffedText(option, player.effect.textMode, "option-debuff-text")}

                    </button>
                  `,
                )
                .join("")}

            </div>

            <p class="duel-controls">
              ${
                player.answered ? "Jawaban terkunci · menunggu lawan" : controls
              }
            </p>

          </article>`;
      })
      .join("");

    main.innerHTML = `
      <section class="game-page play-page duel-play-page">

        <div class="game-top">
          <span class="progress-copy">
            Ronde ${turn.round} dari ${turn.totalRounds}
          </span>

          <span class="timer" id="timer">
            ${remainingSeconds} dtk
          </span>
        </div>

        <div class="progress-track">
          <span style="width: ${(turn.round / turn.totalRounds) * 100}%"></span>
        </div>

        <div class="duel-split-screen">
          ${cards}
        </div>

      </section>`;

    startTimer(remainingSeconds || turn.timeLimit);
    return;
  }

  // SOLO MODE
  const current = turn.questionNumber;
  const total = turn.mode === "solo" ? turn.totalQuestions : turn.totalRounds;
  const progress = (current / total) * 100;

  const difficulty = ["", "Mudah", "Mudah", "Sedang", "Sulit", "Sulit"][
    turn.question.difficulty
  ];

  const hintText =
    turn.hintUsed || turn.autoHint
      ? `
      <p class="hint-copy is-open">
        <strong>Hint ${turn.autoHint && !turn.hintUsed ? "gratis dari buff" : ""}:</strong> ${escapeHtml(turn.question.hint)}
        <span>(maks. ${turn.pointsAvailable} poin)</span>
      </p>`
      : `
      <p class="hint-copy">
        Buka hint untuk bantuan. Poin maksimum menjadi
        ${Math.round(turn.question.points / 2)}.
      </p>`;

  const effectClass = turn.effect.type === "buff" ? "is-buff" : "is-debuff";

  const effectLabel = turn.effect.type === "buff" ? "⚡ BUFF" : "☠️ DEBUFF";

  main.innerHTML = `
    <section class="game-page play-page solo-play-page">

      <div class="game-top">
        <span class="progress-copy">
          Soal ${current} dari ${total}
        </span>
        <span class="timer" id="timer" aria-label="Sisa waktu">
          ${remainingSeconds} dtk
        </span>
      </div>

      <div class="progress-track" aria-label="Progres permainan">
        <span style="width: ${progress}%"></span>
      </div>

      <article class="duel-player-panel solo-player-panel ${visualDebuffClass(turn.effect)}">

        <header class="duel-player-head">
          <div>
            <span class="duel-player-label">SOLO SPRINT</span>
            <h2>${escapeHtml(turn.playerName)}</h2>
          </div>
          <strong>${turn.score} poin</strong>
        </header>

        <div class="duel-effect ${effectClass}">
          <strong>${effectLabel} · ${escapeHtml(turn.effect.name)}</strong>
          <span>${escapeHtml(turn.effect.description)}</span>
        </div>

        <div class="solo-question-meta">
          <span class="tag">${escapeHtml(turn.question.category)}</span>
          <span class="tag">${difficulty}</span>
          <span class="tag tag-points">Maks. ${turn.pointsAvailable} poin</span>
        </div>

        <p class="duel-question">
          ${renderDebuffedText(turn.question.question, turn.effect.textMode, "question-debuff-text")}
        </p>

        <div class="duel-options" aria-label="Pilihan jawaban">
          ${turn.question.options
            .map(
              (option, index) => `
                <button
                  type="button"
                  class="option duel-option"
                  data-action="answer"
                  data-index="${index}"
                >
                  <span class="option-letter" aria-hidden="true">
                    ${String.fromCharCode(65 + index)}
                  </span>
                  ${renderDebuffedText(option, turn.effect.textMode, "option-debuff-text")}
                </button>
              `,
            )
            .join("")}
        </div>

        <div class="solo-hint-area">
          ${hintText}
          <button
            class="button button-ghost"
            type="button"
            data-action="hint"
            ${turn.hintUsed || turn.autoHint ? "disabled" : ""}
          >
            ${turn.autoHint ? "Hint gratis aktif" : turn.hintUsed ? "Hint dipakai" : "Pakai hint"}
          </button>
        </div>

      </article>
    </section>`;

  startTimer(remainingSeconds || turn.timeLimit);
}

// ===============================
// TIMER
// ===============================

function startTimer(seconds) {
  stopTimer();

  const timerElement = document.querySelector("#timer");

  timer = startTurnTimer(
    (remaining) => {
      remainingSeconds = remaining;

      if (!timerElement) return;

      timerElement.textContent = `${remaining} dtk`;
      timerElement.classList.toggle("is-urgent", remaining <= 5);

      if (remaining <= 5 && !timeSoundPlayed) {
        timeSoundPlayed = true;
        sound.play("time");
      }
    },

    () =>
      activeTurn?.mode === "duel"
        ? submitDuelTimeout()
        : submitAnswer(null, true),

    seconds,
  );
}

// ===============================
// DUEL ANSWER
// ===============================

function submitDuelTimeout() {
  if (!activeTurn || feedback || activeTurn.mode !== "duel") return;

  stopTimer();

  const result = game.timeoutDuel();

  // timeoutDuel() bisa return { alreadyAnswered: true } jika kedua pemain
  // sudah menjawab sebelum timer habis — tidak ada yang perlu ditampilkan
  if (!result.roundResults) return;

  feedback = result;

  location.hash = "#feedback";
}

function submitDuelAnswer(playerIndex, optionIndex) {
  if (!activeTurn || feedback || activeTurn.mode !== "duel") return;

  if (activeTurn.duelPlayers[playerIndex]?.answered) return;

  const result = game.answerDuel(playerIndex, optionIndex);

  if (result.ignored) return;

  if (result.waitingForOpponent) {
    activeTurn = result.nextTurn;

    render();
    return;
  }

  stopTimer();

  feedback = result;

  location.hash = "#feedback";
}

// ===============================
// SOLO ANSWER
// ===============================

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

// ===============================
// FEEDBACK
// ===============================

function renderFeedback() {
  if (feedback.roundResults) {
    const cards = feedback.roundResults
      .map((result, index) => {
        const isTimeout =
          result.status === "timeout" || result.selectedAnswer == null;
        const statusClass = result.isCorrect ? "is-correct" : "is-wrong";
        const statusBadge = isTimeout
          ? "⏱ Waktu Habis"
          : result.isCorrect
            ? "✓ Benar"
            : "✕ Salah";
        const penaltyNote = result.scoreReset
          ? "Masuk jurang! Skor kembali 0."
          : result.scorePenalty
            ? `Bocor alus! Skor −${result.scorePenalty} poin.`
            : "";

        return `
          <article class="duel-result-card ${statusClass}">
            <div class="duel-result-header">
              <div class="duel-player-info">
                <span class="player-avatar ${index === 1 ? "is-player-two" : ""}" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="8" r="4"></circle>
                    <path d="M4 21a8 8 0 0 1 16 0"></path>
                  </svg>
                </span>
                <div>
                  <span class="duel-player-tag">PLAYER ${index + 1}</span>
                  <h2 class="duel-player-name">${escapeHtml(result.playerName)}</h2>
                </div>
              </div>

              <span class="duel-status-badge ${statusClass}">
                ${statusBadge}
              </span>
            </div>

            <div class="duel-answer-box">
              <div class="duel-answer-item">
                <span class="answer-label">Jawabanmu</span>
                <p class="answer-value user-answer">
                  ${isTimeout ? "Tidak menjawab" : escapeHtml(result.selectedAnswer ?? "")}
                </p>
              </div>

              ${
                !result.isCorrect
                  ? `
                <div class="duel-answer-item is-solution">
                  <span class="answer-label">Jawaban Benar</span>
                  <p class="answer-value correct-answer">
                    ${escapeHtml(result.correctAnswer)}
                  </p>
                </div>
              `
                  : ""
              }
            </div>

            <div class="duel-result-footer">
              <span class="points-earned ${(result.pointsEarned ?? 0) > 0 ? "has-points" : ""}">
                +${result.pointsEarned ?? 0} poin
              </span>
              <span class="total-score">Total Skor: <strong>${result.score}</strong></span>
            </div>

            ${penaltyNote ? `<p class="duel-result-note">${penaltyNote}</p>` : ""}
          </article>
        `;
      })
      .join("");

    main.innerHTML = `
      <section class="page results-shell">
        <article class="results-card feedback duel-feedback-card">
          <p class="eyebrow">Ronde selesai</p>
          <h1 class="feedback-title">Hasil kedua pemain</h1>

          <div class="duel-results-grid">
            ${cards}
          </div>

          <div class="cta-row">
            <button
              class="button button-primary"
              data-action="continue"
              type="button"
            >
              ${feedback.finished ? "Lihat hasil akhir" : "Ronde berikutnya"}
            </button>
          </div>
        </article>
      </section>`;

    return;
  }

  // ... (bagian solo mode tetap sama)
  const correct = feedback.isCorrect;

  main.innerHTML = `
    <section class="page results-shell">

      <article class="results-card feedback">

        <div
          class="feedback-mark ${correct ? "" : "is-wrong"}"
          aria-hidden="true"
        >
          ${correct ? "✓" : "!"}
        </div>

        <p class="eyebrow">
          ${
            feedback.status === "timeout"
              ? "Waktu habis"
              : correct
                ? "Jawaban benar"
                : "Belum tepat"
          }
        </p>

        <h1 class="feedback-title">
          ${correct ? `+${feedback.pointsEarned} poin!` : feedback.pointsEarned > 0 ? `Bonus hiburan +${feedback.pointsEarned} poin!` : "Tetap semangat!"}
        </h1>

        <p class="feedback-answer">
          Jawaban yang benar:
          <strong>${escapeHtml(feedback.correctAnswer)}</strong>
        </p>

        <p>${escapeHtml(feedback.explanation)}</p>

        ${feedback.scorePenalty ? `<p class="help-text">Bocor alus! Skor berkurang ${feedback.scorePenalty} poin.</p>` : ""}

        ${
          feedback.hintUsed
            ? `
              <p class="help-text">
                Hint dipakai: poin maksimal soal ini menjadi
                ${feedback.pointsPossible}.
              </p>`
            : ""
        }

        <div class="cta-row">
          <button
            class="button button-primary"
            data-action="continue"
            type="button"
          >
            ${feedback.finished ? "Lihat hasil" : "Soal berikutnya"}
          </button>
        </div>

      </article>
    </section>`;

  announce(
    feedback.status === "timeout"
      ? "Waktu habis. Jawaban benar ditampilkan."
      : correct
        ? "Jawaban benar."
        : "Jawaban belum tepat.",
  );
}

// ===============================
// RESULTS
// ===============================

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

    content = `
      <p class="eyebrow">Permainan selesai</p>

      <h1>Kerja bagus, ${escapeHtml(result.playerName)}!</h1>

      <p class="result-number">
        ${result.score}<span> poin</span>
      </p>

      <div class="result-summary">
        <div>
          <strong>${result.correctCount}</strong>
          <span>Benar</span>
        </div>

        <div>
          <strong>${result.wrongCount}</strong>
          <span>Salah</span>
        </div>

        <div>
          <strong>${accuracy}%</strong>
          <span>Akurasi</span>
        </div>
      </div>`;
  } else {
    const tie = result.winner === "Seri";

    content = `
      <p class="eyebrow">Duel selesai</p>

      <h1>
        ${tie ? "Duel berakhir seri!" : `${escapeHtml(result.winner)} menang!`}
      </h1>

      <div class="result-summary">

        <div>
          <strong>${escapeHtml(result.player1.name)}</strong>
          <span>
            ${result.player1.score} poin ·
            ${result.player1.correctCount} benar
          </span>
        </div>

        <div>
          <strong>VS</strong>
          <span>10 ronde</span>
        </div>

        <div>
          <strong>${escapeHtml(result.player2.name)}</strong>
          <span>
            ${result.player2.score} poin ·
            ${result.player2.correctCount} benar
          </span>
        </div>

      </div>`;
  }

  main.innerHTML = `
    <section class="page results-shell">

      <article class="results-card">

        ${content}

        <div class="cta-row">
          <a class="button button-primary" href="#setup">
            Main lagi
          </a>

          <a class="button button-secondary" href="#leaderboard">
            Lihat peringkat
          </a>
        </div>

      </article>
    </section>`;

  announce("Permainan selesai. Hasil ditampilkan.");
}

// ===============================
// LEADERBOARD
// ===============================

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

          return `
            <li class="rank-row">

              <span class="rank-number">${index + 1}</span>

              <div>
                <span class="rank-name">${escapeHtml(name)}</span>
                <span class="rank-meta">${meta}</span>
              </div>

              <strong class="rank-score">${score}</strong>

            </li>`;
        })
        .join("")
    : `
      <div class="empty-state">
        Belum ada ${
          leaderboardTab === "solo" ? "skor solo" : "hasil duel"
        }. Mulai bermain untuk mengisi papan peringkat.
      </div>`;

  main.innerHTML = `
    <section class="page">

      <p class="eyebrow">Papan skor lokal</p>

      <h1>Siapa yang paling chaos?</h1>

      <p class="lead">
        Peringkat tersimpan di perangkat ini.
      </p>

      <div class="tabs" role="tablist" aria-label="Jenis peringkat">

        <button
          class="tab"
          data-action="leaderboard-tab"
          data-tab="solo"
          role="tab"
          aria-selected="${leaderboardTab === "solo"}"
        >Solo</button>

        <button
          class="tab"
          data-action="leaderboard-tab"
          data-tab="duel"
          role="tab"
          aria-selected="${leaderboardTab === "duel"}"
        >Duel</button>

      </div>

      <ol class="ranking-list">
        ${rows}
      </ol>

    </section>`;
}

// ===============================
// CATALOG
// ===============================

function renderCatalog() {
  const catalog = game.getLearningCatalog();

  const list = catalog.length
    ? catalog
        .map(
          (item) => `
            <details class="card catalog-item">

              <summary>
                <span class="tag">${escapeHtml(item.category)}</span>
                <strong>${escapeHtml(item.question)}</strong>
              </summary>

              <p>
                <strong>Jawaban:</strong>
                ${escapeHtml(item.correctAnswer)}
              </p>

              <p>${escapeHtml(item.explanation)}</p>

            </details>
          `,
        )
        .join("")
    : `
      <div class="empty-state">
        Katalog masih kosong. Jawab soal dalam permainan
        untuk membuka rangkuman belajarnya.
      </div>`;

  main.innerHTML = `
    <section class="page">

      <p class="eyebrow">Belajar dari permainan</p>

      <h1>Katalog soal terbuka</h1>

      <p class="lead">
        Soal yang sudah kamu temui tersimpan di sini
        bersama jawaban dan penjelasannya.
      </p>

      <div class="catalog-list">
        ${list}
      </div>

    </section>`;
}

// ===============================
// RENDER ROUTER
// ===============================

function render() {
  stopTimer();

  menuOpen = false;

  const currentRoute = route();

  document.body.dataset.route = currentRoute;

  renderHeader();

  // --- sound per route ---
  if (["home", "setup", "leaderboard", "catalog"].includes(currentRoute)) {
    sound.startBgm("mainBgm");
  }
  if (currentRoute === "play") {
    sound.startGameBgm();
    timeSoundPlayed = false;
  }
  if (currentRoute === "feedback") {
    // feedback sound dihapus
  }
  if (currentRoute === "results") {
    sound.stopBgm();
    sound.play("done");
  }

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

// ===============================
// EVENT CLICK
// ===============================

document.addEventListener("click", (event) => {
  // Bunyi klik untuk semua tombol dan link
  if (event.target.closest("button, a")) {
    sound.play("click");
  }

  // Tutup user dropdown jika klik di luar area user-menu
  const userMenu = document.getElementById("user-menu");
  const dropdown = document.getElementById("user-dropdown");
  const btn = document.getElementById("user-avatar-btn");
  if (dropdown && dropdown.classList.contains("is-open")) {
    if (userMenu && !userMenu.contains(event.target)) {
      dropdown.classList.remove("is-open");
      dropdown.setAttribute("aria-hidden", "true");
      if (btn) btn.setAttribute("aria-expanded", "false");
    }
  }

  const control = event.target.closest("[data-action]");

  if (!control) return;

  const action = control.dataset.action;

  if (action === "toggle-menu") {
    menuOpen = !menuOpen;
    renderHeader();
    return;
  }

  if (action === "toggle-user-menu") {
    const dropdown = document.getElementById("user-dropdown");
    const btn = document.getElementById("user-avatar-btn");
    if (!dropdown || !btn) return;
    const isOpen = dropdown.classList.toggle("is-open");
    btn.setAttribute("aria-expanded", isOpen);
    dropdown.setAttribute("aria-hidden", !isOpen);
    return;
  }

  if (action === "open-level-modal") {
    // Tutup dropdown user
    const dropdown = document.getElementById("user-dropdown");
    const btn = document.getElementById("user-avatar-btn");
    if (dropdown) {
      dropdown.classList.remove("is-open");
      dropdown.setAttribute("aria-hidden", "true");
    }
    if (btn) btn.setAttribute("aria-expanded", "false");
    renderLevelModal();
    return;
  }

  if (action === "close-level-modal") {
    closeLevelModal();
    return;
  }

  if (action === "set-level") {
    levelStorage.set(control.dataset.level);
    // Update tampilan tombol aktif di dalam modal tanpa menutup
    const allBtns = document.querySelectorAll(".level-modal-btn");
    allBtns.forEach((b) => {
      const active = b.dataset.level === control.dataset.level;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", active);
    });
    // Tutup modal & update header badge
    closeLevelModal();
    return;
  }

  if (action === "logout") {
    sound.stopAll();
    logout();
    return;
  }

  if (action === "answer") {
    submitAnswer(Number(control.dataset.index));
  }

  if (action === "duel-answer") {
    submitDuelAnswer(
      Number(control.dataset.playerIndex),
      Number(control.dataset.index),
    );
  }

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

      // Reset pilihan ketika ronde baru dimulai
      duelSelections = [0, 0];

      feedback = null;

      location.hash = "#play";
    }
  }

  if (action === "leaderboard-tab") {
    leaderboardTab = control.dataset.tab;
    renderLeaderboard();
  }
});

// ===============================
// FORM SETUP
// ===============================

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

    // Reset pilihan awal
    duelSelections = [0, 0];

    feedback = null;

    location.hash = "#play";
  } catch (caught) {
    error.textContent =
      caught.message || "Permainan belum dapat dimulai. Coba kategori lain.";
  }
});

// ===============================
// KEYBOARD CONTROL DUEL
// ===============================

window.addEventListener("keydown", (event) => {
  if (activeTurn?.mode === "duel" && route() === "play" && !feedback) {
    const key = event.key.toLowerCase();

    // PLAYER 1: W / S
    if (key === "w" || key === "s") {
      event.preventDefault();

      if (activeTurn.duelPlayers[0].answered) return;

      const direction = key === "w" ? -1 : 1;

      duelSelections[0] = (duelSelections[0] + direction + 4) % 4;

      render();

      return;
    }

    // PLAYER 2: ARROW UP / DOWN
    if (key === "arrowup" || key === "arrowdown") {
      event.preventDefault();

      if (activeTurn.duelPlayers[1].answered) return;

      const direction = key === "arrowup" ? -1 : 1;

      duelSelections[1] = (duelSelections[1] + direction + 4) % 4;

      render();

      return;
    }

    // PLAYER 1: SPACE
    if (key === " " && !activeTurn.duelPlayers[0].answered) {
      event.preventDefault();

      sound.play("click");
      submitDuelAnswer(0, duelSelections[0]);

      return;
    }

    // PLAYER 2: ENTER
    if (key === "enter" && !activeTurn.duelPlayers[1].answered) {
      event.preventDefault();

      sound.play("click");
      submitDuelAnswer(1, duelSelections[1]);

      return;
    }
  }

  if (event.key === "Escape" && menuOpen) {
    menuOpen = false;
    renderHeader();
  }

  if (event.key === "Escape" && document.getElementById("level-modal")) {
    closeLevelModal();
  }
});

// ===============================
// INITIALIZATION
// ===============================

window.addEventListener("hashchange", render);

render();
