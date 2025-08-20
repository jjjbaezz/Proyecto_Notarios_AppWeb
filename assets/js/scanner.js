// === Config Google Sheet (tus mismos valores) ===
const SHEET_ID = "1kZi5HlHqhKre7c8TrEhi2RHhbNzz2sNXStJqGUnrsi4"
const SHEET_NAME = "HUESPEDES - GUEST"

// Asegura disponibilidad de jsQR global
const jsqrFn = window.jsQR

class QRScanner {
  constructor() {
    // Elementos UI
    this.video = document.getElementById("video")
    this.canvas = document.getElementById("canvas")
    this.ctx = this.canvas.getContext("2d")
    this.startBtn = document.getElementById("startBtn")
    this.stopBtn = document.getElementById("stopBtn")
    this.resultado = document.getElementById("resultado")
    this.error = document.getElementById("error")
    this.loading = document.getElementById("loading")

    // Estado
    this.stream = null
    this.scanning = false
    this.animationId = null
    this._hasRedirected = false // evita dobles redirecciones

    this.initEventListeners()
  }

  initEventListeners() {
    this.startBtn.addEventListener("click", () => this.startCamera())
    this.stopBtn.addEventListener("click", () => this.stopCamera())
  }

  show(el, msg = null) {
    if (msg !== null) el.textContent = msg
    el.style.display = "block"
  }
  hide(el) {
    el.style.display = "none"
  }
  clearMessages() {
    this.hide(this.resultado)
    this.hide(this.error)
    this.hide(this.loading)
  }

  async startCamera() {
    try {
      if (!jsqrFn) {
        this.show(this.error, "No se pudo cargar jsQR desde el CDN.")
        return
      }
      this.clearMessages()
      this.startBtn.disabled = true
      this.startBtn.textContent = "Iniciando..."
      this.show(this.loading, "Solicitando acceso a la cámara...")

      const constraints = {
        video: {
          facingMode: { ideal: "environment" }, // cámara trasera
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      }

      this.stream = await navigator.mediaDevices.getUserMedia(constraints)
      this.video.srcObject = this.stream

      await new Promise((resolve) => {
        this.video.onloadedmetadata = () => {
          // Ajusta canvas al feed real del video
          this.canvas.width = this.video.videoWidth || 640
          this.canvas.height = this.video.videoHeight || 480
          resolve()
        }
      })

      // iOS/Safari a veces requiere play() explícito
      try {
        await this.video.play()
      } catch (_) {}

      this.scanning = true
      this._hasRedirected = false
      this.startBtn.style.display = "none"
      this.stopBtn.style.display = "inline-block"
      this.hide(this.loading)

      this.scanLoop()
    } catch (err) {
      console.error("Error al acceder a la cámara:", err)
      this.show(this.error, "Error al acceder a la cámara. Verifica permisos y que estés en HTTPS.")
      this.startBtn.disabled = false
      this.startBtn.textContent = "Iniciar Cámara"
      this.hide(this.loading)
    }
  }

  stopCamera() {
    this.scanning = false
    if (this.animationId) cancelAnimationFrame(this.animationId)

    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop())
      this.stream = null
    }

