import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { expoeParaTeste } from './tools/testes/expoe.mjs';

const versao = JSON.parse(fs.readFileSync(new URL('./package.json', import.meta.url))).version.split('.')[0];

/* muda só quando alguma imagem ou som muda: aí o navegador joga fora as cópias antigas */
const codigoDasImagens = pasta => {
  const soma = createHash('sha256');
  for (const f of fs.readdirSync(pasta, { recursive: true }).sort()) {
    const inteiro = path.join(pasta, f);
    if (fs.statSync(inteiro).isFile()) soma.update(f).update(fs.readFileSync(inteiro));
  }
  return soma.digest('hex').slice(0, 10);
};

/* muda só quando muda o que pinta o chão: o código do desenho e das obras do mapa, os pisos e as imagens deles */
const codigoDoChao = () => {
  const soma = createHash('sha256');
  for (const p of ['src/motor/desenho', 'src/jogo/mundo', 'src/dados/pisos.js', 'src/dados/estradas.js'].concat(
    ['chao', 'estrada', 'floors', 'tufos.webp', 'city.webp', 'city.json'].map(q => 'public/assets/' + q),
  )) {
    const base = path.join('client', p);
    const L = fs.statSync(base).isDirectory()
      ? fs
          .readdirSync(base, { recursive: true })
          .map(f => path.join(base, f))
          .sort()
      : [base];
    for (const f of L) if (fs.statSync(f).isFile()) soma.update(f).update(fs.readFileSync(f));
  }
  return soma.digest('hex').slice(0, 10);
};

/* o service worker não passa pelo Vite: recebe a versão e o código das imagens */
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
      if (!fs.existsSync(f)) return;
      const texto = fs
        .readFileSync(f, 'utf8')
        .replaceAll('__VERSAO__', versao)
        .replaceAll('__IMAGENS__', codigoDasImagens(path.join(saida, 'assets')));
      fs.writeFileSync(f, texto);
      /* o código de cada imagem, para o service worker trocar só as que mudaram */
      const pasta = path.join(saida, 'assets'),
        lista = {};
      for (const a of fs.readdirSync(pasta, { recursive: true }).sort()) {
        const inteiro = path.join(pasta, a);
        if (fs.statSync(inteiro).isFile())
          lista[a.split(path.sep).join('/')] = createHash('sha256')
            .update(fs.readFileSync(inteiro))
            .digest('hex')
            .slice(0, 8);
      }
      fs.writeFileSync(path.join(saida, 'imagens.json'), JSON.stringify(lista));
    },
  };
};

export default defineConfig({
  root: 'client',
  base: './',
  appType: 'mpa',
  define: { __VERSAO__: JSON.stringify(versao), __CHAO__: JSON.stringify(codigoDoChao()) },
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
