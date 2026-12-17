#!/usr/bin/env node
'use strict';

// Automatically creates photo-manifest.js from every supported image in assets/.
// Run this before building/copying the web app into the Android APK.
const fs = require('fs');
const path = require('path');

const projectDir = path.resolve(__dirname, '..');
const webDir = fs.existsSync(path.join(projectDir, 'www', 'index.html'))
  ? path.join(projectDir, 'www')
  : projectDir;
const assetsDir = path.join(webDir, 'assets');
const outputFile = path.join(webDir, 'photo-manifest.js');
const allowed = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif', '.bmp']);

if (!fs.existsSync(assetsDir) || !fs.statSync(assetsDir).isDirectory()) {
  console.error(`Folder assets tidak ditemukan: ${assetsDir}`);
  console.error('Letakkan folder assets sejajar dengan index.html (atau di dalam www/ jika memakai Capacitor).');
  process.exit(1);
}

function naturalCompare(a, b) {
  return a.localeCompare(b, 'id', { numeric: true, sensitivity: 'base' });
}

function legacyPhotoOrder(name) {
  const match = name.match(/^foto(\d+)\.(jpg|jpeg|png|webp|gif|avif|bmp)$/i);
  return match ? Number(match[1]) : null;
}

const files = fs.readdirSync(assetsDir, { withFileTypes: true })
  .filter(entry => entry.isFile() && allowed.has(path.extname(entry.name).toLowerCase()))
  .map(entry => entry.name)
  .sort((a, b) => {
    const aLegacy = legacyPhotoOrder(a);
    const bLegacy = legacyPhotoOrder(b);
    if (aLegacy !== null && bLegacy !== null) return aLegacy - bLegacy || naturalCompare(a, b);
    if (aLegacy !== null) return -1;
    if (bLegacy !== null) return 1;
    return naturalCompare(a, b);
  });

// Encode each filename as a URL path segment; spaces and non-ASCII names are supported.
const photos = files.map(name => `assets/${encodeURIComponent(name)}`);
const js = `// File ini dibuat otomatis oleh scripts/generate-photo-manifest.js.\n// Jangan edit manual; tambahkan/hapus foto di folder assets lalu jalankan generator lagi.\nwindow.AUTO_PHOTO_FILES = ${JSON.stringify(photos, null, 2)};\n`;
fs.writeFileSync(outputFile, js, 'utf8');
console.log(`Berhasil: ${photos.length} foto ditemukan.`);
console.log(`Manifest: ${outputFile}`);
if (photos.length) photos.forEach((photo, index) => console.log(`${index + 1}. ${photo}`));
else console.log('Belum ada foto. Album akan menampilkan pesan kosong.');
