// server.js
const express = require('express');
const { downloadFile, getFileMetadata } = require('./assets/js/drive');
const { google } = require('googleapis');
const cors = require('cors');
const path = require('path');

const app = express();

// --- Config ---
const PORT = process.env.PORT || 3000;
const SPREADSHEET_ID = process.env.SPREADSHEET_ID || '1kZi5HlHqhKre7c8TrEhi2RHhbNzz2sNXStJqGUnrsi4';
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || '*';

// --- CORS---
app.use(cors({ origin: ALLOWED_ORIGIN }));

app.use(express.json({ limit: '1mb' }));

// --- Auth de Google vía Secret File en Render o archivo local para dev ---
const keyPath = process.env.GOOGLE_APPLICATION_CREDENTIALS
  ? process.env.GOOGLE_APPLICATION_CREDENTIALS
  : path.join(__dirname, 'evento-notarios-credentials.json');

const auth = new google.auth.GoogleAuth({
  keyFile: keyPath,
  scopes: ['https://www.googleapis.com/auth/spreadsheets', 'https://www.googleapis.com/auth/drive.readonly'],
});

// --- Health check para Render ---
app.get('/healthz', (_req, res) => res.sendStatus(200));

// --- Utilidades ---
function normalize(str) {
  return String(str).replace(/\s+/g, '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function columnLetter(index) {
  if (index < 0) return null;
  let letter = '';
  let temp = index + 1;
  while (temp > 0) {
    const mod = (temp - 1) % 26;
    letter = String.fromCharCode(65 + mod) + letter;
    temp = Math.floor((temp - mod) / 26);
  }
  return letter;
}

// --- Agregar/actualizar flags en la fila encontrada ---
app.post('/agregar', async (req, res) => {
  try {
    const { cedula, transporte, capacitacion, conferencia, panel } = req.body || {};
    if (!cedula) return res.status(400).json({ result: 'ERROR', error: 'Documento requerido' });

    const sheets = google.sheets({ version: 'v4', auth: await auth.getClient() });

    const headerRes = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: 'HUESPEDES - GUEST!A3:Z3',
    });
    const headers = (headerRes.data.values && headerRes.data.values[0]) || [];

    const colCedula = headers.findIndex(h => normalize(h) === 'cedula');
    const colTransporte = headers.findIndex(h => normalize(h) === 'transporte');
    const colCapacitacion = headers.findIndex(h => normalize(h) === 'capacitacion');
    const colConferencia = headers.findIndex(h => normalize(h) === 'conferenciamags.');
    const colPanel = headers.findIndex(h => normalize(h) === 'panel');

    if (colCedula < 0) return res.status(500).json({ result: 'ERROR', error: 'No se encontró columna CEDULA en la hoja' });
    if ([colTransporte, colCapacitacion, colConferencia, colPanel].some(i => i < 0)) {
      return res.status(500).json({ result: 'ERROR', error: 'Faltan columnas en la hoja (Transporte/Capacitación/Conferencia/Panel)' });
    }

    const dataRes = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: 'HUESPEDES - GUEST!A4:Z',
    });
    const rows = dataRes.data.values || [];

    let rowIndex = -1;
    for (let i = 0; i < rows.length; i++) {
      const sheetValue = rows[i][colCedula];
      if (sheetValue && String(sheetValue).trim().toLowerCase() === String(cedula).trim().toLowerCase()) {
        rowIndex = i + 4; // +4 porque los datos empiezan en la fila 4
        break;
      }
    }

    if (rowIndex === -1) {
      return res.status(404).json({ result: 'ERROR', error: 'Numero de documento no encontrado' });
    }

    // Construir rango contiguo desde la primera hasta la última columna de destino
    const firstColIndex = Math.min(colTransporte, colCapacitacion, colConferencia, colPanel);
    const lastColIndex = Math.max(colTransporte, colCapacitacion, colConferencia, colPanel);
    const startCol = columnLetter(firstColIndex);
    const endCol = columnLetter(lastColIndex);
    if (!startCol || !endCol) return res.status(500).json({ result: 'ERROR', error: 'Error calculando rango de actualización' });
    const filaActual = rows[rowIndex - 4]; 

    const valuesByIndex = {};
    valuesByIndex[colTransporte] = typeof transporte !== 'undefined' ? transporte : filaActual[colTransporte] ?? '';
    valuesByIndex[colCapacitacion] = typeof capacitacion !== 'undefined' ? capacitacion : filaActual[colCapacitacion] ?? '';
    valuesByIndex[colConferencia] = typeof conferencia !== 'undefined' ? conferencia : filaActual[colConferencia] ?? '';
    valuesByIndex[colPanel] = typeof panel !== 'undefined' ? panel : filaActual[colPanel] ?? '';

    const rowValues = [];
    for (let idx = firstColIndex; idx <= lastColIndex; idx++) {
      rowValues.push(valuesByIndex[idx] ?? ''); // rellena huecos si hay columnas intermedias
    }

    await sheets.spreadsheets.values.update({
      spreadsheetId: SPREADSHEET_ID,
      range: `HUESPEDES - GUEST!${startCol}${rowIndex}:${endCol}${rowIndex}`,
      valueInputOption: 'RAW',
      requestBody: { values: [rowValues] },
    });

    return res.json({ result: 'OK' });
  } catch (error) {
    console.error('[AGREGAR][ERROR]', error);
    return res.status(500).json({ result: 'ERROR', error: error.message });
  }
});


app.get('/drive-file/:fileId', async (req, res) => {
  try {
    const fileId = req.params.fileId;
    const metadata = await getFileMetadata(fileId);
    const fileBuffer = await downloadFile(fileId);
    res.setHeader('Content-Type', metadata.mimeType || 'application/octet-stream');
    res.setHeader('Content-Disposition', `inline; filename="${metadata.name || 'file'}"`);
    return res.send(fileBuffer);
  } catch (error) {
    console.error('[DRIVE][ERROR]', error);
    return res.status(500).send('No se pudo descargar el archivo');
  }
});

// --- Consultar participante por documento ---
app.post('/consultar-documento', async (req, res) => {
  try {
    const { cedula } = req.body || {};
    if (!cedula) return res.status(400).json({ error: 'Documento requerido' });

    const sheets = google.sheets({ version: 'v4', auth: await auth.getClient() });

    const headerRes = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: 'HUESPEDES - GUEST!A3:Z3',
    });
    const headers = (headerRes.data.values && headerRes.data.values[0]) || [];
    const colCedula = headers.findIndex(h => normalize(h) === 'cedula');
    if (colCedula < 0) return res.status(500).json({ error: 'No se encontró columna CEDULA en la hoja' });

    const dataRes = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: 'HUESPEDES - GUEST!A4:Z',
    });
    const rows = dataRes.data.values || [];

    let participante = null;
    for (let i = 0; i < rows.length; i++) {
      const sheetValue = rows[i][colCedula];
      if (sheetValue && String(sheetValue).trim().toLowerCase() === String(cedula).trim().toLowerCase()) {
        participante = rows[i];
        break;
      }
    }

    if (!participante) return res.status(404).json({ error: 'Documento no encontrado' });

    const datos = {};
    headers.forEach((h, i) => { datos[h] = participante[i] ?? ''; });

    return res.json({ result: 'OK', datos });
  } catch (error) {
    console.error('[CONSULTA DOCUMENTO][ERROR]', error);
    return res.status(500).json({ error: 'Error consultando Google Sheet' });
  }
});

// --- Arranque ---
app.listen(PORT, () => {
  console.log(`Servidor escuchando en el puerto ${PORT}`);
});