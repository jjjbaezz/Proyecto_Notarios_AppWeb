document.addEventListener("DOMContentLoaded", () => {
  const modalTriggers = document.querySelectorAll(".modal-trigger");
  const modals = document.querySelectorAll(".modal");
  const closeButtons = document.querySelectorAll(".close");
  const optionButtons = document.querySelectorAll(".option-btn");

  window.capacitacionesSeleccionadas = [];
  const maxCapacitaciones = 5;
  window.horasSeleccionadas = [];

  optionButtons.forEach((button) => {
    button.addEventListener("click", function () {
      const value = this.getAttribute("data-value");
      const target = this.getAttribute("data-target");
      const hora = button.getAttribute("data-hora");

      if (target === "capacitacion") {
        if (window.capacitacionesSeleccionadas.includes(value)) {
          window.capacitacionesSeleccionadas = window.capacitacionesSeleccionadas.filter(v => v !== value);
          horasSeleccionadas = horasSeleccionadas.filter(h => h !== hora);
          this.classList.remove("selected");
        } else {
          // Validaciónes antes de agregar
          if (window.capacitacionesSeleccionadas.length >= maxCapacitaciones) {
            mostrarMensajeCapacitacion("Solo puedes seleccionar hasta 5 capacitaciones.");
            return;
          }
          if (horasSeleccionadas.includes(hora)) {
            mostrarMensajeCapacitacion("No puedes seleccionar dos capacitaciones a la misma hora.");
            return;
          }

          if (window.capacitacionesSeleccionadas.some(v => v.trim().toLowerCase() === value.trim().toLowerCase())) {
            mostrarMensajeCapacitacion("No puedes seleccionar la misma capacitación más de una vez.");
            return;
          }

          window.capacitacionesSeleccionadas.push(value);
          window.horasSeleccionadas.push(hora);
          this.classList.add("selected");
        }
        // Actualizar el texto del botón principal
        const selectedText = document.getElementById(target + "-selected");
        selectedText.innerHTML = window.capacitacionesSeleccionadas.length > 0
          ? window.capacitacionesSeleccionadas.map(cap => `<div class="cap-item">${cap}</div>`).join("")
          : "Selecciona capacitación";
        selectedText.style.color = "#004f84";
        selectedText.style.fontWeight = "600";
        // Actualizar el input hidden
        const hiddenInput = document.getElementById(target + "-input");
        hiddenInput.value = window.capacitacionesSeleccionadas.join("\n\n");
      } else {
        // Selección simple para otros modales
        const selectedText = document.getElementById(target + "-selected");
        selectedText.textContent = value;
        selectedText.style.color = "#004f84";
        selectedText.style.fontWeight = "600";
        const hiddenInput = document.getElementById(target + "-input");
        hiddenInput.value = value;

        // Cerrar el modal
        const modal = this.closest(".modal");
        modal.classList.remove("show");
        document.body.style.overflow = "auto";

        // Agregar efecto visual al botón trigger
        const trigger = document.querySelector(`[data-modal="${target}-modal"]`);
        if (trigger) {
          trigger.style.borderColor = "#004f84";
          trigger.style.backgroundColor = "#f0f7ff";
        }
      }
    });
  });

  // Abrir modales
  modalTriggers.forEach((trigger) => {
    trigger.addEventListener("click", function () {
      const modalId = this.getAttribute("data-modal");
      const modal = document.getElementById(modalId);
      modal.classList.add("show");
      document.body.style.overflow = "hidden";
    });
  });

  // Cerrar modales con botón X
  closeButtons.forEach((button) => {
    button.addEventListener("click", function () {
      const modalId = this.getAttribute("data-modal");
      const modal = document.getElementById(modalId);
      modal.classList.remove("show");
      document.body.style.overflow = "auto";
    });
  });

  // Cerrar modales al hacer click fuera
  modals.forEach((modal) => {
    modal.addEventListener("click", function (e) {
      if (e.target === this) {
        this.classList.remove("show");
        document.body.style.overflow = "auto";
      }
    });
  });

  // Cerrar modal con tecla Escape
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      modals.forEach((modal) => {
        if (modal.classList.contains("show")) {
          modal.classList.remove("show");
          document.body.style.overflow = "auto";
        }
      });
    }
  });
});

function mostrarMensajeCapacitacion(texto) {
  let mensajeDiv = document.getElementById('mensajeCapacitacion');
  if (!mensajeDiv) {
    mensajeDiv = document.createElement('div');
    mensajeDiv.id = 'mensajeCapacitacion';
    mensajeDiv.style.margin = '12px auto 24px auto';
    mensajeDiv.style.padding = '10px 18px';
    mensajeDiv.style.borderRadius = '8px';
    mensajeDiv.style.textAlign = 'center';
    mensajeDiv.style.fontWeight = '500';
    mensajeDiv.style.fontSize = '1rem';
    mensajeDiv.style.fontFamily = 'Segoe UI, Arial, sans-serif';
    mensajeDiv.style.color = '#a94442';
    mensajeDiv.style.background = '#fff';
    mensajeDiv.style.border = '1px solid #f5c6cb';
    mensajeDiv.style.boxShadow = '0 2px 8px rgba(0,0,0,0.07)';
    mensajeDiv.style.transition = 'opacity 0.4s';
    mensajeDiv.style.opacity = '0';
    mensajeDiv.style.maxWidth = '320px';
    mensajeDiv.style.position = 'relative';
    mensajeDiv.style.zIndex = '10';

    // Inserta el mensaje dentro del modal de capacitación
    const modalBody = document.querySelector('#capacitacion-modal .modal-body');
    if (modalBody) {
      modalBody.insertBefore(mensajeDiv, modalBody.firstChild);
    } else {
      document.body.appendChild(mensajeDiv);
    }
  }
  mensajeDiv.textContent = texto;
  mensajeDiv.style.display = 'block';
  setTimeout(() => { mensajeDiv.style.opacity = '1'; }, 10);
  setTimeout(() => {
    mensajeDiv.style.opacity = '0';
    setTimeout(() => { mensajeDiv.style.display = 'none'; }, 400);
  }, 2500);
}

