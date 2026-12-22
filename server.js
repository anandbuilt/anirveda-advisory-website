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

const html = 'text/html; charset=utf-8';
const routes = new Map([
  ['/', ['index.html', html]],
  ['/services/', ['services/index.html', html]],
  ['/services/digital-transformation', ['services/digital-transformation.html', html]],
  ['/services/distressed-projects-resolution', ['services/distressed-projects-resolution.html', html]],
  ['/services/change-management', ['services/change-management.html', html]],
  ['/industries', ['industries.html', html]],
  ['/experience', ['experience.html', html]],
  ['/about', ['about.html', html]],
  ['/contact', ['contact.html', html]],
  ['/privacy-policy', ['privacy-policy.html', html]],
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']],
  ['/site.js', ['site.js', 'text/javascript; charset=utf-8']],
  ['/brand-art.png', ['brand-art.png', 'image/png']],
  ['/hero-art/services.webp', ['hero-art/services.webp', 'image/webp']],
  ['/hero-art/digital-transformation.webp', ['hero-art/digital-transformation.webp', 'image/webp']],
  ['/hero-art/distressed-projects-resolution.webp', ['hero-art/distressed-projects-resolution.webp', 'image/webp']],
  ['/hero-art/change-management.webp', ['hero-art/change-management.webp', 'image/webp']],
  ['/hero-art/industries.webp', ['hero-art/industries.webp', 'image/webp']],
  ['/hero-art/experience.webp', ['hero-art/experience.webp', 'image/webp']],
  ['/hero-art/about.webp', ['hero-art/about.webp', 'image/webp']],
  ['/hero-art/contact.webp', ['hero-art/contact.webp', 'image/webp']],
  ['/hero-art/privacy-policy.webp', ['hero-art/privacy-policy.webp', 'image/webp']],
  ['/hero-art/not-found.webp', ['hero-art/not-found.webp', 'image/webp']],
  ['/robots.txt', ['robots.txt', 'text/plain; charset=utf-8']]
]);

const interests = ['Digital Transformation', 'Distressed Projects Resolution', 'Change Management', 'General Enquiry'];

function sendJson(response, status, message) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify({ message }));
}

function text(fields, key) {
  return typeof fields?.[key] === 'string' ? fields[key].trim() : '';
}

async function saveInquiry(request, response) {
  if (request.headers['content-type']?.split(';')[0].trim() !== 'application/json') {
    return sendJson(response, 415, 'Please submit the enquiry from the contact form.');
  }

  const chunks = [];
  const maximumBytes = 24 * 1024;
  let receivedBytes = 0;
  for await (const chunk of request) {
    receivedBytes += chunk.length;
    if (receivedBytes <= maximumBytes) chunks.push(chunk);
  }
  if (receivedBytes > maximumBytes) return sendJson(response, 413, 'This enquiry is too large.');

  let fields;
  try {
    fields = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    return sendJson(response, 400, 'Please fill in the required fields.');
  }

  const inquiry = {
    name: text(fields, 'name'),
    company: text(fields, 'company'),
    designation: text(fields, 'designation'),
    email: text(fields, 'email'),
    phone: text(fields, 'phone'),
    interest: text(fields, 'interest'),
    message: text(fields, 'message')
  };

  const problems = [];
  if (!inquiry.name || inquiry.name.length > 100) problems.push('full name');
  if (!inquiry.company || inquiry.company.length > 150) problems.push('company');
  if (!inquiry.designation || inquiry.designation.length > 100) problems.push('designation');
  if (inquiry.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inquiry.email)) problems.push('a valid business email');
  if (inquiry.phone.length > 30 || (inquiry.phone && !/^[+\d][\d\s()-]{5,}$/.test(inquiry.phone))) problems.push('a valid contact number');
  if (!interests.includes(inquiry.interest)) problems.push('area of interest');
  if (!inquiry.message || inquiry.message.length > 3000) problems.push('a description of up to 3,000 characters');
  if (fields?.consent !== 'yes') problems.push('your agreement to the Privacy Policy');
  if (problems.length) return sendJson(response, 400, 'Please provide ' + problems.join(', ') + '.');

  const id = randomUUID();
  const record = { id, receivedAt: new Date().toISOString(), ...inquiry, consent: true };
  await mkdir(dataDirectory, { recursive: true });
  await writeFile(join(dataDirectory, id + '.json'), JSON.stringify(record, null, 2) + '\n', { flag: 'wx' });
  sendJson(response, 201, 'Thank you. Your enquiry was received and we’ll be in touch within working hours.');
}

async function sendFile(response, request, status, filename, contentType) {
  const file = await readFile(join(publicDirectory, filename));
  response.writeHead(status, { 'Content-Type': contentType, 'Content-Length': file.length });
  response.end(request.method === 'HEAD' ? undefined : file);
}

const server = createServer(async (request, response) => {
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Content-Security-Policy', "default-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
  const allowedHosts = [host + ':' + port, 'localhost:' + port];
  if (!allowedHosts.includes(request.headers.host)) {
    return sendJson(response, 400, 'Use the local website address shown by the server.');
  }

  try {
    const url = new URL(request.url, 'http://' + host);
    const { pathname } = url;
    if (pathname === '/api/contact' && request.method === 'POST') return await saveInquiry(request, response);
    if (request.method !== 'GET' && request.method !== 'HEAD') return sendJson(response, 405, 'Method not allowed.');

    const cleanPath = pathname === '/index.html' ? '/'
      : pathname === '/services' || pathname === '/services.html' || pathname === '/services/index.html' ? '/services/'
      : pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1)
      : pathname.endsWith('.html') ? pathname.slice(0, -5)
      : pathname;
    if (cleanPath !== pathname && routes.has(cleanPath)) {
      response.writeHead(301, { Location: cleanPath + url.search });
      return response.end();
    }

    const route = routes.get(pathname);
    if (!route) return await sendFile(response, request, 404, '404.html', html);
    await sendFile(response, request, 200, ...route);
  } catch (error) {
    console.error(error.message);
    if (!response.headersSent) sendJson(response, 500, 'The request could not be completed. Please try again.');
  }
});

server.listen(port, host, () => console.log('Anirveda Advisory is running at http://' + host + ':' + port));
