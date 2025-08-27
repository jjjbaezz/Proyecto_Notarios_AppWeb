// assets/js/drive.js
const { google } = require('googleapis');
const path = require('path');

const keyFile = process.env.GOOGLE_APPLICATION_CREDENTIALS
  ? process.env.GOOGLE_APPLICATION_CREDENTIALS
  : path.join(__dirname, '../../evento-notarios-credentials.json');

const auth = new google.auth.GoogleAuth({
  keyFile,
  scopes: ['https://www.googleapis.com/auth/drive.readonly'],
});

async function getDrive() {
  const client = await auth.getClient();
  return google.drive({ version: 'v3', auth: client });
}

// opts: { asStream?: boolean, range?: string }
async function downloadFile(fileId, opts = {}) {
  const drive = await getDrive();

  if (opts.asStream) {
    const config = { responseType: 'stream' };
    if (opts.range) config.headers = { Range: opts.range }; // soporte Range
    const res = await drive.files.get({ fileId, alt: 'media' }, config);
    return { stream: res.data, headers: res.headers, status: res.status };
  }

  const res = await drive.files.get({ fileId, alt: 'media' }, { responseType: 'arraybuffer' });
  return Buffer.from(res.data);
}

async function getFileMetadata(fileId) {
  const drive = await getDrive();
  const res = await drive.files.get({ fileId, fields: 'id,name,mimeType,size' });
  return res.data;
}

module.exports = { downloadFile, getFileMetadata };
