
/**
 * Consulta un Google Sheet publicado y busca la fila que coincida con la cédula.
 * @param {string} cedula - La cédula a buscar.
 * @param {string} sheetId - ID del Google Sheet.
 * @param {string} sheetName - Nombre de la hoja (opcional, por defecto 'Sheet1').
 * @returns {Promise<Object|null>} - Retorna los datos de la persona o null si no se encuentra.
 */
async function consultarCedulaEnGoogleSheet(cedula, sheetId, sheetName = '') {
    try {
        // Usamos el endpoint de Google Visualization API
        let url = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:json`;
        if (sheetName) url += `&sheet=${encodeURIComponent(sheetName)}`;
        const response = await fetch(url);
        if (!response.ok) throw new Error('No se pudo obtener el Google Sheet');
        const text = await response.text();
        const json = JSON.parse(text.substring(47, text.length - 2));
        const cols = json.table.cols.map(col => col.label);
        const cedulaCol = cols.find(c => c.replace(/\s+/g, '').toLowerCase().includes('cedula'));
        const data = json.table.rows.map((row, idx) => {
            const obj = {};
            row.c.forEach((cell, i) => {
                obj[cols[i]] = cell ? cell.v : '';
            });
            return obj;
        });
        
        const persona = data.find(row => String(row[cedulaCol]) === String(cedula));
        return persona || null;
    } catch (error) {
        console.error('Error consultando Google Sheet:', error);
        return null;
    }
}

// Exportar la función para usarla en cedula.html
window.consultarCedulaEnGoogleSheet = consultarCedulaEnGoogleSheet;