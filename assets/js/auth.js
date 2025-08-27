// assets/js/auth.js
(() => {
  // ===== Claves y constantes =====
  const KEYS = {
    FLAG: "auth_ok",                // "1" => logueado
    TOKEN: "auth_token",            // base64 "ts|nonce" para TTL
    LOCK: "auth_redirect_lock",     // evita bucles de redirección
    SYNC_LOGIN: "auth_sync_login",  // broadcast via storage
    SYNC_LOGOUT: "auth_sync_logout" // broadcast via storage
  };

  const SESSION_TTL_MS  = 1000 * 60 * 60; // 1h
  const IDLE_TIMEOUT_MS = 1000 * 60 * 30; // 30 min
  const LOCK_TTL_MS     = 3000;           // 3s

  // ===== Helpers =====
  const now = () => Date.now();
  const ls = {
    get: k => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
    del: k => { try { localStorage.removeItem(k); } catch {} },
  };

  const isContentPath = () => location.pathname.includes("/content/");
  const isLoginPage = () => {
    // Si NO es /content/ asumimos login; o si termina en index.html
    if (!isContentPath()) return true;
    return /(?:^|\/)index\.html?$/.test(location.pathname);
  };
  const LOGIN_URL = isContentPath() ? "../index.html" : "index.html";
  const HOME_URL  = isContentPath() ? "select.html"   : "content/select.html";

  const parseToken = (b64) => {
    try {
      const raw = atob(b64);
      const [tsStr] = raw.split("|");
      const ts = Number(tsStr);
      return ts ? { ts } : null;
    } catch { return null; }
  };
  const makeToken = () => btoa(`${now()}|${Math.random().toString(36).slice(2,10)}`);

  // Candado anti-loop (cuando dos pestañas quieren redirigir)
  const setLock = () => ls.set(KEYS.LOCK, String(now()));
  const clearLock = () => ls.del(KEYS.LOCK);
  const lockActive = () => {
    const ts = Number(ls.get(KEYS.LOCK) || 0);
    return ts && (now() - ts) < LOCK_TTL_MS;
  };

  // BroadcastChannel opcional
  let bc = null;
  try { bc = new BroadcastChannel("auth_channel"); } catch {}

  // ===== API Pública =====
  const Auth = {
    login() {
      ls.set(KEYS.FLAG, "1");
      ls.set(KEYS.TOKEN, makeToken());
      clearLock();
      ls.set(KEYS.SYNC_LOGIN, String(now())); // notifica otras pestañas
      if (bc) { try { bc.postMessage({ type: "login" }); } catch {} }
      location.replace(HOME_URL);
    },

    requireAuth() {
      if (lockActive()) return false;

      const logged = ls.get(KEYS.FLAG) === "1";
      if (!logged) {
        if (!isLoginPage()) {
          setLock();
          location.replace(LOGIN_URL);
        }
        return false;
      }

      const token = ls.get(KEYS.TOKEN);
      const parsed = token ? parseToken(token) : null;
      if (!parsed || (now() - parsed.ts) > SESSION_TTL_MS) {
        this.logout();
        return false;
      }

      // Renueva si quedan < 5 min
      const timeLeft = SESSION_TTL_MS - (now() - parsed.ts);
      if (timeLeft < 5 * 60 * 1000) {
        ls.set(KEYS.TOKEN, makeToken());
      }

      clearLock();
      return true;
    },

    logout() {
      ls.del(KEYS.FLAG);
      ls.del(KEYS.TOKEN);
      clearLock();
      ls.set(KEYS.SYNC_LOGOUT, String(now()));
      if (bc) { try { bc.postMessage({ type: "logout" }); } catch {} }
      location.replace(LOGIN_URL);
    },

    hardResetOnLogin() {
      // Llamar automáticamente en el login para entrar "limpio"
      ls.del(KEYS.FLAG);
      ls.del(KEYS.TOKEN);
      clearLock();
      ls.set(KEYS.SYNC_LOGOUT, String(now()));
      if (bc) { try { bc.postMessage({ type: "logout" }); } catch {} }
    },
  };

  // Exponer
  window.Auth = Auth;

  // ===== Inactividad (auto-logout) =====
  let idleTimer;
  const resetIdle = () => {
    clearTimeout(idleTimer);
    if (ls.get(KEYS.FLAG) === "1") {
      idleTimer = setTimeout(() => Auth.logout(), IDLE_TIMEOUT_MS);
    }
  };
  ["click","keydown","mousemove","scroll","touchstart","visibilitychange"].forEach(e =>
    document.addEventListener(e, resetIdle, { passive: true })
  );
  resetIdle();

  // ===== Sync entre pestañas (localStorage) =====
  window.addEventListener("storage", (e) => {
    if (e.key === KEYS.SYNC_LOGOUT) {
      ls.del(KEYS.FLAG);
      ls.del(KEYS.TOKEN);
      clearLock();
      if (!isLoginPage()) location.replace(LOGIN_URL);
    }
    if (e.key === KEYS.SYNC_LOGIN) {
      // Si quieres, en la página de login puedes saltar al home:
      // if (isLoginPage()) location.replace(HOME_URL);
    }
  });

  // ===== Sync por BroadcastChannel =====
  if (bc) {
    bc.onmessage = (ev) => {
      if (!ev || !ev.data) return;
      if (ev.data.type === "logout") {
        ls.del(KEYS.FLAG);
        ls.del(KEYS.TOKEN);
        clearLock();
        if (!isLoginPage()) location.replace(LOGIN_URL);
      }
      // "login" opcional en login page
    };
  }

  // ===== Auto-boot sin scripts inline =====
  document.addEventListener("DOMContentLoaded", () => {
    const protectedByAttr = document.body?.dataset?.protected === "true";
    const protectedByPath = isContentPath(); // fallback por ruta

    if (protectedByAttr || protectedByPath) {
      // Página protegida: exige sesión
      if (!Auth.requireAuth()) return;

      // Hook automático para botón de logout (si existe)
      const btn = document.getElementById("btnLogout");
      if (btn) {
        btn.addEventListener("click", (e) => {
          e.preventDefault();
          Auth.logout();
        });
      }
    } else {
      // Página de login: limpiar estado previo
      Auth.hardResetOnLogin();
    }
  });
})();
