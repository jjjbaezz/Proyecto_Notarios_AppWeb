// === Config ===
const SHEET_ID = "1kZi5HlHqhKre7c8TrEhi2RHhbNzz2sNXStJqGUnrsi4";
const SHEET_NAME = "HUESPEDES - GUEST";
const BACKEND_URL = "http://localhost:3000";

// Asegura disponibilidad de jsQR global
const jsqrFn = window.jsQR;

class QRScanner {
  constructor() {
    // UI
    this.video = document.getElementById("video");
    this.canvas = document.getElementById("canvas");
    this.ctx = this.canvas.getContext("2d");
    this.startBtn = document.getElementById("startBtn");
    this.stopBtn = document.getElementById("stopBtn");
    this.resultado = document.getElementById("resultado");
    this.error = document.getElementById("error");
    this.loading = document.getElementById("loading");

    // Estado
    this.stream = null;
    this.scanning = false;
    this.animationId = null;
    this._hasRedirected = false;

    this.initEventListeners();
  }

  initEventListeners() {
    this.startBtn.addEventListener("click", () => this.startCamera());
    this.stopBtn.addEventListener("click", () => this.stopCamera());
  }

  show(el, msg = null) {
    if (msg !== null) el.textContent = msg;
    el.style.display = "block";
  }
  hide(el) { el.style.display = "none"; }
  clearMessages() { this.hide(this.resultado); this.hide(this.error); this.hide(this.loading); }

