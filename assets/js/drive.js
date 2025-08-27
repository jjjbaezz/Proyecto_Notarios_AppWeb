// assets/js/drive.js
const { google } = require('googleapis');
const path = require('path');

const auth = new google.auth.GoogleAuth({
  keyFile: path.join(__dirname, '../../evento-notarios-credentials.json'),
  scopes: ['https://www.googleapis.com/auth/drive.readonly'],
});
const drive = google.drive({ version: 'v3', auth });

// Mantén tu descarga a Buffer (útil para "descargar" el archivo)
async function downloadFile(fileId) {
  const res = await drive.files.get({ fileId, alt: 'media' }, { responseType: 'arraybuffer' });
  return Buffer.from(res.data);
}

// NUEVO: descarga como stream (ideal para visualizar inline)
async function downloadStream(fileId) {
  const res = await drive.files.get({ fileId, alt: 'media' }, { responseType: 'stream' });
  return res.data;
}

// Amplía metadata para tener también el tamaño
async function getFileMetadata(fileId) {
  const res = await drive.files.get({
    fileId,
    fields: 'id, name, mimeType, size',
  });
  return res.data;
}

module.exports = { downloadFile, downloadStream, getFileMetadata };

