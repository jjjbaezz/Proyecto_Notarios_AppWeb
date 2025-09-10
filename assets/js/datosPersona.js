function getValueByColumn(obj, colName) {
  function normalize(str) {
    return String(str)
      .replace(/\s+/g, '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }
  const target = normalize(colName);
  for (const key in obj) {
    if (normalize(key) === target) return obj[key];
  }
  return '';
}

function toTitleCase(str) {
  return String(str)
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

function formatGoogleDate(str) {
  const match = str && str.match(/Date\((\d+),(\d+),(\d+)\)/);
  if (match) {
    const day = match[3].padStart(2, '0');
    const month = (parseInt(match[2], 10) + 1).toString().padStart(2, '0');
    const year = match[1].slice(-2);
    return `${day}/${month}/${year}`;
  }
  return str || '';
}

// --- Utilidades de error locales ---
const _normErr = (e) => (e instanceof Error ? e : new Error(String(e)));
const _logErr = (scope, e, extra = {}) => {
  try { console.error(`[datosPersona] ${scope}:`, _normErr(e), extra); } catch { }
};

// ===== Navegación: Volver =====
function _resolveDir() {
  try {
    const p = window.location.pathname;
    return p.slice(0, p.lastIndexOf('/') + 1);
  } catch (e) {
    _logErr('_resolveDir', e);
    return './';
  }
}
function _goTo(fileName) {
  try { window.location.href = _resolveDir() + fileName; }
  catch (e) { _logErr('_goTo', e, { fileName }); }
}

function handleBackNavigation() {
  try {
    const params = new URLSearchParams(window.location.search);
    const from = (params.get('from') || '').toLowerCase();
    if (from === 'scanner') return _goTo('scanner.html');
    if (from === 'cedula') return _goTo('cedula.html');

    const ref = document.referrer;
    if (ref) {
      try {
        const refURL = new URL(ref);
        if (refURL.origin === window.location.origin) {
          const path = refURL.pathname.toLowerCase();
          if (path.endsWith('/scanner.html') || path.endsWith('/cedula.html')) {
            window.location.href = ref;
            return;
          }
        }
      } catch (err) {
        _logErr('handleBackNavigation:parseRef', err, { ref });
      }
    }

    if (window.history.length > 1) {
      window.history.back();
      return;
    }

    _goTo('select.html');
  } catch (e) {
    _logErr('handleBackNavigation', e);
    _goTo('select.html');
  }
}

window.addEventListener('DOMContentLoaded', function () {
  try {
    let datos = null;
    try { datos = localStorage.getItem('datosPersona'); }
    catch (e) { _logErr('DOMContentLoaded:getItem(datosPersona)', e); }

    if (!datos) return;

    let persona = null;
    try { persona = JSON.parse(datos); }
    catch (e) { _logErr('DOMContentLoaded:JSON.parse(datosPersona)', e); return; }

    const nombreEl = document.getElementById('nombre-participante');
    if (nombreEl) {
      try {
        nombreEl.textContent =
          getValueByColumn(persona, "Nombre Huésped/Guest's name") ||
          getValueByColumn(persona, "Nombre") || '';
          nombreEl.textContent = toTitleCase(nombreEl.textContent);
      } catch (e) { _logErr('set nombre-participante', e); }
    }

    const ocupEl = document.getElementById('Ocupación/Occupancy');
    if (ocupEl) {
      try {
        ocupEl.textContent =
          getValueByColumn(persona, "Ocupación/Occupancy") ||
          getValueByColumn(persona, "Ocupación") || '';
          ocupEl.textContent = toTitleCase(ocupEl.textContent);
      } catch (e) { _logErr('set Ocupación/Occupancy', e); }
    }

    const nochesEl = document.getElementById('Noches/Nights');
    if (nochesEl) {
      try {
        nochesEl.textContent =
          getValueByColumn(persona, "Noches/Nights") ||
          getValueByColumn(persona, "Noches") || '';
          nochesEl.textContent = toTitleCase(nochesEl.textContent);
      } catch (e) { _logErr('set Noches/Nights', e); }
    }

    const sharingEl = document.getElementById('sharing-acompanantes');
    if (sharingEl) {
      try {
        sharingEl.textContent =
          getValueByColumn(persona, "Sharing // Acompañantes") ||
          getValueByColumn(persona, "Sharing") || '';
          sharingEl.textContent = toTitleCase(sharingEl.textContent);
      } catch (e) { _logErr('set Sharing // Acompañantes', e); }
    }

    const catEl = document.getElementById('Categoría de habitación/RoomType');
    if (catEl) {
      try {
        catEl.textContent =
          getValueByColumn(persona, "Categoría de habitación/RoomType") ||
          getValueByColumn(persona, "Categoría de habitación") || '';
          catEl.textContent = toTitleCase(catEl.textContent);
      } catch (e) { _logErr('set RoomType', e); }
    }

    const TeleEl = document.getElementById('telefono-participante');
    if (TeleEl) {
      try {
        TeleEl.textContent =
          getValueByColumn(persona, "Número de Telefono / Guest phone") ||
          getValueByColumn(persona, "Número de Telefono") || '';
          TeleEl.textContent = toTitleCase(TeleEl.textContent);
      } catch (e) { _logErr('set Telefono', e); }
    }

    const CategoriaEl = document.getElementById('categoria-participante');
    if (CategoriaEl) {
      try {
        CategoriaEl.textContent =
          getValueByColumn(persona, "CATEGORIA PP") ||
          getValueByColumn(persona, "Categoría") || '';
          CategoriaEl.textContent = toTitleCase(CategoriaEl.textContent);
      } catch (e) { _logErr('set Categoria PP', e); }
    }

    const NumHabEl = document.getElementById('Numero-Habitacion');
    if (NumHabEl) {
      try {
        NumHabEl.textContent =
          getValueByColumn(persona, "Numero de Habitacion") ||
          getValueByColumn(persona, "Numero de Habitacion") || '';
          NumHabEl.textContent = toTitleCase(NumHabEl.textContent);
      } catch (e) { _logErr('set Numero de Habitacion', e); }
    }

    let cedula = '';
    try { cedula = getValueByColumn(persona, 'Cedula'); }
    catch (e) { _logErr('get Cedula', e); }
    try {
      const cedulaInput = document.getElementById('cedulaInput');
      if (cedulaInput) cedulaInput.value = cedula;
    } catch (e) { _logErr('set cedulaInput', e); }

    let driveLink = '';
    try { driveLink = getValueByColumn(persona, 'ADJUNTO CEDULAS O PASAPORTE'); }
    catch (e) { _logErr('get driveLink', e); }

    function getFileIdFromDriveLink(link) {
      try {
        const match = link ? link.match(/\/d\/([a-zA-Z0-9_-]+)/) : null;
        return match ? match[1] : null;
      } catch (e) { _logErr('getFileIdFromDriveLink', e, { link }); return null; }
    }

    const fileId = getFileIdFromDriveLink(driveLink);
    if (fileId) {
      try {

        const viewerUrl =
          `${CONFIG.API_BASE}/pdfjs/web/viewer.html?file=` +
          encodeURIComponent(`${CONFIG.API_BASE}/pdf/${fileId}`);

        const iframe = document.getElementById('cedula-pdf');
        if (iframe) iframe.src = viewerUrl;


      } catch (e) { _logErr('set iframe src', e, { fileId }); }

      try { localStorage.setItem('cedulaFileId', fileId); }
      catch (e) { _logErr('setItem(cedulaFileId)', e, { fileId }); }
    }

    const backLink = document.querySelector('header .btnVolver[href]');
    if (backLink) {
      try {
        backLink.addEventListener('click', function (e) {
          try { e.preventDefault(); handleBackNavigation(); }
          catch (err) { _logErr('btnVolver:handler', err); }
        }, { passive: false });
      } catch (e) { _logErr('btnVolver:addEventListener', e); }
    }
  } catch (e) {
    _logErr('DOMContentLoaded:root', e);
  }
});

(function initBtnLimpiar() {
  try {
    const btnLimpiar = document.getElementById('btnLimpiar');
    if (!btnLimpiar) return;
    btnLimpiar.addEventListener('click', function () {
      try {
        ['transporte', 'conferencia', 'panel'].forEach(target => {
          try {
            const selectedText = document.getElementById(target + '-selected');
            if (selectedText) {
              selectedText.textContent = 'Selecciona ' + target;
              selectedText.style.color = '';
              selectedText.style.fontWeight = '';
            }
            const hiddenInput = document.getElementById(target + '-input');
            if (hiddenInput) hiddenInput.value = '';
            const trigger = document.querySelector(`[data-modal="${target}-modal"]`);
            if (trigger) {
              trigger.classList.remove('capacitacion-seleccionada');
              trigger.style.borderColor = '#e0e0e0';
              trigger.style.backgroundColor = '#fff';
              trigger.style.color = '#333';
            }
          } catch (err) {
            _logErr('btnLimpiar:loopTarget', err, { target });
          }
        });

        window.capacitacionesSeleccionadas = [];
        window.horasSeleccionadas = [];

        const capSelectedText = document.getElementById('capacitacion-selected');
        if (capSelectedText) {
          capSelectedText.textContent = 'Selecciona capacitación';
          capSelectedText.style.color = '';
          capSelectedText.style.fontWeight = '';
        }

        const capHiddenInput = document.getElementById('capacitacion-input');
        if (capHiddenInput) capHiddenInput.value = '';

        document
          .querySelectorAll('.option-btn[data-target="capacitacion"]')
          .forEach(btn => {
            try { btn.classList.remove('selected'); }
            catch (err) { _logErr('btnLimpiar:removeSelected', err); }
          });

        const capTrigger = document.querySelector('[data-modal="capacitacion-modal"]');
        if (capTrigger) {
          capTrigger.classList.remove('capacitacion-seleccionada');
          capTrigger.style.borderColor = '#e0e0e0';
          capTrigger.style.backgroundColor = '#fff';
          capTrigger.style.color = '#333';
        }
      } catch (err) {
        _logErr('btnLimpiar:handler', err);
      }
    });
  } catch (e) {
    _logErr('initBtnLimpiar', e);
  }
})();
