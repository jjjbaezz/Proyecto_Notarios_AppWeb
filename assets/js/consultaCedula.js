const SHEET_ID = '1kZi5HlHqhKre7c8TrEhi2RHhbNzz2sNXStJqGUnrsi4';
const SHEET_NAME = 'HUESPEDES - GUEST';

document.querySelector('.btnConsultar').addEventListener('click', async function (e) {
    e.preventDefault();
    const cedula = document.getElementById('usuario').value.trim();
    if (!cedula) {
        alert('Por favor ingresa una cédula.');
        return;
    }
    // Consulta Google Sheets
    const persona = await window.consultarCedulaEnGoogleSheet(cedula, SHEET_ID, SHEET_NAME);
    if (persona) {
        // Guarda los datos en localStorage para usarlos en datosPersona.html
        localStorage.setItem('datosPersona', JSON.stringify(persona));
        // Redirige a la pantalla de datos
        window.location.href = '../content/datosPersona.html';
    } else {
        errorDiv.textContent = 'No se encontró una persona con esa cédula.';
        errorDiv.style.display = 'block';
    }
});

document.querySelector('.btnOcultarDatos').addEventListener('click', function(){
    document.querySelector('.informacionPersona').style.display = 'none';
});
