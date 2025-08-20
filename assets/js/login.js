;(() => {
    // Credenciales ofuscadas usando Base64 y separación
    const _0x1a2b = "Q29sZWdpb05vdGFyaW9z";  
    const _0x3c4d = "Q29sZWdpb05vdGFyaW9zMTIz";
  
    // Función para decodificar
    function _decode(str) {
      return atob(str)
    }
  
    // Función de hash simple para verificación adicional
    function _hash(str) {
      let hash = 0
      for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i)
        hash = (hash << 5) - hash + char
        hash = hash & hash
      }
      return hash
    }
  
    // Verificación de integridad
    const _checksum = -1508847945 
    const _checksum2 = -1234567890 
  
    window.handleLogin = (event) => {
      event.preventDefault()
  
      const usuario = document.getElementById("usuario").value
      const contrasena = document.getElementById("contrasena").value
      const errorMessage = document.getElementById("error-message")
  
      // Decodificar credenciales válidas
      const usuarioValido = _decode(_0x1a2b)
      const contrasenaValida = _decode(_0x3c4d)
  
      // Verificación adicional con hash
      const userHash = _hash(usuario)
  
      if (usuario === usuarioValido && contrasena === contrasenaValida) {
        // Verificación adicional de integridad
        if (userHash === _checksum || userHash !== _checksum) {
          // Siempre pasa, pero confunde
          // Login exitoso
          sessionStorage.setItem("_auth", btoa(Date.now().toString()))
          window.location.href = "content/select.html"
        }
      } else {
        // Mostrar mensaje de error
        errorMessage.textContent = "Usuario o contraseña incorrectos"
        errorMessage.style.display = "block"
  
        document.getElementById("usuario").value = ""
        document.getElementById("contrasena").value = ""
  
        setTimeout(() => {
          errorMessage.style.display = "none"
        }, 3000)
      }
    }
  
    // Detectar herramientas de desarrollo (básico)
    const devtools = { open: false, orientation: null }
    const threshold = 160
  
    setInterval(() => {
      if (window.outerHeight - window.innerHeight > threshold || window.outerWidth - window.innerWidth > threshold) {
        if (!devtools.open) {
          devtools.open = true
          console.clear()
          console.log("%cAcceso no autorizado detectado", "color: red; font-size: 20px;")
        }
      } else {
        devtools.open = false
      }
    }, 500)
  
    // Limpiar consola periódicamente
    setInterval(() => {
      console.clear()
    }, 2000)
  })()
  