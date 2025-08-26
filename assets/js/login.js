(() => {
  const USR_B64 = "Q29sZWdpb05vdGFyaW9z"; 
  const PWD_B64 = "Q29sZWdpb05vdGFyaW9zMTIz";
  const REDIRECT_OK = "content/select.html";
  const AUTH_KEY = "_auth";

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

  const setAuth = () => {
    try {
      sessionStorage.setItem(AUTH_KEY, btoa(String(Date.now())));
    } catch (e) {
      // Si el usuario bloquea storage, al menos seguimos.
    }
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

      const okCreds =
        usuario === usuarioValido && contrasena === contrasenaValida;
      const okHash = hash(usuario) === hash(usuarioValido); 

      if (okCreds && okHash) {
        if (window.Auth && typeof window.Auth.establish === "function") {
          window.Auth.establish();
        } else {
          sessionStorage.setItem("_auth", btoa(String(Date.now())));
        }
        window.location.href = REDIRECT_OK;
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
        console.log(
          "%cAcceso no autorizado detectado",
          "color:red; font-size:20px;"
        );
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
