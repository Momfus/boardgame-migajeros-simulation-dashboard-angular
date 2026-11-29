// Levanta el servidor de Python y el dashboard de Angular con un solo comando: npm start
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const python = process.platform === 'win32' ? 'python' : 'python3';
const procesos = [
  spawn(python, ['servidor.py'], { cwd: path.resolve(aqui, '../../simulador-python'), stdio: 'inherit' }),
  spawn('npx', ['ng', 'serve', '--open'], { cwd: path.resolve(aqui, '..'), stdio: 'inherit', shell: process.platform === 'win32' }),
];
const cortar = () => { procesos.forEach((p) => p.kill('SIGINT')); process.exit(0); };
process.on('SIGINT', cortar);
process.on('SIGTERM', cortar);
procesos.forEach((p) => p.on('exit', (codigo) => { if (codigo) console.error(`Un proceso terminó con código ${codigo}`); }));
