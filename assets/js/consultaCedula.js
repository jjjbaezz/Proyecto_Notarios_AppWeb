
//Consulta de cedula al backend
async function consultarDocumentoBackend(cedula) {
  try {
    const response = await fetch('http://localhost:3000/consultar-documento', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cedula })
    });
    const data = await response.json();
    const mensajeError = 'El documento ingresado no existe o no es válido. Por favor verifique e intente nuevamente.';

    if (data.result === 'OK') {
      localStorage.setItem('datosPersona', JSON.stringify(data.datos));
      window.location.href = '../content/datosPersona.html';
    } else {
      mostrarMensaje(data.error || mensajeError, false);
    }

  } catch (err) {
    console.error('Error consultando documento:', err);
    mostrarMensaje(mensajeError, false);
  }

    window.addEventListener('DOMContentLoaded', function () {
      const btn = document.querySelector('.btnConsultar');
      if (btn) {
        btn.addEventListener('click', function (e) {
          e.preventDefault();
          const cedula = document.getElementById('usuario').value.trim();
          if (cedula) {
            consultarDocumentoBackend(cedula);
          } else {
            mostrarMensaje('Por favor ingrese el número de documento.', false);
          }
        });
      }
    });


    function mostrarMensaje(texto, exito = false) {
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

  }
