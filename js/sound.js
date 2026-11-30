// Path relatif dari js/ ke sound/
const BASE = "../sound/";

const tracks = {
  mainBgm:  { src: BASE + "main-bgm.mp3",       volume: 0.35, loop: true  },
  gameBgm1: { src: BASE + "bg-mulai-quiz1.mp3", volume: 0.35, loop: false },
  gameBgm2: { src: BASE + "bg-mulai-quiz2.mp3", volume: 0.35, loop: false },
  click:    { src: BASE + "click.mp3",           volume: 0.5,  loop: false },
  feedback: { src: BASE + "feedback-show.mp3",   volume: 0.6,  loop: false },
  time:     { src: BASE + "time.mp3",            volume: 0.55, loop: false },
  done:     { src: BASE + "quiz-done.mp3",       volume: 0.65, loop: false },
};

// Cache Audio instances agar tidak re-create tiap play
const instances = {};

function get(key) {
  if (!instances[key]) {
    const t = tracks[key];
    const audio = new Audio(t.src);
    audio.volume = t.volume;
    audio.loop   = t.loop;
    instances[key] = audio;
  }
  return instances[key];
}

// ── Autoplay unlock ──────────────────────────────────────────────────────────
let unlocked   = false;
let pendingBgm = null;

function attemptPlay(audio) {
  const p = audio.play();
  if (p && typeof p.catch === "function") p.catch(() => {});
}

function unlock() {
  if (unlocked) return;
  unlocked = true;
  document.removeEventListener("click",   unlock, true);
  document.removeEventListener("keydown", unlock, true);
  // Flush antrian
  if (pendingBgm === "__game__") {
    pendingBgm = null;
    if (gameBgmActive) playNextGameBgm();
  } else if (pendingBgm) {
    const audio = get(pendingBgm);
    audio.currentTime = 0;
    attemptPlay(audio);
    currentBgm = pendingBgm;
    pendingBgm = null;
  }
}

document.addEventListener("click",   unlock, true);
document.addEventListener("keydown", unlock, true);

// ── Game BGM: bergantian acak antara gameBgm1 dan gameBgm2 ──────────────────
const gameBgmKeys = ["gameBgm1", "gameBgm2"];
let   gameBgmActive = false;
let   lastGameBgm   = null;

function pickNextGameBgm() {
  // Pilih acak, hindari mengulang track yang sama
  const choices = gameBgmKeys.filter(k => k !== lastGameBgm);
  return choices[Math.floor(Math.random() * choices.length)];
}

function playNextGameBgm() {
  if (!gameBgmActive) return;
  const key   = pickNextGameBgm();
  lastGameBgm = key;
  currentBgm  = key;
  const audio = get(key);
  audio.onended = () => playNextGameBgm();
  audio.currentTime = 0;
  attemptPlay(audio);
}

// ────────────────────────────────────────────────────────────────────────────
let currentBgm = null;

export const sound = {
  // Mainkan SFX sekali pakai
  play(key) {
    try {
      const audio = get(key);
      audio.currentTime = 0;
      if (unlocked) attemptPlay(audio);
    } catch (_) {}
  },

  // Mulai BGM tunggal looping (untuk mainBgm)
  startBgm(key) {
    try {
      if (currentBgm === key) return;
      this.stopBgm();
      if (unlocked) {
        currentBgm = key;
        const audio = get(key);
        audio.currentTime = 0;
        attemptPlay(audio);
      } else {
        pendingBgm = key;
      }
    } catch (_) {}
  },

  // Mulai game BGM bergantian acak
  startGameBgm() {
    try {
      // Sudah berjalan, tidak perlu restart
      if (gameBgmActive) return;
      this.stopBgm();
      gameBgmActive = true;
      if (unlocked) {
        playNextGameBgm();
      } else {
        pendingBgm = "__game__";
      }
    } catch (_) {}
  },

  // Hentikan BGM aktif (baik tunggal maupun game BGM)
  stopBgm() {
    try {
      pendingBgm    = null;
      gameBgmActive = false;
      lastGameBgm   = null;
      // Hentikan kedua game BGM track
      gameBgmKeys.forEach(k => {
        const a = instances[k];
        if (a) { a.onended = null; a.pause(); a.currentTime = 0; }
      });
      if (!currentBgm) return;
      const audio = get(currentBgm);
      audio.pause();
      audio.currentTime = 0;
      currentBgm = null;
    } catch (_) {}
  },

  // Hentikan semua audio
  stopAll() {
    try {
      pendingBgm    = null;
      gameBgmActive = false;
      lastGameBgm   = null;
      currentBgm    = null;
      Object.values(instances).forEach(a => {
        a.onended = null;
        a.pause();
        a.currentTime = 0;
      });
    } catch (_) {}
  },
};
