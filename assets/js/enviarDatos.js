document.getElementById('btnEnviar').addEventListener('click', async function () {
    const transporte = document.getElementById('transporte-input').value.trim();
    const capacitacion = document.getElementById('capacitacion-input').value.trim();
    const conferencia = document.getElementById('conferencia-input').value.trim();
    const panel = document.getElementById('panel-input').value.trim();
    const cedula = document.getElementById('cedulaInput').value.trim();

    if (!cedula) {
        mostrarMensajeError('No se encontró la cédula. Consulta primero la persona.');
        return;
    }

    function getUserCookie() {
        const match = document.cookie.match(/(^|;) ?usuario=([^;]*)(;|$)/);
        return match ? decodeURIComponent(match[2]) : null;
    }
    const usuario = getUserCookie();

    if (usuario === "Invitado") {
        mostrarMensajeError('El usuario Invitado no tiene permisos para enviar datos.');
        return;
    }

    const datosEnviar = { cedula, usuario };
    const campos = { transporte, capacitacion, conferencia, panel };
    let seleccionado = false;
    for (const [key, value] of Object.entries(campos)) {
        if (value) {
            datosEnviar[key] = value;
            seleccionado = true;
        }
    }

    if (!seleccionado) {
        mostrarMensajeError('Debes seleccionar al menos una opción antes de enviar.');
        return;
    }

    const endpoint = `${CONFIG.API_BASE}/agregar`;
    const res = await fetch(endpoint, {
        method: 'POST',
        body: JSON.stringify(datosEnviar),
        headers: {
            'Content-Type': 'application/json'
        }
    });

    const data = await res.json();
    if (data.result === 'OK') {
        mostrarMensajeSuccess('Datos enviados correctamente');
    } else {
        mostrarMensajeError('Error al enviar datos: ' + (data.error || ''));
    }
});