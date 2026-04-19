const fs = require('fs');
const html = fs.readFileSync('gas/WebApp.html', 'utf8');
const scripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)];
const s = scripts[6][1];
const lines = s.split('\n');

// Find lines that have broken string patterns from the multi_replace_file_content tool
// The tool corrupted attribute content like: size=38805small" placeholder=38818Chon...
// Pattern: attribute=NNNN where NNNN is a number followed immediately by text (corrupted)
lines.forEach((line, i) => {
  if (/=\d{3,6}[a-zA-Z\u00c0-\u1ef9]/.test(line)) {
    console.log('BROKEN Line ' + (i+1) + ': ' + line.trim().slice(0, 200));
  }
});
console.log('Scan done');
