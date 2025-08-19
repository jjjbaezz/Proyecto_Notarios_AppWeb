document.getElementById('btnEnviar').addEventListener('click', async function() {
    const transporte = document.getElementById('select1').value;
    const capacitacion = document.getElementById('select2').value;
    const conferencia = document.getElementById('select3').value;

    const endpoint = 'https://script.google.com/macros/s/AKfycbzFReZ0iXhsdLyusQm06m0HdyqEfho7d-cOPFOFY_nFa0V3E2572MdkFZbnJ28jyFvtdQ/exec';

    const res = await fetch(endpoint, {
        method: 'POST',
        body: JSON.stringify({
            transporte,
            capacitacion,
            conferencia
        }),
        headers: {
            'Content-Type': 'application/json'
        }
    });

    const data = await res.json();
    if (data.result === 'OK') {
        alert('Datos enviados correctamente');
    } else {
        alert('Error al enviar datos');
    }
});
