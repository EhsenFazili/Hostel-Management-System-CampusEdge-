const fs = require('fs');
const path = require('path');

const source = path.resolve(__dirname, '../code/frontend');
const output = path.resolve(__dirname, '../public');
fs.mkdirSync(output, { recursive: true });

for (const filename of ['index.html', 'html5-qrcode.min.js', 'manifest.webmanifest', 'service-worker.js']) {
  fs.copyFileSync(path.join(source, filename), path.join(output, filename));
}

for (const directory of ['public', 'icons']) {
  const from = path.join(source, directory);
  const to = path.join(output, directory);
  if (fs.existsSync(from)) fs.cpSync(from, to, { recursive: true });
}

console.log('Copied CampusEDGE static files into the Vercel public directory.');
