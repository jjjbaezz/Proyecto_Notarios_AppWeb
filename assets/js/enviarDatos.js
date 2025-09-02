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

function mostrarMensajeError(texto) {
    mostrarMensajePersonalizado(texto, '#a94442', '#fff', '1px solid #f5c6cb');
}

function mostrarMensajeSuccess(texto) {
    mostrarMensajePersonalizado(texto, '#1a3c2b', '#fff', '1px solid #b7e4c7');
}


function mostrarMensajePersonalizado(texto, color, bg, border) {
    let mensajeDiv = document.getElementById('mensajeEnvio');
    if (!mensajeDiv) {
        mensajeDiv = document.createElement('div');
        mensajeDiv.id = 'mensajeEnvio';
        mensajeDiv.style.margin = '0 auto 24px auto';
        mensajeDiv.style.padding = '12px 24px';
        mensajeDiv.style.borderRadius = '8px';
        mensajeDiv.style.textAlign = 'center';
        mensajeDiv.style.fontWeight = '500';
        mensajeDiv.style.fontSize = '1rem';
        mensajeDiv.style.fontFamily = 'Segoe UI, Arial, sans-serif';
        mensajeDiv.style.maxWidth = '320px';
        mensajeDiv.style.position = 'relative';
        mensajeDiv.style.zIndex = '10';

        const tarjeta = document.querySelector('.tarjeta-participante');
        if (tarjeta && tarjeta.parentNode) {
            tarjeta.parentNode.insertBefore(mensajeDiv, tarjeta);
        } else {
            document.body.insertBefore(mensajeDiv, document.body.firstChild);
        }
    }
    mensajeDiv.style.color = color;
    mensajeDiv.style.background = bg;
    mensajeDiv.style.border = border;
    mensajeDiv.style.boxShadow = '0 2px 8px rgba(0,0,0,0.07)';
    mensajeDiv.style.transition = 'opacity 0.4s';
    mensajeDiv.style.opacity = '0';
    mensajeDiv.textContent = texto;
    mensajeDiv.style.display = 'block';
    setTimeout(() => { mensajeDiv.style.opacity = '1'; }, 10);
    setTimeout(() => {
        mensajeDiv.style.opacity = '0';
        setTimeout(() => { mensajeDiv.style.display = 'none'; }, 400);
    }, 3000);
}
