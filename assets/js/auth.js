// assets/js/auth.js
(() => {
  // ===== Constantes de sesión y storage =====
  const KEYS = {
    FLAG: "auth_ok",               // "1" => logueado
    TOKEN: "auth_token",           // base64 "ts|nonce" para TTL
    LOCK: "auth_redirect_lock",    // evita bucles de redirección
    SYNC_LOGIN: "auth_sync_login", // broadcast via storage
    SYNC_LOGOUT: "auth_sync_logout"
  };

  const SESSION_TTL_MS  = 1000 * 60 * 60; // 1h
  const IDLE_TIMEOUT_MS = 1000 * 60 * 30; // 30 min
  const LOCK_TTL_MS     = 3000;           // 3s

  // ===== Utilidades de error (no invasivas) =====
  const normalizeError = (err) => {
    if (err instanceof Error) return err;
    try { return new Error(typeof err === "string" ? err : JSON.stringify(err)); }
    catch { return new Error(String(err)); }
  };
  const logError = (scope, err, extra = {}) => {
    try { console.error(`[auth] ${scope}:`, normalizeError(err), extra); } catch {}
  };

  // ===== Helpers =====
  const now = () => Date.now();
  const ls = {
    get: (k) => {
      try { return localStorage.getItem(k); }
      catch (e) { logError("ls.get", e, { key: k }); return null; }
    },
    set: (k, v) => {
      try { localStorage.setItem(k, v); }
      catch (e) { logError("ls.set", e, { key: k }); }
    },
    del: (k) => {
      try { localStorage.removeItem(k); }
      catch (e) { logError("ls.del", e, { key: k }); }
    },
  };

  const isContentPath = () => location.pathname.includes("/content/");
  const isLoginPage = () => {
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
    } catch (e) {
      logError("parseToken", e);
      return null;
    }
  };
  const makeToken = () =>
    btoa(`${now()}|${Math.random().toString(36).slice(2, 10)}`);

  // Candado anti-loop
  const setLock = () => ls.set(KEYS.LOCK, String(now()));
  const clearLock = () => ls.del(KEYS.LOCK);
  const lockActive = () => {
    const ts = Number(ls.get(KEYS.LOCK) || 0);
    return ts && (now() - ts) < LOCK_TTL_MS;
  };

  // BroadcastChannel opcional
  let bc = null;
  try { bc = new BroadcastChannel("auth_channel"); }
  catch (e) { logError("BroadcastChannel:init", e); }

  // ===== API Pública =====
  const Auth = {
    login() {
      ls.set(KEYS.FLAG, "1");
      ls.set(KEYS.TOKEN, makeToken());
      clearLock();
      ls.set(KEYS.SYNC_LOGIN, String(now()));
      if (bc) {
        try { bc.postMessage({ type: "login" }); }
        catch (e) { logError("bc.postMessage(login)", e); }
      }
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
      if (bc) {
        try { bc.postMessage({ type: "logout" }); }
        catch (e) { logError("bc.postMessage(logout)", e); }
      }
      location.replace(LOGIN_URL);
    },

    // Limpia estado previo en el login para entrar "fresco"
    hardResetOnLogin() {
      ls.del(KEYS.FLAG);
      ls.del(KEYS.TOKEN);
      clearLock();
      ls.set(KEYS.SYNC_LOGOUT, String(now()));
      if (bc) {
        try { bc.postMessage({ type: "logout" }); }
        catch (e) { logError("bc.postMessage(hardReset)", e); }
      }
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
  ["click","keydown","mousemove","scroll","touchstart","visibilitychange"].forEach((e) => {
    try { document.addEventListener(e, resetIdle, { passive: true }); }
    catch (err) { logError("addEventListener", err, { event: e }); }
  });
  try { resetIdle(); } catch (e) { logError("resetIdle:init", e); }

  // ===== Sync entre pestañas (localStorage) =====
  window.addEventListener("storage", (e) => {
    try {
      if (e.key === KEYS.SYNC_LOGOUT) {
        ls.del(KEYS.FLAG);
        ls.del(KEYS.TOKEN);
        clearLock();
        if (!isLoginPage()) location.replace(LOGIN_URL);
      }
      if (e.key === KEYS.SYNC_LOGIN) {
        // Si se desea, en la página de login se puede redirigir al home.
        // if (isLoginPage()) location.replace(HOME_URL);
      }
    } catch (err) {
      logError("storage:event", err, { key: e?.key });
    }
  });

  // ===== Sync por BroadcastChannel =====
  if (bc) {
    bc.onmessage = (ev) => {
      try {
        if (!ev || !ev.data) return;
        if (ev.data.type === "logout") {
          ls.del(KEYS.FLAG);
          ls.del(KEYS.TOKEN);
          clearLock();
          if (!isLoginPage()) location.replace(LOGIN_URL);
        }
        // "login" opcional en login page
      } catch (err) {
        logError("bc.onmessage", err);
      }
    };
  }

  // ===== Auto-boot sin scripts inline =====
  document.addEventListener("DOMContentLoaded", () => {
    try {
      const protectedByAttr = document.body?.dataset?.protected === "true";
      const protectedByPath = isContentPath(); // fallback por ruta

      if (protectedByAttr || protectedByPath) {
        // Página protegida: exige sesión
        if (!Auth.requireAuth()) return;

        // Hook para botón de logout (si existe)
        const btn = document.getElementById("btnLogout");
        if (btn) {
          btn.addEventListener("click", (e) => {
            try {
              e.preventDefault();
              Auth.logout();
            } catch (err) {
              logError("btnLogout:handler", err);
            }
          });
        }
      } else {
        // Página de login: limpiar estado previo
        Auth.hardResetOnLogin();
      }
    } catch (err) {
      logError("DOMContentLoaded:init", err);
    }
  });
})();
