const { google } = require('googleapis');
const path = require('path');

// Autenticación con Google Drive usando la cuenta de servicio
const auth = new google.auth.GoogleAuth({
  keyFile: path.join(__dirname, 'evento-notarios-credentials.json'),
  scopes: ['https://www.googleapis.com/auth/drive.readonly'],
});

const drive = google.drive({ version: 'v3', auth });

/**
 * Descarga un archivo de Google Drive por su ID y lo retorna como buffer
 * @param {string} fileId - El ID del archivo en Google Drive
 * @returns {Promise<Buffer>} - Buffer del archivo descargado
 */
async function downloadFile(fileId) {
  const res = await drive.files.get({
    fileId,
    alt: 'media',
  }, { responseType: 'arraybuffer' });
  return Buffer.from(res.data);
}

/**
 * Obtiene los metadatos de un archivo de Google Drive
 * @param {string} fileId
 * @returns {Promise<Object>}
 */
async function getFileMetadata(fileId) {
  const res = await drive.files.get({
    fileId,
    fields: 'id, name, mimeType',
  });
  return res.data;
}

module.exports = {
  downloadFile,
  getFileMetadata,
};
