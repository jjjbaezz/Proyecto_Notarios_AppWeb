// assets/js/auth.js
(() => {
    const KEY_B64 = "X2F1dGg="; // "_auth"
    const KEY = atob(KEY_B64);

    // Config
    const LOGIN_URL = "../index.html"; // ajusta si tu index vive en otra ruta
    const SESSION_TTL_MS = 1000 * 60 * 60; // 1 hora
    const IDLE_TIMEOUT_MS = 1000 * 60 * 30; // 30 min sin actividad => logout

    // Helpers
    const now = () => Date.now();
    const parseToken = (t) => {
        try {
            const raw = atob(t);
            // formato: ts|nonce|chk
            const [tsStr, nonce, chk] = raw.split("|");
            const ts = Number(tsStr);
            if (!ts || !nonce || !chk) return null;

            // check básico: el "chk" debe ser len(usuario+nonce) mod algo — no es seguridad real,
            // solo evita tokens vacíos/alterados de forma tonta (ofuscación ligera)
            if (chk !== String((String(ts).length + nonce.length) % 13)) return null;

            return { ts, nonce };
        } catch {
            return null;
        }
    };

    const getToken = () => {
        try {
            return sessionStorage.getItem(KEY);
        } catch {
            return null;
        }
    };
    const setToken = (token) => {
        try {
            sessionStorage.setItem(KEY, token);
        } catch { }
    };
    const clearToken = () => {
        try {
            sessionStorage.removeItem(KEY);
        } catch { }
    };

    const isExpired = (ts) => now() - ts > SESSION_TTL_MS;

    // API pública
    const Auth = {
        // Llamar DESPUÉS de validar user/pass en login.js
        establish() {
            const ts = now();
            const nonce = Math.random().toString(36).slice(2, 10);
            const chk = String((String(ts).length + nonce.length) % 13);
            const raw = `${ts}|${nonce}|${chk}`;
            const token = btoa(raw);
            setToken(token);
            localStorage.setItem(KEY + "_sync", String(ts)); // sync a otras pestañas
        },

        // Forzar que haya sesión en páginas /content/*
        requireAuth() {
            const token = getToken();
            const parsed = token ? parseToken(token) : null;

            if (!parsed || isExpired(parsed.ts)) {
                // limpiar por si quedó basura
                clearToken();
                // redirigir al login
                window.location.replace(LOGIN_URL);
                return false;
            }
            return true;
        },

        // finaliza sesión manualmente (para botón “Salir”)
        logout() {
            clearToken();
            localStorage.setItem(KEY + "_logout", String(now())); // sync
            window.location.replace(LOGIN_URL);
        },

        // refresca “actividad” (extiende la sesión mientras el usuario interactúa)
        touch() {
            const token = getToken();
            const parsed = token ? parseToken(token) : null;
            if (!parsed) return;

            // si está a menos de 5 min de expirar o hubo actividad, renovamos ts
            const timeLeft = SESSION_TTL_MS - (now() - parsed.ts);
            if (timeLeft < 5 * 60 * 1000) {
                this.establish(); // renueva
            }
        },
    };

    // Sincronización entre pestañas: logout y “heartbeat”
    window.addEventListener("storage", (e) => {
        if (e.key === KEY + "_logout") {
            clearToken();
            window.location.replace(LOGIN_URL);
        }
        if (e.key === KEY + "_sync") {
            // otra pestaña inició sesión -> copiar token si no tengo
            if (!getToken()) {
                // no copiamos el token por seguridad, solo pedimos reload si la página lo necesita
                // (tú decides si recargar o no)
            }
        }
    });

    // Auto-logout por inactividad en la pestaña actual
    let idleTimer;
    const resetIdle = () => {
        clearTimeout(idleTimer);
        idleTimer = setTimeout(() => Auth.logout(), IDLE_TIMEOUT_MS);
    };
    [
        "click",
        "keydown",
        "mousemove",
        "scroll",
        "touchstart",
        "visibilitychange",
    ].forEach((evt) =>
        document.addEventListener(evt, resetIdle, { passive: true })
    );
    resetIdle();

    window.Auth = Auth;
})();
