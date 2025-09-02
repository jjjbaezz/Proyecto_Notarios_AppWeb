// assets/js/login.js
(() => {

  function setUserCookie(userId) {
    document.cookie = `usuario=${encodeURIComponent(userId)}; path=/; max-age=${60 * 60 * 24 * 7}`;
  }

  // Muestra errores en pantalla
  const showError = (msg) => {
    const box = document.getElementById("error-message");
    if (!box) return;
    box.textContent = msg;
    box.style.display = "block";
    setTimeout(() => (box.style.display = "none"), 3000);
  };

  async function fetchUsuariosValidos() {
    // Ajusta la ruta si tu estructura es diferente
    const res = await fetch("../../user-credentials.json");
    return await res.json();
  }

  const initLogin = () => {
    const form = document.getElementById("login-form");
    const usuarioEl = document.getElementById("usuario");
    const passEl = document.getElementById("contrasena");

    if (!form || !usuarioEl || !passEl) return;

    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();

      const usuario = (usuarioEl.value || "").trim();
      const contrasena = passEl.value || "";

      const usuariosValidos = await fetchUsuariosValidos();
      const encontrado = usuariosValidos.find(
        u => u.usuario === usuario && u.clave === contrasena
      );

      if (encontrado) {
        setUserCookie(usuario);

        if (window.Auth && typeof window.Auth.login === "function") {
          window.Auth.login();
          return;
        } else {
          localStorage.setItem("auth_ok", "1");
          localStorage.setItem("auth_token", btoa(String(Date.now())));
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
