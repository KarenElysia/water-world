// Copies dist/ to dist-artifact/ for hosts that do not serve .glb: the model goes into a JSON file as base64,
// and models/world.json points at it (src/stone.js reads either form).
import { cpSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
const src = 'dist', out = 'dist-artifact';
rmSync(out, { recursive: true, force: true });
cpSync(src, out, { recursive: true, filter: (p) => !p.endsWith('.glb') });
const meta = JSON.parse(readFileSync(`${src}/models/world.json`, 'utf8'));
const glb = readFileSync(`${src}/models/${meta.model}`);
const name = meta.model.replace(/\.glb$/, '.glb.json');
writeFileSync(`${out}/models/${name}`, JSON.stringify({ glb: glb.toString('base64') }));
writeFileSync(`${out}/models/world.json`, JSON.stringify({ ...meta, model: name }));
console.log(`${out}/models/${name}: ${(glb.length / 1e6).toFixed(1)} MB of glb as base64 JSON`);
