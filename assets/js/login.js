// assets/js/login.js
(() => {
  // Credenciales ofuscadas (base64)
  const USR_B64 = "Q29sZWdpb05vdGFyaW9z";       // "ColegioNotarios"
  const PWD_B64 = "Q29sZWdpb05vdGFyaW9zMTIz";   // "ColegioNotarios123"

  // Helpers
  const decode = (str) => atob(str);

  const hash = (str) => {
    let h = 0;
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      h = (h << 5) - h + c;
      h |= 0;
    }
    return h;
  };

  const showError = (msg) => {
    const box = document.getElementById("error-message");
    if (!box) return;
    box.textContent = msg;
    box.style.display = "block";
    setTimeout(() => (box.style.display = "none"), 3000);
  };

  const initLogin = () => {
    const form = document.getElementById("login-form");
    const usuarioEl = document.getElementById("usuario");
    const passEl = document.getElementById("contrasena");

    if (!form || !usuarioEl || !passEl) return;

    form.addEventListener("submit", (ev) => {
      ev.preventDefault();

      const usuario = (usuarioEl.value || "").trim();
      const contrasena = passEl.value || "";

      const usuarioValido = decode(USR_B64);
      const contrasenaValida = decode(PWD_B64);

      const okCreds = usuario === usuarioValido && contrasena === contrasenaValida;
      const okHash  = hash(usuario) === hash(usuarioValido); // chequeo tonto adicional

      if (okCreds && okHash) {
        // >>> Cambio clave: delegar todo a Auth.login() <<<
        if (window.Auth && typeof window.Auth.login === "function") {
          window.Auth.login(); // setea flag + token + notifica y redirige al HOME_URL
          return; // no continuar (evita redirects dobles)
        } else {
          // Fallback ultra-básico si por alguna razón no cargó auth.js
          localStorage.setItem("auth_ok", "1");
          localStorage.setItem("auth_token", btoa(String(Date.now())));
          // redirección por defecto al dashboard
          window.location.replace("content/select.html");
          return;
        }
      } else {
        showError("Usuario o contraseña incorrectos");
        usuarioEl.value = "";
        passEl.value = "";
        usuarioEl.focus();
      }
    });
  };

  // (Opcional) Detección de devtools abiertos
  const watchDevtools = () => {
    const threshold = 160;
    let open = false;

    setInterval(() => {
      const suspicious =
        window.outerHeight - window.innerHeight > threshold ||
        window.outerWidth - window.innerWidth > threshold;

      if (suspicious && !open) {
        open = true;
        console.clear();
        console.log("%cAcceso no autorizado detectado", "color:red; font-size:20px;");
      } else if (!suspicious) {
        open = false;
      }
    }, 500);

    // Para "limpiar" la consola periódicamente
    setInterval(() => console.clear(), 2000);
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      initLogin();
      watchDevtools();
    });
  } else {
    initLogin();
    watchDevtools();
  }
})();
