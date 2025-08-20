
function getValueByColumn(obj, colName) {
    for (const key in obj) {
        if (key.replace(/\s+/g, '').toLowerCase() === colName.replace(/\s+/g, '').toLowerCase()) {
            return obj[key];
        }
    }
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

window.addEventListener('DOMContentLoaded', function() {
    const datos = localStorage.getItem('datosPersona');
    if (!datos) return;
    const persona = JSON.parse(datos);

    // Mapeo de campos del Google Sheet a los IDs de datosPersona.html
    document.getElementById('Nombre').textContent = getValueByColumn(persona, "Nombre Huésped/Guest's name") || getValueByColumn(persona, "Nombre") || '';
    document.getElementById('Ocupación/Occupancy').textContent = getValueByColumn(persona, "Ocupación/Occupancy") || getValueByColumn(persona, "Ocupación/Occupancy") || '';
    document.getElementById('Noches/Nights').textContent = getValueByColumn(persona, "Noches/Nights") || getValueByColumn(persona, "Noches/Nights") || '';
    document.getElementById('Categoría de habitación/RoomType').textContent = getValueByColumn(persona, "Categoría de habitación/RoomType") || getValueByColumn(persona, "Categoría de habitación/RoomType") || '';

    var cedula = getValueByColumn(persona, 'Cedula');
    var cedulaInput = document.getElementById('cedulaInput');
    if (cedulaInput) cedulaInput.value = cedula;
});
