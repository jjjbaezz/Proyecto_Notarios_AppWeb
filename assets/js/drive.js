// assets/js/drive.js
const { google } = require('googleapis');
const fs = require('fs');

const SCOPES = ['https://www.googleapis.com/auth/drive.readonly'];

// Render siempre monta el archivo en /etc/secrets/google-sa.json
const credsPath = process.env.GOOGLE_APPLICATION_CREDENTIALS || '/etc/secrets/google-sa.json';
console.log('[Drive] usando credenciales desde archivo:', credsPath);

const raw = fs.readFileSync(credsPath, 'utf8');
const credentials = JSON.parse(raw);

const auth = new google.auth.GoogleAuth({
  credentials,
  scopes: SCOPES,
});
const drive = google.drive({ version: 'v3', auth });

async function getFileMetadata(fileId) {
  const { data } = await drive.files.get({ fileId, fields: 'id,name,mimeType,size' });
  return data;
}

async function downloadStream(fileId) {
  const { data } = await drive.files.get({ fileId, alt: 'media' }, { responseType: 'stream' });
  return data;
}

async function downloadFile(fileId) {
  const { data } = await drive.files.get({ fileId, alt: 'media' }, { responseType: 'arraybuffer' });
  return Buffer.from(data);
}

module.exports = { getFileMetadata, downloadStream, downloadFile };

