// assets/js/auth.js
(() => {
  const KEY_B64 = "X2F1dGg=";
  const KEY = atob(KEY_B64);

  const LOGIN_URL = (() => {
    try {
      const p = location.pathname;
      return p.includes("/content/") ? "../index.html" : "index.html";
    } catch {
      return "../index.html";
    }
  })();

  const SESSION_TTL_MS = 1000 * 60 * 60; 
  const IDLE_TIMEOUT_MS = 1000 * 60 * 30; 

  // Helpers
  const now = () => Date.now();
  const parseToken = (t) => {
    try {
      const raw = atob(t);
      // formato: ts|nonce|chk
      const [tsStr, nonce, chk] = raw.split("|");
      const ts = Number(tsStr);
      if (!ts || !nonce || !chk) return null;

      if (chk !== String((String(ts).length + nonce.length) % 13)) return null;

      return { ts, nonce };
    } catch {
      return null;
    }
  };

  const getToken = () => {
    try { return sessionStorage.getItem(KEY); } catch { return null; }
  };
  const setToken = (token) => { try { sessionStorage.setItem(KEY, token); } catch { } };
  const clearToken = () => { try { sessionStorage.removeItem(KEY); } catch { } };

  const isExpired = (ts) => now() - ts > SESSION_TTL_MS;

 
  const Auth = {
    establish() {
      const ts = now();
      const nonce = Math.random().toString(36).slice(2, 10);
      const chk = String((String(ts).length + nonce.length) % 13);
      const raw = `${ts}|${nonce}|${chk}`;
      const token = btoa(raw);
      setToken(token);
      try { localStorage.setItem(KEY + "_sync", String(ts)); } catch { }
    },

    requireAuth() {
      const token = getToken();
      const parsed = token ? parseToken(token) : null;

      if (!parsed || isExpired(parsed.ts)) {
        clearToken();
        window.location.replace(LOGIN_URL);
        return false;
      }
      return true;
    },

    logout() {
      clearToken();
      try { localStorage.setItem(KEY + "_logout", String(now())); } catch { }
      window.location.replace(LOGIN_URL);
    },

    touch() {
      const token = getToken();
      const parsed = token ? parseToken(token) : null;
      if (!parsed) return;

      const timeLeft = SESSION_TTL_MS - (now() - parsed.ts);
      if (timeLeft < 5 * 60 * 1000) {
        this.establish(); // renueva
      }
    },

    hardResetOnLogin() {
    
      clearToken();
      try { localStorage.setItem(KEY + "_logout", String(now())); } catch { }

      try {
        history.replaceState(null, "", location.href);
        window.addEventListener("popstate", () => {
          history.pushState(null, "", location.href);
        });
      } catch { }
    }
  };

  window.addEventListener("storage", (e) => {
    if (e.key === KEY + "_logout") {
      clearToken();
      window.location.replace(LOGIN_URL);
    }
    if (e.key === KEY + "_sync") {
      // otra pestaña inició sesión -> aquí podrías decidir recargar si lo necesitas
    }
  });

  let idleTimer;
  const resetIdle = () => {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => Auth.logout(), IDLE_TIMEOUT_MS);
  };
  ["click", "keydown", "mousemove", "scroll", "touchstart", "visibilitychange"]
    .forEach(evt => document.addEventListener(evt, resetIdle, { passive: true }));
  resetIdle();

  window.Auth = Auth;
})();
