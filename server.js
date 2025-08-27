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


app.use(cors({ origin: ALLOWED_ORIGIN }));
app.use(express.json({ limit: '1mb' }));


app.use((req, res, next) => {
  const rid = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const start = process.hrtime.bigint();
  req.id = rid;
  console.log(`[REQ ${rid}] ${req.method} ${req.originalUrl} - UA=${req.headers['user-agent'] || ''}`);

  res.on('finish', () => {
    const ns = Number(process.hrtime.bigint() - start);
    const ms = (ns / 1e6).toFixed(1);
    console.log(`[RES ${rid}] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${ms}ms)`);
  });

  next();
});


const keyPath = process.env.GOOGLE_APPLICATION_CREDENTIALS
  ? process.env.GOOGLE_APPLICATION_CREDENTIALS
  : path.join(__dirname, 'evento-notarios-credentials.json');

const auth = new google.auth.GoogleAuth({
  keyFile: keyPath,
  scopes: ['https://www.googleapis.com/auth/spreadsheets', 'https://www.googleapis.com/auth/drive.readonly'],
});

// --- Health check ---
app.get('/healthz', (_req, res) => res.sendStatus(200));

// --- Utils ---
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

// --- Actualizar columnas por cédula ---
app.post('/agregar', async (req, res) => {
  const rid = req.id;
  try {
    const { cedula, transporte, capacitacion, conferencia, panel } = req.body || {};
    if (!cedula) return res.status(400).json({ result: 'ERROR', error: 'Documento requerido' });

    console.log(`[AGREGAR ${rid}] cedula=${cedula} body=${JSON.stringify({ transporte, capacitacion, conferencia, panel })}`);

    const sheets = google.sheets({ version: 'v4', auth: await auth.getClient() });

    const headerRes = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: 'HUESPEDES - GUEST!A3:Z3',
    });
    const headers = (headerRes.data.values && headerRes.data.values[0]) || [];
    console.log(`[AGREGAR ${rid}] headers=${JSON.stringify(headers)}`);

    const colCedula       = headers.findIndex(h => normalize(h) === 'cedula');
    const colTransporte   = headers.findIndex(h => normalize(h) === 'transporte');
    const colCapacitacion = headers.findIndex(h => normalize(h) === 'capacitacion');
    const colConferencia  = headers.findIndex(h => normalize(h) === 'conferenciamags.');
    const colPanel        = headers.findIndex(h => normalize(h) === 'panel');

    if (colCedula < 0) return res.status(500).json({ result: 'ERROR', error: 'No se encontró columna CEDULA en la hoja' });
    if ([colTransporte, colCapacitacion, colConferencia, colPanel].some(i => i < 0)) {
      return res.status(500).json({ result: 'ERROR', error: 'Faltan columnas en la hoja (Transporte/Capacitación/Conferencia/Panel)' });
    }

    const dataRes = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: 'HUESPEDES - GUEST!A4:Z',
    });
    const rows = dataRes.data.values || [];
    console.log(`[AGREGAR ${rid}] rows=${rows.length}`);

    let rowIndex = -1;
    for (let i = 0; i < rows.length; i++) {
      const sheetValue = rows[i][colCedula];
      if (sheetValue && String(sheetValue).trim().toLowerCase() === String(cedula).trim().toLowerCase()) {
        rowIndex = i + 4; // datos inician fila 4
        break;
      }
    }
    if (rowIndex === -1) return res.status(404).json({ result: 'ERROR', error: 'Numero de documento no encontrado' });
    console.log(`[AGREGAR ${rid}] match fila=${rowIndex}`);

    const firstColIndex = Math.min(colTransporte, colCapacitacion, colConferencia, colPanel);
    const lastColIndex  = Math.max(colTransporte, colCapacitacion, colConferencia, colPanel);
    const startCol = columnLetter(firstColIndex);
    const endCol   = columnLetter(lastColIndex);
    if (!startCol || !endCol) return res.status(500).json({ result: 'ERROR', error: 'Error calculando rango de actualización' });

    const filaActual = rows[rowIndex - 4] || [];
    const valuesByIndex = {};
    valuesByIndex[colTransporte]   = typeof transporte   !== 'undefined' ? transporte   : (filaActual[colTransporte]   ?? '');
    valuesByIndex[colCapacitacion] = typeof capacitacion !== 'undefined' ? capacitacion : (filaActual[colCapacitacion] ?? '');
    valuesByIndex[colConferencia]  = typeof conferencia  !== 'undefined' ? conferencia  : (filaActual[colConferencia]  ?? '');
    valuesByIndex[colPanel]        = typeof panel        !== 'undefined' ? panel        : (filaActual[colPanel]        ?? '');

    const rowValues = [];
    for (let idx = firstColIndex; idx <= lastColIndex; idx++) rowValues.push(valuesByIndex[idx] ?? '');

    const range = `HUESPEDES - GUEST!${startCol}${rowIndex}:${endCol}${rowIndex}`;
    console.log(`[AGREGAR ${rid}] update range=${range} values=${JSON.stringify(rowValues)}`);

    await sheets.spreadsheets.values.update({
      spreadsheetId: SPREADSHEET_ID,
      range,
      valueInputOption: 'RAW',
      requestBody: { values: [rowValues] },
    });

    console.log(`[AGREGAR ${rid}] OK`);
    return res.json({ result: 'OK' });
  } catch (error) {
    console.error(`[AGREGAR ${rid}][ERROR]`, error);
    return res.status(500).json({ result: 'ERROR', error: error.message });
  }
});