  async startCamera() {
    try {
      if (!jsqrFn) { this.show(this.error, "No se pudo cargar jsQR desde el CDN."); return; }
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
          this.canvas.width = this.video.videoWidth || 640;
          this.canvas.height = this.video.videoHeight || 480;
          resolve();
        };
      });

      try { await this.video.play(); } catch (_) {}

      this.scanning = true;
      this._hasRedirected = false;
      this.startBtn.style.display = "none";
      this.stopBtn.style.display = "inline-block";
      this.hide(this.loading);

      this.scanLoop();
    } catch (err) {
      console.error("Error al acceder a la cámara:", err);
      this.show(this.error, "Error al acceder a la cámara. Verifica permisos y que estés en HTTPS.");
      this.startBtn.disabled = false;
      this.startBtn.textContent = "Iniciar Cámara";
      this.hide(this.loading);
    }
  }

  stopCamera() {
    this.scanning = false;
    if (this.animationId) cancelAnimationFrame(this.animationId);

    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }

    this.video.srcObject = null;
    this.startBtn.style.display = "inline-block";
    this.stopBtn.style.display = "none";
    this.startBtn.disabled = false;
    this.startBtn.textContent = "Iniciar Cámara";
    this.clearMessages();
  }

  scanLoop() {
    if (!this.scanning) return;

    if (this.video.readyState === this.video.HAVE_ENOUGH_DATA) {
      this.ctx.drawImage(this.video, 0, 0, this.canvas.width, this.canvas.height);
      const imageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);

      const code = jsqrFn(imageData.data, imageData.width, imageData.height);
      if (code && code.data) {
        this.drawFoundBox(code.location);
        this.processQRCode(code.data);
        return;
      }
    }

    this.animationId = requestAnimationFrame(() => this.scanLoop());
  }

  drawFoundBox(location) {
    try {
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
    } catch (_) {}
  }

  // === Core ===
  async processQRCode(raw) {
    if (this._hasRedirected) return;

    this.stopCamera();
    this.show(this.loading, "Procesando QR y buscando en base de datos...");

    try {
      // 1) Si el QR es URL, intenta descargar su contenido de texto (caso me-qr)
      let qrPayload = raw;
      if (this.isUrl(raw)) {
        try {
          const txt = await this.fetchQrText(raw);
          if (txt) qrPayload = txt;
        } catch (e) { /* seguimos con raw si falla */ }
      }

      // 2) Si parece base64, decodificar
      if (this.looksLikeBase64(qrPayload)) {
        try { qrPayload = atob(qrPayload); } catch (_) {}
      }

      // 3) Extraer documento (cédula o pasaporte)
      const doc = this.extractDocumento(qrPayload);
      if (!doc) {
        this.hide(this.loading);
        this.show(this.error, "No se pudo extraer Cédula ni Pasaporte del QR.");
        return;
      }

      // 4) Primero intenta BACKEND (coincide con tu input manual)
      let persona = await this.tryBackendConsulta(doc);

      // 5) Fallback: consulta directa al Sheet (flexible por cédula/pasaporte)
      if (!persona) {
        persona = await this.buscarFlexibleEnSheet(doc);
      }

      this.hide(this.loading);

      if (persona) {
        localStorage.setItem("datosPersona", JSON.stringify(persona));
        this.show(this.resultado, "¡Persona encontrada! Redirigiendo...");
        this._hasRedirected = true;
        if (navigator.vibrate) navigator.vibrate(80);

        setTimeout(() => { window.location.href = "../content/datosPersona.html"; }, 1200);
      } else {
        this.show(this.error, `No se encontró un registro para ${doc.tipo.toUpperCase()}: ${doc.valor}`);
      }
    } catch (error) {
      console.error("Error procesando el QR:", error);
      this.hide(this.loading);
      this.show(this.error, "Error al procesar el código QR. Inténtalo nuevamente.");
    }
  }

  // === Helpers de red / backend ===
  async tryBackendConsulta(doc) {
    try {
      // Tu backend hoy expone /consultar-cedula y busca por columna 'Cédula'.
      // Si el documento es cédula, usamos backend. Si es pasaporte, es probable que no funcione (aún).
      if (doc.tipo === "cedula") {
        const res = await fetch(`${BACKEND_URL}/consultar-cedula`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ cedula: doc.valor })
        });
        if (res.ok) {
          const json = await res.json();
          if (json && json.result === "OK" && json.datos) return json.datos;
        }
      }
      return null;
    } catch (e) {
      console.warn("[BACKEND] Falla consultando backend, se intentará Sheet público.", e);
      return null;
    }
  }

  async buscarFlexibleEnSheet(doc) {
    // No tocamos tu app.js. Implementamos aquí un fetch directo al gviz,
    // normalizamos columnas y buscamos por Cédula o Pasaporte.
    try {
      let url = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:json`;
      if (SHEET_NAME) url += `&sheet=${encodeURIComponent(SHEET_NAME)}`;
      const resp = await fetch(url);
      if (!resp.ok) throw new Error("No se pudo obtener el Google Sheet");
      const text = await resp.text();
      const json = JSON.parse(text.substring(47, text.length - 2));

      const cols = (json.table.cols || []).map(c => c.label || "");
      const rows = (json.table.rows || []).map(r => r.c);

      const norm = (s) => String(s || "")
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, "").toLowerCase();

      const digitsOnly = (s) => String(s || "").replace(/\D/g, "");
      const stripLeadingZeros = (s) => {
        const x = String(s || "");
        const y = x.replace(/^0+/, "");
        return y.length ? y : "0";
      };
      const equalFlexible = (a, b, alfanum = false) => {
        const sa = String(a || "").trim();
        const sb = String(b || "").trim();
        if (sa === sb) return true;
        if (!alfanum) {
          const da = stripLeadingZeros(digitsOnly(sa));
          const db = stripLeadingZeros(digitsOnly(sb));
          return da === db;
        }
        // alfanumérico: comparar case-insensitive y quitar espacios
        return norm(sa) === norm(sb);
      };

      // Detectar columnas relevantes
      const normCols = cols.map((c, i) => ({ i, raw: c, key: norm(c) }));
      const colCedula = (normCols.find(x => x.key === "cedula" || x.key.includes("cedula")) || {}).i;
      const colPasaporte = (normCols.find(x => x.key === "pasaporte" || x.key.includes("passport")) || {}).i;

      // Construir data fila->obj
      const data = rows.map(r => {
        const obj = {};
        cols.forEach((label, idx) => {
          obj[label] = r[idx] && r[idx].v != null ? r[idx].v : "";
        });
        return obj;
      });

      let persona = null;
      if (doc.tipo === "cedula" && colCedula != null) {
        persona = data.find(row => equalFlexible(row[cols[colCedula]], doc.valor, false));
      }
      if (!persona && colPasaporte != null) {
        persona = data.find(row => equalFlexible(row[cols[colPasaporte]], doc.valor, true));
      }

      return persona || null;
    } catch (e) {
      console.error("[GVIZ] Error buscando en Sheet:", e);
      return null;
    }
  }

  // === Detección/parseo de QR ===
  looksLikeBase64(str) {
    if (!str || /\s/.test(str)) return false;
    if (str.length < 24) return false;
    return /^[A-Za-z0-9+/=]+$/.test(str);
  }

  isUrl(s) { try { new URL(s); return true; } catch { return false; } }

  async fetchQrText(urlStr) {
    // Intenta obtener texto. Muchos servicios (me-qr) devuelven HTML simple con el contenido.
    const res = await fetch(urlStr, { method: "GET" });
    if (!res.ok) throw new Error("No se pudo abrir la URL del QR");
    const ct = res.headers.get("content-type") || "";
    const body = await res.text();
    if (ct.includes("application/json")) return body; // texto JSON
    // Si es HTML, intenta extraer el texto visible de forma simple (fallback: todo el HTML)
    // Heurística: buscar dentro de <pre> o meta tags, si no, devolver todo
    const preMatch = body.match(/<pre[^>]*>([\s\S]*?)<\/pre>/i);
    if (preMatch) return preMatch[1].trim();
    return body.trim();
  }

  extractDocumento(txt) {
    const s = (txt || "").toString().trim();

    // 1) ¿viene como JSON con campos?
    if (s.includes("{")) {
      try {
        const obj = JSON.parse(s);
        const valCed = (obj.cedula || obj["cédula"] || obj.cedula_rd || obj.id || obj.documento || "").toString().replace(/-/g, "").trim();
        const valPas = (obj.pasaporte || obj.passport || obj.doc || "").toString().trim();
        if (/^\d{11}$/.test(valCed)) return { tipo: "cedula", valor: valCed };
        if (this.isPassportCandidate(valPas)) return { tipo: "pasaporte", valor: valPas };
      } catch (_) { /* sigue */ }
    }

    // 2) ¿viene como URL con parámetros?
    if (this.isUrl(s)) {
      try {
        const u = new URL(s);
        const p = u.searchParams;
        const keysCed = ["cedula","cédula","cedula_rd","id","documento","dni","ci"];
        for (const k of keysCed) {
          const v = (p.get(k) || "").replace(/-/g, "").trim();
          if (/^\d{11}$/.test(v)) return { tipo: "cedula", valor: v };
        }
        const keysPas = ["pasaporte","passport","doc"];
        for (const k of keysPas) {
          const v = (p.get(k) || "").trim();
          if (this.isPassportCandidate(v)) return { tipo: "pasaporte", valor: v };
        }
      } catch (_) {}
    }

    // 3) Buscar 11 dígitos (cedula clásica)
    const c11 = s.match(/\b\d{11}\b/);
    if (c11) return { tipo: "cedula", valor: c11[0] };

    // 4) Formato con guiones
    const cGuion = s.match(/\b\d{3}-\d{7}-\d{1}\b/);
    if (cGuion) return { tipo: "cedula", valor: cGuion[0].replace(/-/g, "") };

    // 5) Clave:valor plano
    const kvCed = s.match(/(?:cedula|c[ée]dula|cedula_rd|id|documento|dni|ci)[":=\s]*["']?(\d{3}-?\d{7}-?\d{1}|\d{11})["']?/i);
    if (kvCed) return { tipo: "cedula", valor: kvCed[1].replace(/-/g, "") };

    const kvPas = s.match(/(?:pasaporte|passport|doc)[":=\s]*["']?([A-Za-z0-9-]{6,15})["']?/i);
    if (kvPas && this.isPassportCandidate(kvPas[1])) return { tipo: "pasaporte", valor: kvPas[1].trim() };

    // 6) Delimitados por | ; , \n — tratar primero cédula, si no, pasaporte
    const parts = s.split(/[|;,\n\r]/).map(x => x.trim()).filter(Boolean);
    for (const part of parts) if (/^\d{11}$/.test(part)) return { tipo: "cedula", valor: part };
    for (const part of parts) if (/^\d{3}-\d{7}-\d{1}$/.test(part)) return { tipo: "cedula", valor: part.replace(/-/g, "") };
    for (const part of parts) if (this.isPassportCandidate(part)) return { tipo: "pasaporte", valor: part };

    // 7) Último recurso: última secuencia con dígitos puros (asumir cédula si 8–20 dígitos), si no, alfanum para pasaporte
    const allNums = s.match(/\d+/g);
    if (allNums && allNums.length) {
      const last = allNums[allNums.length - 1];
      if (/^\d{8,20}$/.test(last)) return { tipo: last.length === 11 ? "cedula" : "cedula", valor: last };
    }
    const allTokens = s.split(/[\s|;,\n\r]+/).reverse();
    for (const tok of allTokens) {
      if (this.isPassportCandidate(tok)) return { tipo: "pasaporte", valor: tok };
    }

    return null;
  }

  isPassportCandidate(v) {
    // Heurística: 6–15 chars, alfanumérico, y contenga al menos 1 letra
    if (!v) return false;
    const s = String(v).trim();
    if (!/^[A-Za-z0-9-]{6,15}$/.test(s)) return false;
    return /[A-Za-z]/.test(s);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  // No dependemos ya de window.consultarCedulaEnGoogleSheet, pero si existe, no estorba.
  new QRScanner();
});
