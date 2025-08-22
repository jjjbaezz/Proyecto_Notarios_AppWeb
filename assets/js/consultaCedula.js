const SHEET_ID = '1kZi5HlHqhKre7c8TrEhi2RHhbNzz2sNXStJqGUnrsi4';
const SHEET_NAME = 'HUESPEDES - GUEST';

document.querySelector('.btnConsultar').addEventListener('click', async function (e) {
    e.preventDefault();
    const cedula = document.getElementById('usuario').value.trim();
        if (!cedula) {
            mostrarMensaje('Por favor ingresa una cédula.', false);
            return;
        }
    // Consulta Google Sheets
    const persona = await window.consultarCedulaEnGoogleSheet(cedula, SHEET_ID, SHEET_NAME);
    if (persona) {
        // Guarda los datos en localStorage para usarlos en datosPersona.html
        localStorage.setItem('datosPersona', JSON.stringify(persona));
            // Mostrar PDF de Drive si existe
            const driveLink = persona['ADJUNTO CEDULAS O PASAPORTE'];
            console.log('Link de Drive:', driveLink);
            const fileId = getFileIdFromDriveLink(driveLink);
            console.log('FileId extraído:', fileId);
            if (fileId) {
                const url = `http://localhost:3000/drive-file/${fileId}`;
                console.log('URL del PDF:', url);
                // Si estás en la misma página, muestra el PDF
                const iframe = document.getElementById('cedula-pdf');
                if (iframe) iframe.src = url;
                // Si navegas a otra página, guarda el fileId en localStorage
                localStorage.setItem('cedulaFileId', fileId);
            }
        // Redirige a la pantalla de datos
        window.location.href = '../content/datosPersona.html';
    } else {
            mostrarMensaje('No se encontró una persona con esa cédula.', false);
    }
});
    // Extrae el fileId de un link de Google Drive
    function getFileIdFromDriveLink(link) {
        const match = link ? link.match(/\/d\/([a-zA-Z0-9_-]+)/) : null;
        return match ? match[1] : null;
    }

    function mostrarMensaje(texto, exito) {
        let mensajeDiv = document.getElementById('mensajeEnvio');
        if (!mensajeDiv) {
            mensajeDiv = document.createElement('div');
            mensajeDiv.id = 'mensajeEnvio';
            mensajeDiv.style.margin = '24px auto';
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
            
            const footer = document.querySelector('footer');
            if (footer) {
                footer.parentNode.insertBefore(mensajeDiv, footer);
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
        }, 3000);
    }
document.querySelector('.btnOcultarDatos').addEventListener('click', function(){
    document.querySelector('.informacionPersona').style.display = 'none';
});
