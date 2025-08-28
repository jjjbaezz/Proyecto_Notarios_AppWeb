const SHEET_ID = "1kZi5HlHqhKre7c8TrEhi2RHhbNzz2sNXStJqGUnrsi4";
const SHEET_NAME = "HUESPEDES - GUEST";
const jsqrFn = window.jsQR;

// Utilidades de error locales
const _normErr = (e) => (e instanceof Error ? e : new Error(String(e)));
const _logErr = (scope, e, extra = {}) => {
  try { console.error(`[QRScanner] ${scope}:`, _normErr(e), extra); } catch { }
};

class QRScanner {
  constructor() {
    try {
      this.video = document.getElementById("video");
      this.canvas = document.getElementById("canvas");
      this.ctx = this.canvas?.getContext("2d");
      this.startBtn = document.getElementById("startBtn");
      this.stopBtn = document.getElementById("stopBtn");
      this.resultado = document.getElementById("resultado");
      this.error = document.getElementById("error");
      this.loading = document.getElementById("loading");

      this.stream = null;
      this.scanning = false;
      this.animationId = null;
      this._hasRedirected = false;

      this.initEventListeners();
    } catch (e) {
      _logErr("constructor", e);
    }
  }

  initEventListeners() {
    try {
      if (this.startBtn) this.startBtn.addEventListener("click", () => this.startCamera());
      if (this.stopBtn) this.stopBtn.addEventListener("click", () => this.stopCamera());
    } catch (e) {
      _logErr("initEventListeners", e);
    }
  }

  show(el, msg = null) {
    try {
      if (!el) return;
      if (msg !== null) el.textContent = msg;
      el.style.display = "block";
    } catch (e) { _logErr("show", e); }
  }
  hide(el) {
    try { if (el) el.style.display = "none"; }
    catch (e) { _logErr("hide", e); }
  }
  clearMessages() {
    this.hide(this.resultado);
    this.hide(this.error);
    this.hide(this.loading);
  }

  async startCamera() {
    try {
      if (!jsqrFn) {
        this.show(this.error, "No se pudo cargar jsQR desde el CDN.");
        return;
      }
      if (!this.video || !this.canvas || !this.ctx || !this.startBtn || !this.stopBtn) {
        this.show(this.error, "Faltan elementos del escáner en la página.");
        return;
      }

      this.clearMessages();
      this.startBtn.disabled = true;
      this.startBtn.textContent = "Iniciando...";
      this.show(this.loading, "Solicitando acceso a la cámara...");

      const constraints = {
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      };

      this.stream = await navigator.mediaDevices.getUserMedia(constraints);
      this.video.srcObject = this.stream;

      await new Promise((resolve) => {
        this.video.onloadedmetadata = () => {
          try {
            this.canvas.width = this.video.videoWidth || 640;
            this.canvas.height = this.video.videoHeight || 480;
          } catch (e) { _logErr("startCamera:onloadedmetadata", e); }
          resolve();
        };
      });

      try { await this.video.play(); }
      catch (e) { _logErr("video.play", e); }

      this.scanning = true;
      this._hasRedirected = false;
      this.startBtn.style.display = "none";
      this.stopBtn.style.display = "inline-block";
      this.hide(this.loading);

      this.scanLoop();
    } catch (err) {
      _logErr("startCamera", err);
      this.show(this.error, "Error al acceder a la cámara. Verifica permisos y que estés en HTTPS.");
      if (this.startBtn) {
        this.startBtn.disabled = false;
        this.startBtn.textContent = "Iniciar Cámara";
      }
      this.hide(this.loading);
    }
  }

  stopCamera() {
    try {
      this.scanning = false;
      if (this.animationId) cancelAnimationFrame(this.animationId);

      if (this.stream) {
        try { this.stream.getTracks().forEach((t) => t.stop()); }
        catch (e) { _logErr("stopCamera:tracksStop", e); }
        this.stream = null;
      }

      if (this.video) this.video.srcObject = null;
      if (this.startBtn) {
        this.startBtn.style.display = "inline-block";
        this.startBtn.disabled = false;
        this.startBtn.textContent = "Iniciar Cámara";
      }
      if (this.stopBtn) this.stopBtn.style.display = "none";
      this.clearMessages();
    } catch (e) {
      _logErr("stopCamera", e);
    }
  }

  scanLoop() {
    try {
      if (!this.scanning) return;
      if (!this.video || !this.ctx || !this.canvas) return;

      if (this.video.readyState === this.video.HAVE_ENOUGH_DATA) {
        try {
          this.ctx.drawImage(this.video, 0, 0, this.canvas.width, this.canvas.height);
          const imageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
          const code = jsqrFn(imageData.data, imageData.width, imageData.height);
          if (code && code.data) {
            this.drawFoundBox(code.location);
            this.processQRCode(code.data);
            return;
          }
        } catch (e) {
          _logErr("scanLoop:frame", e);
        }
      }
      this.animationId = requestAnimationFrame(() => this.scanLoop());
    } catch (e) {
      _logErr("scanLoop", e);
    }
  }

  drawFoundBox(location) {
    try {
      if (!this.ctx || !location) return;
      const { topLeftCorner, topRightCorner, bottomRightCorner, bottomLeftCorner } = location;
      this.ctx.beginPath();
      this.ctx.moveTo(topLeftCorner.x, topLeftCorner.y);
      this.ctx.lineTo(topRightCorner.x, topRightCorner.y);
      this.ctx.lineTo(bottomRightCorner.x, bottomRightCorner.y);
      this.ctx.lineTo(bottomLeftCorner.x, bottomLeftCorner.y);
      this.ctx.closePath();
      this.ctx.lineWidth = 4;
      this.ctx.strokeStyle = "rgba(0,255,0,0.8)";
      this.ctx.stroke();
    } catch (e) {
      _logErr("drawFoundBox", e);
    }
  }

