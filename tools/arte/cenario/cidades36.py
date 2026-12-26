"""Gera js/data/cities/{aurora,porto,nevalia}.js (v36). Uso: python3 cidades36.py <pasta do jogo> [url do jogo servido] [pasta das imagens]
Abre o jogo num navegador sem janela, roda cidades36.js e grava as cidades."""
import asyncio, base64, json, os, sys
from playwright.async_api import async_playwright
A = os.path.dirname(os.path.abspath(__file__)); JOGO = sys.argv[1]; URL = sys.argv[2] if len(sys.argv) > 2 else 'http://localhost:8767/index.html'; IMG = sys.argv[3] if len(sys.argv) > 3 else None
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); pg = await b.new_page(); pg.on('pageerror', lambda e: print('ERRO', e)); await pg.goto(URL); await pg.wait_for_function('typeof A!=="undefined"&&A.extra&&A.extra.castelo_aurora&&A.floors&&A.decor&&A.dthemes', timeout=60000); await pg.wait_for_timeout(1500)
        await pg.add_script_tag(path=A + '/cidades36.js'); base = open(A + '/base35.json').read(); r = json.loads(await pg.evaluate('b=>JSON.stringify(gera36(JSON.parse(b)))', base)); usados = set()
        for k, d in r['OUT'].items():
            t = f"/* {d['nome']} — gerada por ferramentas_arte/cenario/cidades36.py e editável no modo ADM (Editor da cidade). */\nregisterCity({json.dumps(d, ensure_ascii=False, separators=(',', ':'))});\n"; open(f'{JOGO}/js/data/cities/{k}.js', 'w').write(t); i = r['INF'][k]; usados |= set(i['usados']); print(k, len(t) // 1024, 'KB', i['n'], 'objetos', len(d['npcs']), 'NPCs', i['portas'], 'portas', i['alcance'], 'quadros', i['ms'], 'ms'); [print('   !', e) for e in i['E']]
        falta = await pg.evaluate("()=>Object.keys(A.extra).filter(k=>A.extra[k].at>1&&A.grupoObj[k]!=='salao')"); print('peças ainda não usadas:', [k for k in falta if 'x:' + k not in usados])
        if IMG:
            for k in r['OUT']: open(f'{IMG}/{k}.png', 'wb').write(base64.b64decode((await pg.evaluate("d=>{const M=buildCityMap(unzipObjs(d)),c=document.createElement('canvas');c.width=1920;c.height=1600;const g=c.getContext('2d');g.drawImage(M.mini,0,0,1920,1600);g.scale(.25,.25);for(const o of [...M.objs].sort((a,b)=>(chaoObj(a.s)?-1e6:0)+a.by-(chaoObj(b.s)?-1e6:0)-b.by))drawObj(g,o);g.fillStyle='#fff';g.font='bold 60px sans-serif';for(const z of M.zonas)g.fillText(z.n,z.r[0]*32,z.r[1]*32+60);g.fillStyle='#ff0';for(const n of M.npcs){g.fillRect(n.x*32,n.y*32,32,32)}return c.toDataURL('image/jpeg',.85)}", r['OUT'][k])).split(',')[1]))
        await b.close()
asyncio.run(main())
