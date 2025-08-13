const SHEET_ID = '1kZi5HlHqhKre7c8TrEhi2RHhbNzz2sNXStJqGUnrsi4';
const SHEET_NAME = 'HUESPEDES - GUEST';

document.querySelector('.btnConsultar').addEventListener('click', async function () {
    const cedula = document.getElementById('inputCedula').value.trim();
    const infoDiv = document.querySelector('.informacionPersona');
    const errorDiv = document.getElementById('mensajeError');
    if (!cedula) {
        errorDiv.textContent = 'Por favor ingresa una cédula.';
        errorDiv.style.display = 'block';
        infoDiv.style.display = 'none';
        return;
    }
    errorDiv.style.display = 'none';
    infoDiv.style.display = 'none';
    // Consulta Google Sheets
    const persona = await window.consultarCedulaEnGoogleSheet(cedula, SHEET_ID, SHEET_NAME);
    if (persona) {
        // Función para buscar el valor ignorando espacios en el nombre de la columna
        function getValueByColumn(obj, colName) {
            for (const key in obj) {
                if (key.replace(/\s+/g, '').toLowerCase() === colName.replace(/\s+/g, '').toLowerCase()) {
                    return obj[key];
                }
            }
            return '';
        }

        document.getElementById('nombreHuesped').textContent = getValueByColumn(persona, "Nombre Huésped/Guest's name");
        document.getElementById('noches').textContent = getValueByColumn(persona, "Noches/Nights");

        // Formatear fechas tipo Date(2025,8,12) a dd/mm/yy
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

        const checkinRaw = getValueByColumn(persona, "Check-in");
        const checkoutRaw = getValueByColumn(persona, "Check- out");
        document.getElementById('checkin').textContent = formatGoogleDate(checkinRaw);
        document.getElementById('checkout').textContent = formatGoogleDate(checkoutRaw);
        document.getElementById('ocupacion').textContent = getValueByColumn(persona, "Ocupación/Occupancy");
        infoDiv.style.display = 'flex';
    } else {
        errorDiv.textContent = 'No se encontró una persona con esa cédula.';
        errorDiv.style.display = 'block';
    }
});

document.querySelector('.btnOcultarDatos').addEventListener('click', function(){
    document.querySelector('.informacionPersona').style.display = 'none';
});
