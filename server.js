const express = require('express');
const { downloadFile, getFileMetadata } = require('./drive');
const { google } = require('googleapis');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');

const app = express();
app.use(cors());
app.use(bodyParser.json());

const auth = new google.auth.GoogleAuth({
  keyFile: path.join(__dirname, 'evento-notarios-credentials.json'), 
  scopes: ['https://www.googleapis.com/auth/spreadsheets'],
});

app.post('/agregar', async (req, res) => {
  try {
    const sheets = google.sheets({ version: 'v4', auth });
  const spreadsheetId = '1kZi5HlHqhKre7c8TrEhi2RHhbNzz2sNXStJqGUnrsi4'; 
    const { cedula, transporte, capacitacion, conferencia, panel } = req.body;

   
    const headerRes = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: 'HUESPEDES - GUEST!A3:Z3',
    });
    const headers = headerRes.data.values[0];
    
 
    function normalize(str) {
      return String(str).replace(/\s+/g, '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    }
    const colCedula = headers.findIndex(h => normalize(h) === 'cedula');
    const colTransporte = headers.findIndex(h => normalize(h) === 'transporte');
    const colCapacitacion = headers.findIndex(h => normalize(h) === 'capacitacion');
    const colConferencia = headers.findIndex(h => normalize(h) === 'conferenciamags.');
    const colPanel = headers.findIndex(h => normalize(h) === 'panel');

    // Leer todas las filas de datos
    const dataRes = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: 'HUESPEDES - GUEST!A4:Z',
    });
    const rows = dataRes.data.values || [];
    let rowIndex = -1;

    // Buscar la fila por cédula
    let encontrada = false;
    for (let i = 0; i < rows.length; i++) {
      const sheetValue = rows[i][colCedula];
      const inputValue = cedula;
      if (
        sheetValue &&
        String(sheetValue).trim().toLowerCase() === String(inputValue).trim().toLowerCase()
      ) {
        rowIndex = i + 4; 
        encontrada = true;
        console.log(`[OK] Cédula encontrada: '${inputValue}' en fila ${rowIndex}`);
        break;
      }
    }

    if (!encontrada) {
      console.log(`[ERROR] Cédula '${cedula}' no encontrada en la hoja.`);
      return res.status(404).json({ result: 'ERROR', error: 'Cédula no encontrada' });
    }

    // Actualizar las columnas específicas en la fila encontrada
    const updateRange = `HUESPEDES - GUEST!${columnLetter(colTransporte)}${rowIndex}:${columnLetter(colPanel)}${rowIndex}`;
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: updateRange,
      valueInputOption: 'RAW',
      requestBody: {
        values: [[transporte, capacitacion, conferencia, panel]],
      },
    });
    console.log(`[OK] Datos insertados correctamente en fila ${rowIndex}:`, {transporte, capacitacion, conferencia, panel});

    res.json({ result: 'OK' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ result: 'ERROR', error: error.message });
  }
});

// Función para convertir índice de columna a letra 
function columnLetter(index) {
  let letter = '';
  let temp = index + 1;
  while (temp > 0) {
    let mod = (temp - 1) % 26;
    letter = String.fromCharCode(65 + mod) + letter;
    temp = Math.floor((temp - mod) / 26);
  }
  return letter;
}

const PORT = process.env.PORT || 3000;
// Endpoint para servir archivos privados de Google Drive
app.get('/drive-file/:fileId', async (req, res) => {
  try {
    const fileId = req.params.fileId;
    console.log(`[DRIVE] Solicitud de archivo con fileId: ${fileId}`);
    const metadata = await getFileMetadata(fileId);
    console.log(`[DRIVE] Metadata obtenida:`, metadata);
    const fileBuffer = await downloadFile(fileId);
    console.log(`[DRIVE] Archivo descargado correctamente (${metadata.mimeType}, ${metadata.name})`);
    res.setHeader('Content-Type', metadata.mimeType);
    res.setHeader('Content-Disposition', `inline; filename="${metadata.name}"`);
    res.send(fileBuffer);
  } catch (error) {
    console.error('[DRIVE][ERROR] No se pudo descargar el archivo:', error);
    res.status(500).send('No se pudo descargar el archivo');
  }
});


// --- CONSULTA DE CEDULA DESDE GOOGLE SHEET ---
app.post('/agregar', async (req, res) => {
  try {
    const sheets = google.sheets({ version: 'v4', auth });
    const spreadsheetId = '1kZi5HlHqhKre7c8TrEhi2RHhbNzz2sNXStJqGUnrsi4';
    const { cedula, transporte, capacitacion, conferencia, panel } = req.body;

    // Imprime en consola lo que se está enviando
    console.log('[AGREGAR] Datos recibidos:', { cedula, transporte, capacitacion, conferencia, panel });

    const headerRes = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: 'HUESPEDES - GUEST!A3:Z3',
    });
    const headers = headerRes.data.values[0];

    function normalize(str) {
      return String(str).replace(/\s+/g, '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    }
    const colCedula = headers.findIndex(h => normalize(h) === 'cedula');
    const colTransporte = headers.findIndex(h => normalize(h) === 'transporte');
    const colCapacitacion = headers.findIndex(h => normalize(h) === 'capacitacion');
    const colConferencia = headers.findIndex(h => normalize(h) === 'conferenciamags.');
    const colPanel = headers.findIndex(h => normalize(h) === 'panel');

    // Leer todas las filas de datos
    const dataRes = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: 'HUESPEDES - GUEST!A4:Z',
    });
    const rows = dataRes.data.values || [];
    let rowIndex = -1;

    // Buscar la fila por cédula
    let encontrada = false;
    for (let i = 0; i < rows.length; i++) {
      const sheetValue = rows[i][colCedula];
      if (
        sheetValue &&
        String(sheetValue).trim().toLowerCase() === String(cedula).trim().toLowerCase()
      ) {
        rowIndex = i + 4;
        encontrada = true;
        break;
      }
    }

    if (!encontrada) {
      return res.status(404).json({ result: 'ERROR', error: 'Cédula no encontrada' });
    }

    // Imprime en consola los campos que se van a actualizar
    console.log('[AGREGAR] Campos a actualizar en Google Sheet:', updateColumns);

    // Actualizar solo los campos que tienen valor
    for (const item of updateColumns) {
      const range = `HUESPEDES - GUEST!${columnLetter(item.col)}${rowIndex}`;
      await sheets.spreadsheets.values.update({
        spreadsheetId,
        range,
        valueInputOption: 'RAW',
        requestBody: {
          values: [[item.value]],
        },
      });
    }

    res.json({ result: 'OK' });
  } catch (error) {
    res.status(500).json({ result: 'ERROR', error: error.message });
  }
});


function columnLetter(index) {
  let letter = '';
  let temp = index + 1;
  while (temp > 0) {
    let mod = (temp - 1) % 26;
    letter = String.fromCharCode(65 + mod) + letter;
    temp = Math.floor((temp - mod) / 26);
  }
  return letter;
}


app.listen(PORT, () => {
  console.log(`Servidor escuchando en el puerto ${PORT}`);
});
