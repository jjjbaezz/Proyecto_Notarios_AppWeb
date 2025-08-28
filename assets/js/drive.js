const { google } = require('googleapis');
const path = require('path');

const SCOPES = ['https://www.googleapis.com/auth/drive.readonly'];

function buildAuth() {
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    console.log('[Drive] usando credenciales desde ENV GOOGLE_APPLICATION_CREDENTIALS');
    return new google.auth.GoogleAuth({
      credentials: JSON.parse(process.env.GOOGLE_APPLICATION_CREDENTIALS),
      scopes: SCOPES,
    });
  }
  console.log('[Drive] usando credenciales desde archivo local');
  return new google.auth.GoogleAuth({
    keyFile: path.join(__dirname, '../../evento-notarios-credentials.json'), // solo para desarrollo local
    scopes: SCOPES,
  });
}

const auth = buildAuth();
const drive = google.drive({ version: 'v3', auth });

async function getFileMetadata(fileId) {
  const { data } = await drive.files.get({
    fileId,
    fields: 'id,name,mimeType,size',
  });
  return data;
}

async function downloadStream(fileId) {
  const { data } = await drive.files.get({ fileId, alt: 'media' }, { responseType: 'stream' });
  return data; // Readable stream
}

// si aún lo usas para descargas explícitas
async function downloadFile(fileId) {
  const { data } = await drive.files.get({ fileId, alt: 'media' }, { responseType: 'arraybuffer' });
  return Buffer.from(data);
}

module.exports = { getFileMetadata, downloadStream, downloadFile };

