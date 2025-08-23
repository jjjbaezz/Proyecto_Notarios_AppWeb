document.getElementById('btnEnviar').addEventListener('click', async function() {
    const transporte = document.getElementById('transporte-input').value;
    const capacitacion = document.getElementById('capacitacion-input').value;
    const conferencia = document.getElementById('conferencia-input').value;
    const panel = document.getElementById('panel-input').value;
    const cedula = document.getElementById('cedulaInput').value;

     const datosEnviar = { cedula };
    if (transporte && transporte.trim() !== '') datosEnviar.transporte = transporte;
    if (capacitacion && capacitacion.trim() !== '') datosEnviar.capacitacion = capacitacion;
    if (conferencia && conferencia.trim() !== '') datosEnviar.conferencia = conferencia;
    if (panel && panel.trim() !== '') datosEnviar.panel = panel;
  
    if (!cedula) {
        mostrarMensaje('No se encontró la cédula. Consulta primero la persona.', false);
        return;
    }
   const endpoint = 'http://localhost:3000/agregar';

    const res = await fetch(endpoint, {
        method: 'POST',
        body: JSON.stringify(datosEnviar),
        headers: {
            'Content-Type': 'application/json'
        }
    });

    const data = await res.json();
    if (data.result === 'OK') {
        mostrarMensaje('Datos enviados correctamente', true);
    } else {
        mostrarMensaje('Error al enviar datos: ' + (data.error || ''), false);
    }
});

function mostrarMensaje(texto, exito) {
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
        mensajeDiv.style.color = exito ? '#1a3c2b' : '#a94442';
        mensajeDiv.style.background = '#fff';
        mensajeDiv.style.border = exito ? '1px solid #b7e4c7' : '1px solid #f5c6cb';
        mensajeDiv.style.boxShadow = '0 2px 8px rgba(0,0,0,0.07)';
        mensajeDiv.style.transition = 'opacity 0.4s';
        mensajeDiv.style.opacity = '0';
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
    mensajeDiv.textContent = texto;
    mensajeDiv.style.display = 'block';
    setTimeout(() => { mensajeDiv.style.opacity = '1'; }, 10);
    setTimeout(() => {
        mensajeDiv.style.opacity = '0';
        setTimeout(() => { mensajeDiv.style.display = 'none'; }, 400);
    }, 3000);
}

