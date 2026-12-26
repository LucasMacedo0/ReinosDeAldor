import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { expoeParaTeste } from './tools/testes/expoe.mjs';

const versao = JSON.parse(fs.readFileSync(new URL('./package.json', import.meta.url))).version.split('.')[0];

/* o service worker não passa pelo Vite: recebe só o número da versão */
const versaoNoSw = () => {
  let saida = 'dist';
  return {
    name: 'versao-no-sw',
    apply: 'build',
    configResolved(c) {
      saida = path.resolve(c.root, c.build.outDir);
    },
    closeBundle() {
      const f = path.join(saida, 'sw.js');
      if (fs.existsSync(f)) fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replaceAll('__VERSAO__', versao));
    },
  };
};

export default defineConfig({
  root: 'client',
  base: './',
  appType: 'mpa',
  define: { __VERSAO__: JSON.stringify(versao) },
  plugins: [versaoNoSw(), expoeParaTeste()],
  server: { port: 5173, proxy: { '/api': { target: 'http://127.0.0.1:8787', ws: true } } },
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    assetsDir: 'app',
    target: 'es2020',
    chunkSizeWarningLimit: 4000,
  },
});
