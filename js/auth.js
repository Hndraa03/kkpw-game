const SESSION_KEY = "quizChaosUser";
const VALID_USERNAME = "user";
const VALID_PASSWORD = "masuk";
const LOGIN_PAGE = "./login.html";
const GAME_PAGE = "./index.html";

export function login(username, password) {
  if (username === VALID_USERNAME && password === VALID_PASSWORD) {
    sessionStorage.setItem(SESSION_KEY, username);
    return true;
  }
  return false;
}

export function logout() {
  sessionStorage.removeItem(SESSION_KEY);
  window.location.href = LOGIN_PAGE;
}

export function getUser() {
  return sessionStorage.getItem(SESSION_KEY);
}

export function requireAuth() {
  if (!getUser()) {
    window.location.href = LOGIN_PAGE;
  }
}

export function redirectIfLoggedIn() {
  if (getUser()) {
    window.location.href = GAME_PAGE;
  }
}