  async processQRCode(rawData) {
    if (this._hasRedirected) return;

    this.stopCamera();
    this.show(this.loading, "Procesando QR y buscando en base de datos...");

    try {
      let qrData = rawData;
      if (this.looksLikeBase64(rawData)) {
        try { qrData = atob(rawData); }
        catch (e) { _logErr("processQRCode:atob", e); }
      }

      const cedula = this.extractCedulaFromQR(qrData);
      if (!cedula) {
        this.hide(this.loading);
        this.show(this.error, "No se pudo extraer la cédula del QR. Verifica que sea un QR válido.");
        return;
      }

      if (typeof window.consultarCedulaEnGoogleSheet !== "function") {
        this.hide(this.loading);
        _logErr("processQRCode", new Error("Función consultarCedulaEnGoogleSheet no encontrada"));
        this.show(this.error, "Configuración incompleta: falta la consulta al Sheet.");
        return;
      }

      const persona = await window.consultarCedulaEnGoogleSheet(cedula, SHEET_ID, SHEET_NAME);
      this.hide(this.loading);

      if (persona) {
        try { localStorage.setItem("datosPersona", JSON.stringify(persona)); }
        catch (e) { _logErr("processQRCode:setItem(datosPersona)", e); }

        this.show(this.resultado, "¡Persona encontrada! Redirigiendo...");
        this._hasRedirected = true;
        try { if (navigator.vibrate) navigator.vibrate(80); } catch (e) { _logErr("vibrate", e); }

        setTimeout(() => {
          try { window.location.href = "../content/datosPersona.html"; }
          catch (e) { _logErr("redirect:datosPersona", e); }
        }, 1200);
      } else {
        this.show(this.error, `No se encontró una persona con la cédula: ${cedula}`);
      }
    } catch (error) {
      _logErr("processQRCode", error);
      this.hide(this.loading);
      this.show(this.error, "Error al procesar el código QR. Inténtalo nuevamente.");
    }
  }

  looksLikeBase64(str) {
    try {
      if (!str || /\s/.test(str)) return false;
      if (str.length < 24) return false;
      return /^[A-Za-z0-9+/=]+$/.test(str);
    } catch (e) {
      _logErr("looksLikeBase64", e);
      return false;
    }
  }

  extractCedulaFromQR(qrData) {
    try {
      const txt = (qrData || "").toString().trim();

      const m11 = txt.match(/\b\d{11}\b/);
      if (m11) return m11[0];

      const mGuion = txt.match(/\b\d{3}-\d{7}-\d{1}\b/);
      if (mGuion) return mGuion[0].replace(/-/g, "");

      if (/^https?:\/\//i.test(txt)) {
        try {
          const u = new URL(txt);
          const p = u.searchParams;
          const keys = ["cedula", "cédula", "cedula_rd", "id", "documento", "dni", "ci"];
          for (const k of keys) {
            const v = (p.get(k) || "").trim();
            if (v) {
              const clean = v.replace(/-/g, "");
              if (/^\d{11}$/.test(clean)) return clean;
              if (/^\d{1,20}$/.test(clean)) return clean;
            }
          }
          const allParams = [];
          p.forEach((v, k) => allParams.push([k, v]));
          for (let i = allParams.length - 1; i >= 0; i--) {
            const v = (allParams[i][1] || "").replace(/-/g, "").trim();
            if (/^\d{11}$/.test(v)) return v;
            if (/^\d{1,20}$/.test(v)) return v;
          }
        } catch (e) { _logErr("extractCedulaFromQR:url", e, { txt }); }
      }

      if (txt.includes("{")) {
        try {
          const obj = JSON.parse(txt);
          const candidates = [obj.cedula, obj["cédula"], obj.cedula_rd, obj.id, obj.documento, obj.dni, obj.ci]
            .map(x => (x ?? "").toString().replace(/-/g, "").trim())
            .filter(Boolean);
          for (const c of candidates) {
            if (/^\d{11}$/.test(c)) return c;
          }
          if (candidates.length) return candidates[candidates.length - 1];
        } catch (e) { _logErr("extractCedulaFromQR:json", e); }
      }

      const kv = txt.match(/(?:cedula|c[ée]dula|cedula_rd|id|documento|dni|ci)[":=\s]*["']?(\d{3}-?\d{7}-?\d{1}|\d{1,20})["']?/i);
      if (kv) return kv[1].replace(/-/g, "");

      const parts = txt.split(/[|;,\n\r]/).map(s => s.trim());
      for (const s of parts) if (/^\d{11}$/.test(s)) return s;
      for (const s of parts) if (/^\d{3}-\d{7}-\d{1}$/.test(s)) return s.replace(/-/g, "");
      for (let i = parts.length - 1; i >= 0; i--) {
        if (/^\d{1,20}$/.test(parts[i])) return parts[i];
      }

      const allNums = txt.match(/\d+/g);
      if (allNums && allNums.length) return allNums[allNums.length - 1];

      return null;
    } catch (e) {
      _logErr("extractCedulaFromQR", e);
      return null;
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  try {
    if (typeof window.consultarCedulaEnGoogleSheet !== "function") {
      _logErr("bootstrap", new Error("consultarCedulaEnGoogleSheet no está disponible"));
    }
    new QRScanner();
  } catch (e) {
    _logErr("DOMContentLoaded", e);
  }
});