    this.video.srcObject = null
    this.startBtn.style.display = "inline-block"
    this.stopBtn.style.display = "none"
    this.startBtn.disabled = false
    this.startBtn.textContent = "Iniciar Cámara"
    this.clearMessages()
  }

  scanLoop() {
    if (!this.scanning) return

    if (this.video.readyState === this.video.HAVE_ENOUGH_DATA) {
      // Dibuja frame
      this.ctx.drawImage(this.video, 0, 0, this.canvas.width, this.canvas.height)
      const imageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height)

      // Detecta QR
      const code = jsqrFn(imageData.data, imageData.width, imageData.height)
      if (code && code.data) {
        // Opcional: dibujar recuadro del QR
        this.drawFoundBox(code.location)
        // Procesa contenido
        this.processQRCode(code.data)
        return // Detiene el loop; processQRCode decide continuar o no
      }
    }

    this.animationId = requestAnimationFrame(() => this.scanLoop())
  }

  drawFoundBox(location) {
    try {
      const { topLeftCorner, topRightCorner, bottomRightCorner, bottomLeftCorner } = location
      this.ctx.beginPath()
      this.ctx.moveTo(topLeftCorner.x, topLeftCorner.y)
      this.ctx.lineTo(topRightCorner.x, topRightCorner.y)
      this.ctx.lineTo(bottomRightCorner.x, bottomRightCorner.y)
      this.ctx.lineTo(bottomLeftCorner.x, bottomLeftCorner.y)
      this.ctx.closePath()
      this.ctx.lineWidth = 4
      this.ctx.strokeStyle = "rgba(0,255,0,0.8)"
      this.ctx.stroke()
    } catch (_) {
      // si falla, no bloquea la lectura
    }
  }

  async processQRCode(rawData) {
    if (this._hasRedirected) return // ya atendido

    this.stopCamera()
    this.show(this.loading, "Procesando QR y buscando en base de datos...")

    try {
      // 1) Intenta decodificar si viene en base64 “encriptado” (caso común)
      let qrData = rawData
      if (this.looksLikeBase64(rawData)) {
        try {
          qrData = atob(rawData)
        } catch (_) {
          /* si falla, seguimos con rawData */
        }
      }

      // 2) Extrae la cédula (formato flexible)
      const cedula = this.extractCedulaFromQR(qrData)

      if (!cedula) {
        this.hide(this.loading)
        this.show(this.error, "No se pudo extraer la cédula del QR. Verifica que sea un QR válido.")
        return
      }

      // 3) Consulta al Sheet con tu función ya existente
      const persona = await window.consultarCedulaEnGoogleSheet(cedula, SHEET_ID, SHEET_NAME)

      this.hide(this.loading)

      if (persona) {
        localStorage.setItem("datosPersona", JSON.stringify(persona))
        this.show(this.resultado, "¡Persona encontrada! Redirigiendo...")
        this._hasRedirected = true

        // (opcional) vibración corta en móviles
        if (navigator.vibrate) navigator.vibrate(80)

        setTimeout(() => {
          window.location.href = "../content/datosPersona.html"
        }, 1200)
      } else {
        this.show(this.error, `No se encontró una persona con la cédula: ${cedula}`)
      }
    } catch (error) {
      console.error("Error procesando el QR:", error)
      this.hide(this.loading)
      this.show(this.error, "Error al procesar el código QR. Inténtalo nuevamente.")
    }
  }

  looksLikeBase64(str) {
    // heurística simple: base64 suele ser largo, sin espacios y con = opcional al final
    if (!str || /\s/.test(str)) return false
    // evitar falsas positivas de URLs cortas, etc.
    if (str.length < 16) return false
    // caracteres válidos base64
    return /^[A-Za-z0-9+/=]+$/.test(str)
  }

  extractCedulaFromQR(qrData) {
    try {
      const txt = (qrData || "").toString().trim();
  
      // 1) 11 dígitos directos (cédula RD)
      const direct = txt.match(/\b\d{11}\b/);
      if (direct) return direct[0];
  
      // 2) Con guiones XXX-XXXXXXX-X
      const guiones = txt.match(/\b\d{3}-\d{7}-\d{1}\b/);
      if (guiones) return guiones[0].replace(/-/g, "");
  
      // 3) JSON u otros formatos estructurados
      if (txt.includes("{")) {
        try {
          const obj = JSON.parse(txt);
          const c = (obj.cedula || obj.id || obj.documento || "").toString();
          if (c) return c.replace(/-/g, "");
        } catch (_) {}
      }
  
      // 4) Clave:valor (cedula/id/documento) — acepta 1..20 dígitos
      const kv = txt.match(/(?:cedula|c[ée]dula|id|documento)[":=\s]*["']?(\d{3}-?\d{7}-?\d{1}|\d{1,20})["']?/i);
      if (kv) return kv[1].replace(/-/g, "");
  
      // 5) Campos delimitados | ; , o saltos — acepta 1..20 dígitos
      const parts = txt.split(/[|;,\n\r]/);
      for (const p of parts) {
        const s = p.trim();
        if (/^\d{11}$/.test(s)) return s;
        if (/^\d{3}-\d{7}-\d{1}$/.test(s)) return s.replace(/-/g, "");
        if (/^\d{1,20}$/.test(s)) return s;
      }
  
      // 6) Último recurso: primera secuencia numérica (cualquier longitud 1+)
      const any = txt.match(/\d+/);
      if (any) return any[0];
  
      return null;
    } catch (e) {
      console.error("extractCedulaFromQR error:", e);
      return null;
    }
  }
}  

document.addEventListener("DOMContentLoaded", () => {
  // Seguridad: verificar que la función global para consultar esté disponible
  if (typeof window.consultarCedulaEnGoogleSheet !== "function") {
    console.error("consultarCedulaEnGoogleSheet no está disponible. Asegúrate de cargar app.js antes del scanner.")
  }
  new QRScanner()
})
