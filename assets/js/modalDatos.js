document.addEventListener("DOMContentLoaded", () => {
    const modalTriggers = document.querySelectorAll(".modal-trigger")
    const modals = document.querySelectorAll(".modal")
    const closeButtons = document.querySelectorAll(".close")
    const optionButtons = document.querySelectorAll(".option-btn")
  
    // Abrir modales
    modalTriggers.forEach((trigger) => {
      trigger.addEventListener("click", function () {
        const modalId = this.getAttribute("data-modal")
        const modal = document.getElementById(modalId)
        modal.classList.add("show")
        document.body.style.overflow = "hidden" // Prevenir scroll del body
      })
    })
  
    // Cerrar modales con botón X
    closeButtons.forEach((button) => {
      button.addEventListener("click", function () {
        const modalId = this.getAttribute("data-modal")
        const modal = document.getElementById(modalId)
        modal.classList.remove("show")
        document.body.style.overflow = "auto"
      })
    })
  
    // Cerrar modales al hacer click fuera
    modals.forEach((modal) => {
      modal.addEventListener("click", function (e) {
        if (e.target === this) {
          this.classList.remove("show")
          document.body.style.overflow = "auto"
        }
      })
    })
  
    // Manejar selección de opciones
    optionButtons.forEach((button) => {
      button.addEventListener("click", function () {
        const value = this.getAttribute("data-value")
        const target = this.getAttribute("data-target")
  
        // Actualizar el texto del botón
        const selectedText = document.getElementById(target + "-selected")
        selectedText.textContent = value
        selectedText.style.color = "#004f84"
        selectedText.style.fontWeight = "600"
  
        // Actualizar el input hidden
        const hiddenInput = document.getElementById(target + "-input")
        hiddenInput.value = value
  
        // Cerrar el modal
        const modal = this.closest(".modal")
        modal.classList.remove("show")
        document.body.style.overflow = "auto"
  
        // Agregar efecto visual al botón trigger
        const trigger = document.querySelector(`[data-modal="${target}-modal"]`)
        trigger.style.borderColor = "#004f84"
        trigger.style.backgroundColor = "#f0f7ff"
      })
    })
  
    // Cerrar modal con tecla Escape
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        modals.forEach((modal) => {
          if (modal.classList.contains("show")) {
            modal.classList.remove("show")
            document.body.style.overflow = "auto"
          }
        })
      }
    })
  })
  