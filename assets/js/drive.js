// assets/js/drive.js
const { google } = require('googleapis');
const path = require('path');

const keyFile =
  process.env.GOOGLE_APPLICATION_CREDENTIALS
    ? process.env.GOOGLE_APPLICATION_CREDENTIALS
    : path.join(__dirname, '../../evento-notarios-credentials.json');

const auth = new google.auth.GoogleAuth({
  keyFile,
  scopes: ['https://www.googleapis.com/auth/drive.readonly'],
});

async function downloadFile(fileId, opts = {}) {
  const client = await auth.getClient();
  const drive = google.drive({ version: 'v3', auth: client });

  if (opts.asStream) {
    const res = await drive.files.get({ fileId, alt: 'media' }, { responseType: 'stream' });
    return res.data; // stream
  }

  const res = await drive.files.get({ fileId, alt: 'media' }, { responseType: 'arraybuffer' });
  return Buffer.from(res.data); // buffer
}

async function getFileMetadata(fileId) {
  const client = await auth.getClient();
  const drive = google.drive({ version: 'v3', auth: client });
  const res = await drive.files.get({ fileId, fields: 'id,name,mimeType' });
  return res.data;
}

module.exports = { downloadFile, getFileMetadata };