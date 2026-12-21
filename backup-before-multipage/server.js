const { createServer } = require('node:http');
const { readFile, mkdir, writeFile } = require('node:fs/promises');
const { join, resolve } = require('node:path');
const { randomUUID } = require('node:crypto');

const host = '127.0.0.1';
const port = Number(process.env.PORT || 4174);
const dataDirectory = process.env.ANIRVEDA_DATA_DIR
  ? resolve(process.env.ANIRVEDA_DATA_DIR)
  : join(__dirname, 'data');
const publicDirectory = join(__dirname, 'public');
const assets = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['index.html', 'text/html; charset=utf-8']],
  ['/about', ['about.html', 'text/html; charset=utf-8']],
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']],
  ['/site.js', ['site.js', 'text/javascript; charset=utf-8']],
  ['/brand-art.png', ['brand-art.png', 'image/png']]
]);

function sendJson(response, status, message) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify({ message }));
}

async function saveInquiry(request, response) {
  if (request.headers['content-type']?.split(';')[0].trim() !== 'application/json') {
    return sendJson(response, 415, 'Please submit the inquiry from the contact form.');
  }

  const chunks = [];
  const maximumBytes = 24 * 1024;
  let receivedBytes = 0;
  for await (const chunk of request) {
    receivedBytes += chunk.length;
    if (receivedBytes <= maximumBytes) chunks.push(chunk);
  }
  if (receivedBytes > maximumBytes) return sendJson(response, 413, 'This inquiry is too large.');

  let fields;
  try {
    fields = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    return sendJson(response, 400, 'Please provide your name, email and message.');
  }

  const name = typeof fields?.name === 'string' ? fields.name.trim() : '';
  const email = typeof fields?.email === 'string' ? fields.email.trim() : '';
  const message = typeof fields?.message === 'string' ? fields.message.trim() : '';
  if (!name || name.length > 100 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !message || message.length > 3000) {
    return sendJson(response, 400, 'Please provide a name, a valid email and a message of up to 3,000 characters.');
  }

  const id = randomUUID();
  const inquiry = { id, receivedAt: new Date().toISOString(), name, email, message };
  await mkdir(dataDirectory, { recursive: true });
  await writeFile(join(dataDirectory, id + '.json'), JSON.stringify(inquiry, null, 2) + '\n', { flag: 'wx' });
  sendJson(response, 201, 'Your inquiry was saved. Thank you for getting in touch.');
}

const server = createServer(async (request, response) => {
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Content-Security-Policy', "default-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
  const allowedHosts = [host + ':' + port, 'localhost:' + port];
  if (!allowedHosts.includes(request.headers.host)) {
    return sendJson(response, 400, 'Use the local website address shown by the server.');
  }

  try {
    const { pathname } = new URL(request.url, 'http://' + host);
    if (pathname === '/api/contact' && request.method === 'POST') return await saveInquiry(request, response);

    const asset = assets.get(pathname);
    if (!asset || (request.method !== 'GET' && request.method !== 'HEAD')) {
      return sendJson(response, 404, 'Page not found.');
    }

    const [filename, contentType] = asset;
    const file = await readFile(join(publicDirectory, filename));
    response.writeHead(200, { 'Content-Type': contentType, 'Content-Length': file.length });
    response.end(request.method === 'HEAD' ? undefined : file);
  } catch (error) {
    console.error(error.message);
    if (!response.headersSent) sendJson(response, 500, 'The request could not be completed. Please try again.');
  }
});

server.listen(port, host, () => console.log('Anirveda Advisory is running at http://' + host + ':' + port));
