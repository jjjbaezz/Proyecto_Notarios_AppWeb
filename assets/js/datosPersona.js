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
        if (normalize(key) === target) {
            return obj[key];
        }
    }
    console.warn(`[WARN] No se encontró la columna '${colName}' en el objeto`, obj);
    return '';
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

/* ===== Navegación: Volver ===== */
function _resolveDir() {
    const p = window.location.pathname;
    return p.slice(0, p.lastIndexOf('/') + 1); // carpeta actual con '/'
}
function _goTo(fileName) {
    window.location.href = _resolveDir() + fileName;
}
function handleBackNavigation() {
    // 1) query param ?from=
    const params = new URLSearchParams(window.location.search);
    const from = (params.get('from') || '').toLowerCase();
    if (from === 'scanner') return _goTo('scanner.html');
    if (from === 'cedula')  return _goTo('cedula.html');

    // 2) referrer (mismo origen y páginas esperadas)
    const ref = document.referrer;
    try {
        if (ref) {
            const refURL = new URL(ref);
            if (refURL.origin === window.location.origin) {
                const path = refURL.pathname.toLowerCase();
                if (path.endsWith('/scanner.html') || path.endsWith('/cedula.html')) {
                    window.location.href = ref;
                    return;
                }
            }
        }
    } catch (_) { /* ignorar parse errors */ }

    // 3) historial
    if (window.history.length > 1) {
        window.history.back();
        return;
    }

    // 4) fallback
    _goTo('select.html');
}

window.addEventListener('DOMContentLoaded', function() {
    // ====== Poblar datos ======
    const datos = localStorage.getItem('datosPersona');
    if (!datos) return;
    const persona = JSON.parse(datos);

    // Mapeo de campos del Google Sheet a los IDs de datosPersona.html
    const nombreEl = document.getElementById('nombre-participante');
    if (nombreEl) {
        nombreEl.textContent =
            getValueByColumn(persona, "Nombre Huésped/Guest's name") ||
            getValueByColumn(persona, "Nombre") || '';
    }

    const ocupEl = document.getElementById('Ocupación/Occupancy');
    if (ocupEl) {
        ocupEl.textContent =
            getValueByColumn(persona, "Ocupación/Occupancy") ||
            getValueByColumn(persona, "Ocupación/Occupancy") || '';
    }

    const nochesEl = document.getElementById('Noches/Nights');
    if (nochesEl) {
        nochesEl.textContent =
            getValueByColumn(persona, "Noches/Nights") ||
            getValueByColumn(persona, "Noches/Nights") || '';
    }

    const catEl = document.getElementById('Categoría de habitación/RoomType');
    if (catEl) {
        catEl.textContent =
            getValueByColumn(persona, "Categoría de habitación/RoomType") ||
            getValueByColumn(persona, "Categoría de habitación/RoomType") || '';
    }

    var cedula = getValueByColumn(persona, 'Cedula');
    var cedulaInput = document.getElementById('cedulaInput');
    if (cedulaInput) cedulaInput.value = cedula;

    // Depuración: mostrar el objeto persona completo
    console.log('Objeto persona:', persona);
    const driveLink = getValueByColumn(persona, 'ADJUNTO CEDULAS O PASAPORTE');
    console.log('Link de Drive encontrado:', driveLink);

    // Extraer el fileId del link
    function getFileIdFromDriveLink(link) {
        const match = link ? link.match(/\/d\/([a-zA-Z0-9_-]+)/) : null;
        return match ? match[1] : null;
    }
    const fileId = getFileIdFromDriveLink(driveLink);
    console.log('FileId extraído:', fileId);
    if (fileId) {
        const url = `http://localhost:3000/drive-file/${fileId}`;
        console.log('URL del PDF:', url);
        const iframe = document.getElementById('cedula-pdf');
        if (iframe) iframe.src = url;
        localStorage.setItem('cedulaFileId', fileId);
    }

    // ====== Botón Volver: anchor con href dentro del header (no el logout) ======
    const backLink = document.querySelector('header .btnVolver[href]');
    if (backLink) {
        backLink.addEventListener('click', function (e) {
            e.preventDefault();
            handleBackNavigation();
        });
    }
});

document.getElementById('btnLimpiar').addEventListener('click', function () {
 
    ['transporte', 'conferencia', 'panel'].forEach(target => {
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
    });

    capacitacionesSeleccionadas = [];
    const capSelectedText = document.getElementById('capacitacion-selected');
    if (capSelectedText) {
        capSelectedText.textContent = 'Selecciona capacitación';
        capSelectedText.style.color = '';
        capSelectedText.style.fontWeight = '';
    }
    const capHiddenInput = document.getElementById('capacitacion-input');
    if (capHiddenInput) capHiddenInput.value = '';
    document.querySelectorAll('.option-btn[data-target="capacitacion"]').forEach(btn => btn.classList.remove('selected'));
    const capTrigger = document.querySelector('[data-modal="capacitacion-modal"]');
    if (capTrigger) {
        capTrigger.classList.remove('capacitacion-seleccionada');
        capTrigger.style.borderColor = '#e0e0e0';
        capTrigger.style.backgroundColor = '#fff';
        capTrigger.style.color = '#333';
    }
});