// --- Descargar / abrir archivo de Drive con compatibilidad móvil ---
app.get('/drive-file/:fileId', async (req, res) => {
  const rid = req.id;
  try {
    const fileId = req.params.fileId;
    const ua = String(req.headers['user-agent'] || '');
    const forceDownload = req.query.download === '1';
    const isMobile = /(iphone|ipad|ipod|android)/i.test(ua);

    console.log(`[DRIVE ${rid}] fileId=${fileId} ua="${ua}" forceDownload=${forceDownload} isMobile=${isMobile}`);

    const meta = await getFileMetadata(fileId);
    const name = (meta && meta.name) || 'archivo.pdf';
    const mimeOriginal = (meta && meta.mimeType) || 'application/octet-stream';
    const isPdf = mimeOriginal === 'application/pdf';
    const disposition = (forceDownload || (isMobile && isPdf)) ? 'attachment' : 'inline';

    // Forzamos application/pdf si sabemos que es PDF para mejor compatibilidad
    const mime = isPdf ? 'application/pdf' : mimeOriginal;

    res.setHeader('Content-Type', mime);
    res.setHeader('Content-Disposition', `${disposition}; filename="${name.replace(/"/g, '')}"`);
    res.setHeader('Cache-Control', 'private, max-age=60');
    res.setHeader('Accept-Ranges', 'bytes');

    // Intento de streaming si tu helper lo soporta
    const maybeStream = await downloadFile(fileId, { asStream: true }); 
    if (maybeStream && typeof maybeStream.pipe === 'function') {
      console.log(`[DRIVE ${rid}] streaming -> ${name} (${mime}) disp=${disposition}`);
      maybeStream.on('error', (e) => {
        console.error(`[DRIVE ${rid}][STREAM ERROR]`, e);
        if (!res.headersSent) res.status(500).end('No se pudo descargar el archivo');
      });
      return maybeStream.pipe(res);
    }


    const fileBuffer = maybeStream || await downloadFile(fileId);
    console.log(`[DRIVE ${rid}] buffer -> ${name} (${mime}) disp=${disposition} size=${fileBuffer?.length || 0}`);
    return res.end(fileBuffer);
  } catch (error) {
    console.error(`[DRIVE ${rid}][ERROR]`, error);
    return res.status(500).send('No se pudo descargar el archivo');
  }
});

// --- Consultar participante por documento ---
app.post('/consultar-documento', async (req, res) => {
  const rid = req.id;
  try {
    const { cedula } = req.body || {};
    if (!cedula) return res.status(400).json({ error: 'Documento requerido' });

    console.log(`[CONSULTA ${rid}] cedula=${cedula}`);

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

    if (!participante) {
      console.log(`[CONSULTA ${rid}] no encontrado`);
      return res.status(404).json({ error: 'Documento no encontrado' });
    }

    const datos = {};
    headers.forEach((h, i) => { datos[h] = participante[i] ?? ''; });
    console.log(`[CONSULTA ${rid}] OK`);

    return res.json({ result: 'OK', datos });
  } catch (error) {
    console.error(`[CONSULTA ${rid}][ERROR]`, error);
    return res.status(500).json({ error: 'Error consultando Google Sheet' });
  }
});

// --- Arranque ---
app.listen(PORT, () => {
  console.log(`Servidor escuchando en el puerto ${PORT}`);
});

// --- Resguardo de errores globales ---
process.on('unhandledRejection', (e) => console.error('[UNHANDLED_REJECTION]', e));
process.on('uncaughtException', (e) => console.error('[UNCAUGHT_EXCEPTION]', e));
