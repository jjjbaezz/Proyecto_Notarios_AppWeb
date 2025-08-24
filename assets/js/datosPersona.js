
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

window.addEventListener('DOMContentLoaded', function () {
    const datos = localStorage.getItem('datosPersona');
    if (!datos) return;
    const persona = JSON.parse(datos);

    // Mapeo de campos del Google Sheet a los IDs de datosPersona.html
    document.getElementById('nombre-participante').textContent = getValueByColumn(persona, "Nombre Huésped/Guest's name") || getValueByColumn(persona, "Nombre") || '';
    document.getElementById('Ocupación/Occupancy').textContent = getValueByColumn(persona, "Ocupación/Occupancy") || getValueByColumn(persona, "Ocupación/Occupancy") || '';
    document.getElementById('Noches/Nights').textContent = getValueByColumn(persona, "Noches/Nights") || getValueByColumn(persona, "Noches/Nights") || '';
    document.getElementById('Categoría de habitación/RoomType').textContent = getValueByColumn(persona, "Categoría de habitación/RoomType") || getValueByColumn(persona, "Categoría de habitación/RoomType") || '';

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
        // Guardar el fileId en localStorage para otros usos
        localStorage.setItem('cedulaFileId', fileId);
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
