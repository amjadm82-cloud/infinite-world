// Copies third-party libraries into vendor/ so the game never loads anything from a CDN.
import { copyFileSync, mkdirSync } from 'node:fs';
mkdirSync('vendor', { recursive: true });
copyFileSync('node_modules/three/build/three.module.min.js', 'vendor/three.module.min.js');
copyFileSync('node_modules/three/LICENSE', 'vendor/LICENSE-three.txt');
copyFileSync('node_modules/peerjs/dist/peerjs.min.js', 'vendor/peerjs.min.js');
copyFileSync('node_modules/peerjs/LICENSE', 'vendor/LICENSE-peerjs.txt');
console.log('vendor ok');
