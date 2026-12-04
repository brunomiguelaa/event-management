/**
 * scripts/generate-env.mjs
 * Lê o arquivo `.env` da raiz e gera `public/js/env.js` (ignorado pelo Git)
 * para disponibilizar variáveis de ambiente no frontend estático sem bundler.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const envPath = path.join(rootDir, '.env');
const outputPath = path.join(rootDir, 'public', 'js', 'env.js');

const ALLOWED_KEYS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
  'VITE_SUPER_ADMIN_EMAILS'
];

function parseEnvFile(content) {
  const result = {};
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex === -1) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (ALLOWED_KEYS.includes(key)) {
      result[key] = value;
    }
  }
  return result;
}

let envData = {};
if (fs.existsSync(envPath)) {
  const content = fs.readFileSync(envPath, 'utf8');
  envData = parseEnvFile(content);
} else {
  console.warn('[EventManagement] Arquivo .env não encontrado. Gerando env.js vazio (Modo Demo).');
  for (const key of ALLOWED_KEYS) {
    envData[key] = process.env[key] || '';
  }
}

const fileContent = `// Arquivo gerado automaticamente a partir de .env (NÃO versionar no Git)\nwindow.__ENV__ = ${JSON.stringify(envData, null, 2)};\n`;
fs.writeFileSync(outputPath, fileContent, 'utf8');
console.log('[EventManagement] public/js/env.js gerado com sucesso.');
