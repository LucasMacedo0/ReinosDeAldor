#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Captura de todas as janelas de Reinos de Aldor (computador 1280x800 e celular 390x844)
para comparar ANTES e DEPOIS da reorganizacao em Vite + ES Modules.

  Guardar a base (o proprio script serve a pasta, somente leitura):
    python3 captura_ui.py --pasta /home/claude/repo/public --saida /home/claude/auditoria/base_ui
  Capturar a versao nova (servidor ja no ar, ex.: vite preview):
    python3 captura_ui.py --url http://localhost:4173/ --saida /tmp/nova_ui
  Comparar:
    python3 compara_ui.py /home/claude/auditoria/base_ui /tmp/nova_ui

Outras opcoes: --telas pc,cel   --so TEXTO (so cenas cujo nome contem TEXTO)   --porta 8910
  --modulos ARQ  jogo em ES Modules servido pelo `vite` (dev): ARQ = mapa_js.json (antigo -> novo)
  --ponte NOME   versao em modulos: window.NOME traz as funcoes/estado do jogo (getters e setters)
  --cascata      guarda tambem quais regras de CSS batem em cada elemento (usado na auditoria)
  --cobertura    anota no relatorio que chamada de openWin (arquivo:linha) abriu cada cena
  --mundo        fotos extras com o mundo (Canvas) aparecendo; nao entram na comparacao

Por cena ficam: NOME.png, NOME.html (DOM normalizado) e NOME.est.json.gz (estilo computado e
retangulo de cada elemento, com ::before e ::after). Congelados: relogio (Date, performance,
setTimeout, requestAnimationFrame), Math.random, crypto.randomUUID e animacoes de CSS. O canvas
do mundo e o minimapa ficam invisiveis. Tudo fora do servidor local e bloqueado (inclusive as
fontes do Google: as fotos usam a fonte reserva, igual nos dois lados).
O login offline de ADM (adm123) so existe no jogo local.
"""
import time, argparse, asyncio, gzip, hashlib, http.server, json, os, re, sys, threading, datetime, functools
from urllib.parse import urlparse

T0 = datetime.datetime(2026, 7, 15, 13, 7, 0, tzinfo=datetime.timezone.utc)   # 10h07 em Brasilia
TELAS = {'pc': (1280, 800), 'cel': (390, 844)}

INIT = r"""(()=>{
 // dois sorteios: um para a cena e outro para o que roda sozinho (quadros e temporizadores), para um nao baguncar o outro
 const S=[1,2]; let F=0; Math.random=()=>{let s=S[F]=S[F]+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
 window.__semente=n=>{S[0]=n|0;S[1]=n+99|0}; window.__fundo=f=>function(...a){const v=F;F=1;try{return f.apply(this,a)}finally{F=v}};
 try{crypto.randomUUID=()=>{const h=()=>Math.floor(Math.random()*65536).toString(16).padStart(4,'0');return h()+h()+'-'+h()+'-4'+h().slice(1)+'-8'+h().slice(1)+'-'+h()+h()+h()}}catch(e){}
 // o canvas do mundo nao aparece na foto: pular o desenho dele deixa a captura bem mais rapida
 for(const k of ['drawImage','fillRect','fill','stroke','fillText','strokeText','strokeRect','putImageData']){const f=CanvasRenderingContext2D.prototype[k];CanvasRenderingContext2D.prototype[k]=function(...a){if(!window.__mundo&&this.canvas.id==='cv')return;return f.apply(this,a)}}
 document.addEventListener('DOMContentLoaded',()=>{const e=document.createElement('style');e.id='__cap';e.textContent='#cv,#mini{visibility:hidden!important}*{caret-color:transparent!important}';document.head.append(e)});
})()"""

# roda depois do relogio falso instalado
INIT2 = r"""(()=>{for(const k of ['requestAnimationFrame','setTimeout','setInterval']){const f0=window[k];window[k]=function(f,...a){return f0.call(window,typeof f==='function'?__fundo(f):f,...a)}}})()"""

# ---------- cenas ----------
P1 = "{id:7,name:'Brianna',lvl:1234,cls:'mago'}"
NPC = lambda i, n, extra='': f"openNpc({{id:'{i}',n:'{n}',x:P.x,y:P.y{extra}}})"
ON = "window.ONLINE=true;ACCT.online=true;"   # so dentro da cena; api e olSend ja sao falsos
def cenas_jogador():
    C = []
    a = lambda n, js, ms=150, **k: C.append(dict(n=n, js=js, ms=ms, **k))
    a('hud_cidade', "uiCloseAll()")
    a('hud_menu_paineis', "layMenu()", depois="document.getElementById('layM').hidden=true")
    a('hud_editar_paineis', "layEdita(true);layGrip('chat',1)", depois="layEdita(false)")
    a('hud_grupo', "OL.me=1;OL.party=[{id:1,name:CH.name,cls:CH.cls,lvl:CH.lvl},{id:7,name:'Brianna',cls:'mago',lvl:1234},{id:8,name:'Caio',cls:'sacerdote',lvl:900}];PTY.v.set(7,{h:62,s:20,l:1234,m:olMap(),x:P.x+3,y:P.y,hp:5e5,n:'Vila Aurora',t:now});PTY.v.set(8,{h:21,s:0,l:900,m:'x',x:1,y:1,hp:1e5,n:'Porto',t:now});ptyDraw(1)")
    a('janela_grupo_membros', "openParty()", depois="OL.party=[];OL.me=0;ptyDraw(1)")
    a('hud_chat', "for(const [c,t] of [['global','Olá, pessoal!'],['sys','Aviso do sistema']])try{chatPush({ch:c,t,from:'Brianna',id:7,cls:'mago'})}catch(e){};log('Item épico!','loot','#b36bff');log('Perigo','r')")
    a('hud_evento_bonus', "SOC.ev={xp:2,drop:2,gold:1,until:Date.now()+36e5};evBar()", depois="SOC.ev=null;evBar()")
    a('hud_metas', "openMetas()")
    a('hud_tutorial', "startTutorial(true)", depois="CH.tut=99;document.getElementById('tut').hidden=true;document.getElementById('tutRing').hidden=true")
    a('hud_arauto', "banner('Cidade nova','Texto do aviso no alto')", ms=700)
    a('hud_dica_item', "openBag();{const c=document.querySelector('#winB [data-uid]');showItemTip(c,CH.inv[0])}", depois="hideItemTip()")
    a('hud_dica_magia', "document.querySelector('#slots .sl').dispatchEvent(new PointerEvent('pointerover',{bubbles:true,pointerType:'mouse'}))", ms=1200, depois="try{skTipOff()}catch(e){}")
    # menus e janelas do jogador
    for t in 'jogo graficos som controles conta'.split(): a('menu_'+t, f"openMenu('{t}')")
    a('menu_celular', "openCel()")
    a('menu_atalhos', "openKeys()"); a('menu_tudo', "openMore()")
    a('mochila_inventario', "bagTab='inv';openBag()")
    a('mochila_item', "bagTab='inv';openBag();{const c=document.querySelectorAll('#winB .i2grid [data-uid]')[2];c&&c.click()}")
    a('mochila_gemas', "bagTab='gems';openBag()"); a('mochila_materiais', "bagTab='mats';openBag()", depois="bagTab='inv'")
    a('mochila_venda_rapida', "openQuickSell()")
    for t in ('itens', 'gemas', 'mats'): a('mochila_auto_venda_'+t, f"openLootRules('{t}')")
    a('habilidades', "openSkills()"); a('macro', "openMacro(1)")
    a('roda', "openWheel()")
    a('missoes', "openMissions()"); a('historia', "openStory()"); a('hoje', "openHoje()")
    a('pets', "openPets()"); a('pets_adocao', "openPets(1)"); a('pets_evolucao', "openEvolution({n:'Mestra Frida'})"); a('pets_lado', "openLado(CH.pets.active)")
    for t in ('min', 'peixe', 'erva', 'alquimia', 'culinaria', 'horta'): a('profissoes_'+t, f"openProf('{t}')")
    a('mapa', "openMap()"); a('viagem', "openTravel()"); a('viagem_pedras', "openViagens()")
    a('dungeons', "openDungeons()"); a('minas', "openMines()")
    a('ranks', "openRanks()")
    for t in ('trajes', 'armas', 'entradas'): a('visual_guardaroupa_'+t, f"openWardrobe('{t}')")
    a('visual', "openVisual()"); a('visual_cosmeticos', "openCosmetics()"); a('visual_titulos', "openTitulos()"); a('aparencia', "openAppearance()", depois="try{CR=null;show('game')}catch(e){}")
    a('estilo', "openEstilo()"); a('estilo_pose', "openEstilo('pose')"); a('estilo_vitoria', "openEstilo('vitoria')"); a('estilo_balao', "openEstilo('balao')")
    a('novidades', "openNovidades(0)")
    # forja e joias
    a('forja', "openForge()")
    for i in range(1, 5): a(f'forja_aba{i}', f"openForge();{{const t=[...document.querySelectorAll('#winB .tabs button')];if(!t[{i}])throw Error('sem aba');t[{i}].click()}}", opc=1)
    a('joalheira', "openJeweler()")
    # cassino
    a('cassino', "openCasino('caixa')")
    for i in range(0, 4): a(f'cassino_aba{i}', f"openCasino();{{const t=[...document.querySelectorAll('#winB .tabs button')];if(!t[{i}])throw Error('sem aba');t[{i}].click()}}", opc=1)
    # torre, eventos, arena
    for t in ('subir', 'premios', 'loja', 'rank'): a('torre_'+t, f"openTorre('{t}')")
    a('torre_comprar', "torreDe().f=5000;torreDe().g=1e7;torreCompra(TORRE_LOJA.find(q=>q.a<=5000&&!torreDe().loja[q.id]).id)", opc=1)
    for t in ('agenda', 'premios', 'loja'): a('eventos_'+t, f"openEventos('{t}')")
    a('eventos_resultado', "evRecv({t:'evfim',id:'z',k:'chuva',p:42,pos:2,n:5,s:4,f:30,L:[['Caio',50],[CH.name,42],['Brianna',30]],fe:{s:4,n:1,w:{}}})")
    for t in ('pvp', 'bots'): a('arena_'+t, f"arTab='{t}';openArena()")
    # casa e fazenda
    a('casa_melhorias', "openHouseUpgrades()")
    for t in ('bigorna', 'caldeirao', 'fornalha', 'altar', 'bau', 'cama'): a('casa_'+t, f"openStation('{t}')")
    a('casa_estacao', "openCasaCfg()"); a('casa_festa', "openFesta()"); a('casa_mordomo', "openShop('mordomo',{n:'Mordomo'})"); a('casa_celeiro', "openBarn()")
    a('casa_vitrine', "openVitrine({id:'vitrine',x:1,y:1})"); a('casa_visita_importar', "ACCT.importAsked=0;{const c0=ACCT.chars;ACCT.chars=[];offerLocalImport();ACCT.chars=c0}", ms=1200, opc=1)
    a('fazenda_canteiro', "openPlot(0)"); a('fazenda_canteiro_bloqueado', "openPlot(farm().open)"); a('fazenda_sementes', "openSeedShop({n:'Dona Rosa'})")
    a('fazenda_canteiro_plantado', "farm().plots[1]={s:SEEDS[0].id,t:Date.now()-6e4,agua:0};openPlot(1)")
    # NPCs e lojas
    a('npc_pocoes', NPC('tobias', 'Tobias')); a('npc_comidas', NPC('marta', 'Marta')); a('npc_noel', NPC('noel', 'Noel')); a('npc_fala', NPC('zz', 'Bruno', ",fn:'fala'"))
    a('npc_loja', "openShop('suprimentos',{n:'Loja'})"); a('npc_lia', "openLia({id:'lia',n:'Dona Lia'})"); a('npc_mestre', "openMestre({id:'malakar',n:'Malakar'})")
    a('npc_rei', "openRei({id:Object.keys(REIS)[0],n:'Rei',rei:Object.keys(REIS)[0]})", opc=1)
    a('pesca_registro', "openFishLog()"); a('pesca_mercado', "openFishMarket({n:'Peixeiro'})"); a('pesca_iscas', "openBaitShop({n:'Isqueiro'})")
    # avisos
    a('aviso', "alertWin('Texto de aviso.')"); a('aviso_venda', "vendeCerto(CH.inv.filter(i=>i.r>=3),'sell',()=>{})"); a('aviso_desmonte', "vendeCerto(CH.inv.filter(i=>i.r>=3),'dis',()=>{})")
    a('aviso_fora', "showOffline({el:36e5*3,foi:36e5*3,d:DUNGEONS[0],floor:4,kills:1234,gold:99999,xp:123456,items:CH.inv.slice(0,4),frags:12,lv:2})")
    a('aviso_espec', "specConfirma(CLASSES[CH.cls].specs.find(s=>s.id!==CH.spec).id)"); a('aviso_roda_zerar', "rodaZera()")
    a('aviso_morte', "uiDead(true)", depois="uiDead(false)"); a('aviso_carregando', "uiLoading(true)", depois="uiLoading(false)")
    a('aviso_parado', "atuTela('Atualizando o jogo','Você volta sozinho para o mesmo lugar')", depois="document.getElementById('atuW').remove()")
    a('farm_fechado', "openFarm()")
    a('emotes', "openEmotes()"); a('presente_codigo', "openGift()")
    # ----- online com respostas falsas -----
    a('social_jogador', f"openPlayer({P1})"); a('social_conversa', f"SOC.dm[7]=[{{me:1,t:'Oi!'}},{{t:'Olá, tudo bem?'}}];openDm({P1})")
    a('social_amigos', ON+"await openFriends()", net=1); a('social_denuncia', f"openReport({P1})"); a('social_duelo', f"duelEscolhe({P1})")
    a('social_duelo_convite', "socRecv({t:'dinv',id:7,from:'Brianna',cls:'mago',lvl:1234,eq:true})"); a('social_presentear', ON+"await openPresentear({id:7,name:'Brianna'})", net=1)
    a('social_comparar', "await comparar({local:CH,name:'Eu',id:0})"); a('social_presente_recebido', "PRES.L=[{id:1,de:'Brianna',tipo:'cos',item:COSM[0].id}];presAbre()", depois="PRES.L=[]")
    a('social_chefe_cidade_fim', "wbEnd({id:1,name:'Dragao Antigo',win:1,pos:2,pct:.2,top:[{n:'Brianna',p:40},{n:CH.name,p:20}],ev:1})")
    a('social_festa_convite', "socRecv({t:'hfesta',id:7,from:'Brianna',ate:Date.now()+18e5})", opc=1); a('social_grupo_dungeon', "GDG.lastOpen={d:DUNGEONS[0].id,f:2,hostName:'Brianna',host:7,key:'k'};gInvite()", depois="GDG.lastOpen=null")
    a('social_backups', "await openRestore()"); a('social_invasao_fim', "ivFim({win:1,defesa:80,L:[{id:7,n:'Brianna',d:60,k:20},{id:OL.me||0,n:CH.name,d:40,k:12}]})", ms=1500)
    a('social_inspecionar', ON+f"inspect({P1});inspRecv({{t:'inspr',id:7,lvl:1234,d:inspSnap()}})", net=1)
    a('social_convite_grupo', "olRecv({t:'pinv',id:7,from:'Brianna'})", opc=1)
    a('grupo', "openParty()"); a('grupo_vaga', "openVaga(0)", net=1)
    a('partidas_raide', "openPartidas('raide')", net=1); a('partidas_batalha', "openPartidas('batalha')", net=1)
    a('partidas_sala', "SALA.L=[{id:'s1',k:'raide',n:5,nv:100,mem:[{id:OL.me,name:CH.name,cls:CH.cls,lvl:CH.lvl},{id:7,name:'Brianna',cls:'mago',lvl:1234}]}];openPartidas()", net=1, depois="SALA.L=[]")
    a('santuario_quests', "openQuests()", net=1); a('santuario_quest', "openQuest(Object.keys(QUESTS)[0])", net=1, opc=1)
    a('guilda_offline', "window.ONLINE=false;openGuilda()")
    a('guilda_sem_achar', ON+"GL.d=null;MOCKG=0;GNOVA.tab='achar';await openGuilda()", net=1)
    a('guilda_sem_criar', ON+"GNOVA.tab='criar';await openGuilda()", net=1)
    for t in ('geral', 'membros', 'exp', 'loja', 'cfg'): a('guilda_'+t, ON+f"MOCKG=1;await openGuilda('{t}')", net=1)
    a('guilda_membro', "guildaMembro(GL.d.mem[1])", net=1); a('guilda_convite', "openGuildaConv({de:'Brianna',nome:'Ordem do Falcao',icone:GPRE[1],gid:3})")
    a('guilda_salao_arrumar', "SALAO.d={pode:1,ouro:5e6,d:{},g:{id:1},demo:1};openArruma()", depois="SALAO.d=null;window.ONLINE=false;ACCT.online=false")
    # ----- cenarios -----
    a('hud_propriedade', "await enterCity(null,'casa')", ms=2500)
    a('hud_casa_construir', "try{YB.on=true;uiYard()}catch(e){}", depois="YB.on=false")
    a('hud_casa_dentro', "enterOwnHouse()", ms=2000)
    a('hud_minas', "try{leaveHouse()}catch(e){};await startRun(DUNGEONS.find(d=>d.mina)||DUNGEONS[0],1,'manual')", ms=2500)
    a('hud_dungeon', "await startRun(DUNGEONS[2],1,'manual');P.tgt=MONS[0]", ms=1500)
    a('mapa_dungeon', "openMap()"); a('dungeons_dentro', "openDungeons()")
    a('hud_dungeon_idle', "setMode('idle');uiMode()", depois="setMode('manual')")
    a('dungeon_farm_fechado', "openFarm()", opc=1); a('dungeon_farm_sem_tempo', "FARM.t=RELOGIO.agora();FARM.v=0;openFarm()", opc=1, depois="FARM.t=0")
    a('hud_combo', "for(let i=0;i<4;i++)MONS[0]&&dmgMon(MONS[0],10,{})", ms=600)
    a('hud_chefe', "RUN.floor=10;MONS=[];try{await loadFloor()}catch(e){}", ms=1500)
    a('hud_torre', "leaveRun();await torreEntra()", ms=3000); a('hud_torre_bencao', "torreBencao()", ms=500, depois="document.querySelector('#torB button')&&document.querySelector('#torB button').click()")
    a('torre_fim', "torreFim('O tempo acabou')", ms=2500, depois="if(RUN)torreSai(1)")
    a('hud_arena', "startArena(1)", ms=4500); a('arena_vitoria', "arenaEnd(true)", ms=2000, depois="leaveArena()")
    # ----- partidas, quests e eventos: mensagens do servidor imitadas -----
    PES = "[{id:OL.me=1,name:CH.name,cls:CH.cls,lvl:CH.lvl,time:0},{id:7,name:'Brianna',cls:'mago',lvl:1234,time:0},{id:8,name:'Caio',cls:'sacerdote',lvl:900,time:1}]"
    RES = "[{id:1,name:CH.name,time:0,dmg:9e5,heal:1e4,tank:5e5,esq:3,mortes:1,kills:4,tor:2,caps:1},{id:7,name:'Brianna',time:0,dmg:7e5,heal:9e5,tank:1e5,esq:5,mortes:0,kills:2,tor:1,caps:0},{id:8,name:'Caio',time:1,dmg:3e5,heal:4e5,tank:2e5,esq:1,mortes:2,kills:1,tor:0,caps:0}]"
    SAI = "PT=null;OL.pvp=null;OL.me=0;CH._pvp=0;CH._eqLvl=0;ptPanel();medHud();await enterCity(null,'aurora')"
    a('partida_raide', f"await ptStart({{k:'raide',id:'p1',n:5,ch:RAIDES[5].chefe,nv:100,em:0,min:6e5,rev:5,mhp:1e6,at:[18,40],selos:[],P:{PES}}})", ms=2500, opc=1)
    a('partida_raide_medidor', "medRecv({L:[[1,9e5,1e4,5e5],[7,7e5,9e5,1e5],[8,3e5,4e5,2e5]]})", opc=1)
    a('partida_raide_fim', f"ptFim({{k:'raide',n:5,nv:100,win:0,hp:.3,tempo:2e5,L:{RES}}})", ms=2500, opc=1, depois=SAI)
    a('partida_batalha', f"await ptStart({{k:'batalha',id:'p2',em:0,min:6e5,time:0,at:[6,24],base:[[6,24],[89,24]],torres:[[27,12],[48,24],[68,36]],alvo:1000,am:0,S:{PES}}})", ms=2500, opc=1)
    a('partida_batalha_fim', f"ptFim({{k:'batalha',win:1,pts:[1000,640],tempo:3e5,L:{RES}}})", ms=2500, opc=1, depois=SAI)
    a('partida_quest', f"{{const q=Object.keys(QUESTS)[0];await ptStart({{k:'quest',id:'p3',n:3,ch:q,nv:100,em:0,min:6e5,rev:0,mhp:1e6,at:[18,60],selos:[],et:0,P:{PES}}})}}", ms=2500, opc=1)
    a('partida_quest_fim', f"ptFim({{k:'quest',q:Object.keys(QUESTS)[0],tempo:3e5,tent:0,nv:100,qs:null,pr:{{gold:5000}},L:{RES}}})", ms=3500, opc=1, depois=SAI)
    a('pvp_fim', "OL.pvp={oppSnap:{id:7,name:'Brianna'},id:'t'};pvpEnd({win:1,pts:12})", ms=2500, opc=1, depois="OL.pvp=null")
    a('hud_invasao', "ivRecv({k:'ini'})", ms=1200, opc=1, depois="IV.on=0;IV.est=null;try{ivPainel()}catch(e){}")
    a('hud_evento_quiz', "await enterCity(null,'valdoria');uiCloseAll();EVT.e={id:'t1',k:'quiz',ini:evT()-3e4,fim:evT()+3e5};EVT.on=1;EVT.p=12;EVT.d={};EV_PASSO.quiz(evT());evHud()", ms=800, opc=1)
    a('hud_evento_corrida', "EVT.e={id:'t2',k:'corrida',ini:evT()-3e4,fim:evT()+3e5};EVT.on=1;EVT.p=30;EVT.d={};evHud()", ms=800, opc=1, depois="EVT.on=0;EVT.e=null;evHud()")
    a('eventos_comprar', "festaDe().s=99999;openEventos('loja');document.querySelector('#winB [data-tc]').click()", opc=1)
    a('hud_queda', "quedaMostra({L:[{n:'Goblin',p:.3,k:'m',v:100,t:now-900},{n:'Dragão',p:.7,k:'a',v:900,t:now}]})", opc=1, depois="document.getElementById('quedaH').hidden=true")
    a('aviso_fora_mina', "showOffline({el:36e5*3,mine:[['ferro',12]].filter(([k])=>MATS[k]).concat([[Object.keys(MATS)[0],5]])})", opc=1)
    a('roda_distribuida', "CH.wheel={core:0};rodaIgual(CH);calcStats(CH);openWheel()", opc=1)
    a('roda_zerar', "rodaZera()", opc=1)
    a('pets_trocar_lado', "CH.pets.owned[CH.pets.active].lado='som';CH.pets.owned[CH.pets.active].lvl=2000;await openLado(CH.pets.active)", opc=1, depois="delete CH.pets.owned[CH.pets.active].lado")
    a('npc_conversa', "openNpc({id:'bruno',n:'Bruno',x:P.x,y:P.y})", opc=1)
    a('pvp_resultado', "OL.pvp={oppSnap:{id:7,name:'Brianna'},id:'t'};pvpEnd({win:0,pts:-8})", ms=3500, opc=1, depois="OL.pvp=null")
    a('casa_celeiro_com_animais', "farmA().push(...Object.keys(FA_TYPES).slice(0,3).map(t=>({t,last:Date.now()-9e6,n:'Bia'})));openBarn()", opc=1, depois="farmA().length=0")
    a('cassino_cartas', "openCasino('cartas');{const b=document.querySelector('#winB .gbtn');b&&b.click()}", ms=600, opc=1)
    a('casa_vitrine_visita', "VIS={ch:{name:'Brianna'},uid:7};openVitrine({id:'vitrine',x:1,y:1})", opc=1, depois="VIS=null")
    a('viajante_dica', "{const id=Object.keys(ROTAS)[0];await enterCity(null,id);NPC_FN.dica[1]({n:'Viajante',x:P.x,y:P.y})}", ms=800, opc=1, depois="await enterCity(null,'aurora')")
    a('presente_codigo_recebido', "{const a0=api;api=async()=>({reward:{gold:5000,fichas:100}});openGift();const i=document.querySelector('#winB input');i.value='ALDOR2026';document.querySelector('#winB .gbtn').click();await new Promise(r=>setTimeout(r,50));api=a0}", opc=1)
    a('aviso_versao_nova', "{const d=document.createElement('button');d.id='newV';d.className='gbtn';d.style.cssText='position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:900';d.textContent='Nova versão do jogo — clique para atualizar';document.body.appendChild(d)}", depois="document.getElementById('newV').remove()")
    a('aviso_volume', "document.getElementById('volB').click()", opc=1, depois="document.getElementById('volB').click()")
    a('aviso_outra_aba', "{const s=CLOUD.stop;CLOUD.stop=false;cloudHalt('Jogo aberto em outra aba','Continue por lá ou traga para cá.');CLOUD.stop=s}", opc=1, depois="document.getElementById('haltW').remove()")
    return C

# cada bloco abre um navegador novo: libera memoria e um erro num bloco nao estraga os outros
BLOCOS = ['hud_cidade', 'menu_jogo', 'roda', 'visual_guardaroupa_trajes', 'forja', 'casa_melhorias', 'aviso', 'social_jogador', 'hud_propriedade', 'hud_torre', 'partida_raide', 'partida_batalha', 'partida_quest', 'adm_hud', 'adm_lojas', 'adm_editor_cidade', 'adm_editor_dungeon_mapa']
def em_blocos(L):
    B = []
    for i, c in enumerate(L):
        if not B or c['n'] in BLOCOS: B.append([])
        B[-1].append((i, c))
    return B

def cenas_adm():
    C = []
    a = lambda n, js, ms=150, **k: C.append(dict(n='adm_'+n, js=js, ms=ms, **k))
    a('hud', "uiCloseAll()")
    for t in ['Servidor', 'Números', 'Eventos', 'Códigos', 'Denúncias', 'Personagem', 'Itens', 'Mundo', 'Testes', 'Monstros', 'Editores', 'Contas', 'Comandos']:
        n = t.lower().translate(str.maketrans('úóç', 'uoc')).replace('ê', 'e').replace('ú', 'u')
        a('painel_'+n, f"openAdm('{t}')")
    a('painel_servidor_online', "window.ONLINE=true;ACCT.online=true;openAdm('Servidor')", net=1, ms=700)
    a('painel_eventos_online', "openAdm('Eventos')", net=1, ms=700); a('painel_codigos_online', "openAdm('Códigos')", net=1, ms=700); a('painel_denuncias_online', "openAdm('Denúncias')", net=1, ms=700, depois="window.ONLINE=false;ACCT.online=false")
    a('lojas', "openShopList()"); a('loja_editor', "openShopEditor(Object.keys(SHOPS_BASE)[0])"); a('item_atributos', "openItemEd(CH.inv[0]&&CH.inv[0].uid)")
    a('cores', "openTheme()"); a('importar_sprite', "openSpriteImport()"); a('quests', "openQuestAdm()", opc=1)
    a('editor_dungeon', "uiCloseAll();openDunEd(DUNGEONS[0].id)", ms=900, depois="document.getElementById('dunEd').hidden=true;document.getElementById('dunEd').innerHTML='';try{closeDunEd()}catch(e){}")
    a('editor_cidade', "await openCityEd()", ms=900)
    for i in range(1, 9): a(f'editor_cidade_aba{i}', f"{{const t=[...document.querySelectorAll('#cityEd [data-tab]')];if(!t[{i}])throw Error('sem aba');t[{i}].click()}}", opc=1)
    a('editor_cidade_codigo', "{const t=[...document.querySelectorAll('#cityEd [data-tab]')];document.querySelector('#ceCode').click()}", opc=1)
    a('editor_cidade_nova', "newCityDialog()", depois="try{closeCityEd()}catch(e){}")
    a('editor_dungeon_mapa', "openDunEd(DUNGEONS[0].id);await dunLiveStart()", ms=2000, opc=1, depois="try{dunLiveStop(false)}catch(e){};try{closeDunEd()}catch(e){};document.getElementById('dunEd').hidden=true")
    return C

MOCK = r"""
var MOCKG=0; olSend=()=>true; cloudFlush=async()=>{}; cloudSave=()=>{};
api=async(p,o)=>{const k=String(p).split('?')[0], L=[{id:7,name:'Brianna',cls:'mago',lvl:1234}], t=Date.now();
 if(k==='friends')return{asks:[{id:9,name:'Davi'}],friends:[{id:7,name:'Brianna',lvl:1234,st:1,on:{name:'Brianna',cls:'mago',lvl:1234,map:'c:aurora'}},{id:8,name:'Caio',lvl:20,st:1,on:null},{id:10,name:'Eva',lvl:3,st:0,on:null}]};
 if(k==='guildas')return[{id:1,nome:'Ordem do Falcao',icone:GPRE[1],lvl:5,n:12,vagas:20,modo:0},{id:2,nome:'Lobos',icone:GPRE[4],lvl:2,n:15,vagas:15,modo:1}];
 if(k==='guilda'){if(!MOCKG)return{g:null,conv:[{id:3,nome:'Corvos',icone:GPRE[3],lvl:4}],ped:[2],esp:0,cfg:{criar:{lvl:50,ouro:1e6},cargos:['Membro','Recrutador','Oficial','Sub-líder','Líder']}};
  return{cfg:{criar:{lvl:50,ouro:1e6},cargos:['Membro','Recrutador','Oficial','Sub-líder','Líder']},ped:[{id:11,n:'Fabio',l:33}],g:{id:1,nome:'Ordem do Falcao',icone:GPRE[1],aviso:'Reuniao as 20h',lvl:5,xp:4200,prox:9000,max:30,sobe:0,custo:5e5,tempo:36e5,ouro:2e6,bonus:2.5,ben:null,benCusto:1e5,bens:[{k:'xp',n:'Sabedoria',b:{xp:10}},{k:'gold',n:'Fortuna',b:{gold:10}}],sem:3000,vagas:20,modo:1},
   eu:{cargo:4,doou:1000,doaMax:1e6,moedas:55,exp:{resta:54e5}},metas:[{v:1000,p:5,ok:1},{v:2500,p:10,ok:0},{v:9000,p:20,ok:0}],log:[{ts:t-6e5,txt:'Brianna doou 1.000 de ouro'}],
   mem:[{id:OL.me,n:CH.name,l:CH.lvl,c:CH.cls,cargo:4,on:1,contrib:900,sem:100},{id:7,n:'Brianna',l:1234,c:'mago',cargo:2,on:1,contrib:500,sem:60},{id:8,n:'Caio',l:20,c:'sacerdote',cargo:0,on:0,v:t-864e5,contrib:5,sem:0}],
   loja:[{id:'a',n:'Caixa de gemas',i:'cut-diamond',p:20,l:1,nv:1,q:3,foi:1},{id:'b',n:'Elixir',i:'health-potion',p:90,l:9,nv:1,q:1,foi:0},{id:'c',n:'Selo',i:'star-medal',p:10,l:1,nv:1,q:1,foi:1}]}}
 if(k==='presentes')return{nome:'Brianna',cls:'mago',tem:[],L:[],precos:{of:Object.fromEntries(TRAJES.filter(t=>t.p).map(t=>[t.id,t.p])),cos:Object.fromEntries(COSM.map(c=>[c.id,c.p||100]))}};
 if(k==='backups')return{chars:[{id:'c9',name:'Antigo',lvl:80,deleted:t-864e5}],old:[],backups:[{bid:1,name:CH.name,lvl:50,created:t-36e5,why:'automatica'}]};
 if(k==='admin/stats')return{online:[{id:7,name:'Brianna',login:'bri',map:'c:aurora',lvl:1234,cls:'mago'}],day:40,users:300,chars:420,top:99999,reports:1,flags:1,log:[],boss:null,audit:[],ev:null};
 if(k==='admin/invasao')return{horas:['12:00','20:00'],on:false}; if(k==='admin/codes')return[{code:'ALDOR2026',uses:3,max:10,expires:0,reward:{gold:5000,fichas:100}}];
 if(k==='admin/reports')return[{id:1,target_name:'Zed',tlogin:'zed',target_id:5,by_name:'Caio',ts:t-9e5,why:'Xingou no chat',done:0,log:'[]',chat:'[]'}]; if(k==='admin/flags')return[{user_id:5,name:'Zed',login:'zed',what:'ouro demais',ts:t-9e5}];
 if(k==='ranks')return{L:[{p:1,n:'Brianna',c:'mago',l:1234,v:99,id:'x',uid:7}],eu:null}; throw Error('sem resposta falsa para '+k)};
"""

PREP = r"""
UID=900000;CH.lvl=6000;CH.gold=987654321;CH.fichas=54321;CH.ph=120;CH.pm=80;CH.kills=4321;
CH.pets.owned[PETS[0].id]={lvl:35};CH.pets.owned[PETS[1].id]={lvl:120};CH.pets.active=PETS[1].id;
for(const k in MATS)CH.mats[k]=250;for(const g of GEMS)for(const t of [1,3,5])CH.gems[g.id+'_'+t]=4;
CH.inv=[];SLOTS.forEach((z,i)=>{const it=genItem(6000,CH.cls,{slot:z.id,r:4});it.ref=i;CH.eq[z.id]=it});for(let i=0;i<18;i++)CH.inv.push(genItem(5800+i*10,CH.cls,{slot:SLOTS[i%SLOTS.length].id,r:i%6}));
CH.tits=[TITULOS()[0].n];CH.tut=99;$('tut').hidden=true;$('tutRing').hidden=true;CH.apr=null;CH.tits.length;calcStats(CH);P.hp=STATS.mhp;P.mp=STATS.mmp;refreshLook();uiSkills();saveAcct();
CFG.mute=true;WX.type='clear';
"""

COLETA = r"""(casc)=>{
 const nos=[],novos={},R=window.__capR||(window.__capR={m:new Map,n:0,s:new Map});
 for(const a of document.getAnimations()){try{const t=a.effect&&a.effect.getComputedTiming();if(t&&t.endTime===Infinity){a.pause();a.currentTime=0}else a.finish()}catch(e){}}
 const guarda=(el,ps)=>{const c=getComputedStyle(el,ps);if(ps&&(c.content==='none'||c.content==='normal'))return -1;let t='';const N=[...c].sort();for(const p of N)t+=p+':'+c.getPropertyValue(p)+';';   /* em ordem: o navegador lista as --variaveis em ordem sorteada */
 let k=0,h=0x9dc5,g=0x1b3;for(let i=0;i<t.length;i++){const q=t.charCodeAt(i);h=Math.imul(h^q,2654435761);g=Math.imul(g^q,1597334677)}h=Math.imul(h^h>>>16,2246822507)^Math.imul(g^g>>>13,3266489909);g=Math.imul(g^g>>>16,2246822507)^Math.imul(h^h>>>13,3266489909);k=(g>>>0).toString(36)+(h>>>0).toString(36);if(!R.m.has(k)){R.m.set(k,1);novos[k]=t}return k};
 const cam=el=>{const o=[];for(let e=el;e&&e!==document.body;e=e.parentElement){let s=e.tagName.toLowerCase();if(e.id)s+='#'+e.id;else{if(e.classList.length)s+='.'+[...e.classList].join('.');let i=1,q=e;while(q=q.previousElementSibling)i++;s+=':'+i}o.unshift(s);if(e.id)break}return o.join('>')};
 const vai=el=>{if(/^(SCRIPT|STYLE|LINK|NOSCRIPT)$/.test(el.tagName))return;const c=getComputedStyle(el);if(c.display==='none')return;const r=el.getBoundingClientRect();nos.push([cam(el),guarda(el),guarda(el,'::before'),guarda(el,'::after'),Math.round(r.x*10)/10,Math.round(r.y*10)/10,Math.round(r.width*10)/10,Math.round(r.height*10)/10]);for(const f of el.children)vai(f)};
 for(const e of document.body.children)vai(e);
 const cl=document.body.cloneNode(true);cl.querySelectorAll('script,style,link').forEach(e=>e.remove());
 const fmt=(n,d)=>{let o='';for(const c of n.childNodes){if(c.nodeType===3){const t=c.data.replace(/\s+/g,' ').trim();if(t)o+='  '.repeat(d)+t+'\n'}else if(c.nodeType===1){const at=[...c.attributes].map(a=>a.name+'="'+a.value.replace(/"/g,'&quot;')+'"').sort().join(' ');o+='  '.repeat(d)+'<'+c.tagName.toLowerCase()+(at?' '+at:'')+'>\n'+fmt(c,d+1)}}return o};
 let sig=null;
 if(casc){ // que regras batem em cada elemento
  if(!R.reg){R.reg=[];const lim=s=>s.replace(/::?(before|after|placeholder|-webkit-[\w-]+|-moz-[\w-]+|marker|backdrop|selection|file-selector-button)(\([^)]*\))?/g,'').replace(/:(hover|focus-visible|focus-within|focus|active|disabled|checked|open)(?![\w-])/g,'')||'*';
   [...document.styleSheets].forEach(f=>{if(!f.href||!f.href.includes('/css/'))return;const arq=f.href.split('/').pop().split('?')[0];let n=0;const anda=(L,md)=>{for(const r of L){if(r.type===4){const i=n++;anda(r.cssRules,[...md,r.media.mediaText])}else if(r.type===1){const id=arq+'#'+n++;const S=[];let dep=0,b='';for(const ch of r.selectorText){if(ch==='('||ch==='[')dep++;if(ch===')'||ch===']')dep--;if(ch===','&&!dep){S.push(b.trim());b=''}else b+=ch}S.push(b.trim());S.forEach((s,j)=>R.reg.push({id:id+'.'+j,s,l:lim(s).replace(/([>+~ ]|^)(?=$|[>+~ ])/g,m=>m===' '||m===''?m:m+'*'),md}))}else n++}};anda(f.cssRules,[])})}
  const M=new Map;for(const q of R.reg){if(q.md.some(m=>!matchMedia(m).matches))continue;let E;try{E=document.querySelectorAll(q.l)}catch(e){continue}for(const e of E){(M.get(e)||M.set(e,[]).get(e)).push(q.id)}}
  sig=[];for(const [e,L] of M){const t=L.join(' ');if(!R.s.has(t)){R.s.set(t,1);sig.push([cam(e),t])}}
 }
 nos.unshift(['body',guarda(document.body),-1,-1,0,0,innerWidth,innerHeight]);return{nos,novos,html:'<body'+(document.body.className?' class="'+[...document.body.classList].sort().join(' ')+'"':'')+'>\n'+fmt(cl,1),sig}}"""

def servir(pasta, porta):
    class H(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
        def end_headers(self): self.send_header('Cache-Control', 'no-store'); super().end_headers()
    s = http.server.ThreadingHTTPServer(('127.0.0.1', porta), functools.partial(H, directory=pasta))
    threading.Thread(target=s.serve_forever, daemon=True).start(); return s

class Cap:
    def __init__(s, a, url): s.a, s.url, s.rel = a, url, []
    async def ev(s, js):
        corpo = f"async()=>{{{js}\n}}"
        if s.a.ponte: corpo = f"async()=>{{const f=new Function('__b','with(__b){{return (async()=>{{'+{json.dumps(js)}+'\\n}})()}}');return f(window[{json.dumps(s.a.ponte)}])}}"
        t = asyncio.create_task(s.pg.evaluate(corpo)); n = 0; await asyncio.wait([t], timeout=.15)
        while not t.done() and n < 400:   # anda o relogio falso enquanto o jogo carrega imagens
            await asyncio.wait([t], timeout=.03)
            if not t.done(): await s.pg.clock.run_for(50)
            n += 1
        if not t.done(): t.cancel(); raise TimeoutError('a cena nao terminou')
        v = await t
        # o numero de passos depende da pressa do computador: completa ate um valor redondo (1, 2, 4, 8 ou 20 s)
        if n: await s.pg.clock.run_for(next(q for q in (20, 40, 80, 160, 400) if q >= n) * 50 - n * 50 + 1)
        return v
    async def quieto(s, ms):
        await s.pg.clock.run_for(ms); await s.pg.wait_for_load_state('networkidle')
        await s.pg.evaluate("()=>Promise.all([...document.images].filter(i=>!i.complete).map(i=>new Promise(r=>{i.onload=i.onerror=r})))")
        await asyncio.sleep(.06); await s.pg.clock.run_for(100)
    async def foto(s, nome, extra=None):
        d = s.dir; r = await s.pg.evaluate(COLETA, s.a.cascata); s.tab.update(r['novos'])
        open(f'{d}/{nome}.html', 'w').write(r['html'])
        with gzip.GzipFile(f'{d}/{nome}.est.json.gz', 'wb', mtime=0) as f: f.write(json.dumps(r['nos'], ensure_ascii=False).encode())
        if r['sig']: s.sig += [[nome] + q for q in r['sig']]
        await s.pg.screenshot(path=f'{d}/{nome}.png')
        if s.a.mundo and nome.startswith('hud_'):
            await s.pg.evaluate("()=>{window.__mundo=1;document.getElementById('__cap').disabled=true}"); await s.pg.clock.run_for(50); await s.pg.screenshot(path=f'{d}/mundo_{nome}.png'); await s.pg.evaluate("()=>{document.getElementById('__cap').disabled=false;window.__mundo=0}")
        return len(r['nos'])
    async def cena(s, c, i):
        n0, r = len(s.err), dict(cena=c['n'], tela=s.tela, ok=1)
        try:
            await s.pg.evaluate(f"()=>__semente({hashn(c['n'])})")
            await s.pg.clock.pause_at(T0 + datetime.timedelta(minutes=10 + i))   # cada cena tem sempre a mesma hora
            if c.get('net'): await s.ev("window.__ws=OL.ws;OL.ws={readyState:1,send(){},close(){}}")
            await s.ev(f"UID={1000000 + i * 1000}"); await s.ev(c['js']); await s.quieto(c['ms']); r['nos'] = await s.foto(c['n'])
            r['janela'] = await s.pg.evaluate("()=>{const w=document.getElementById('win');return w.hidden?null:document.getElementById('winT').textContent}")
            if s.a.cobertura: r['abriu'] = await s.pg.evaluate('()=>__abriu.splice(0)')
        except Exception as e:
            if re.search('crash|closed', str(e)): raise
            r.update(ok=0, erro=str(e).split('\n')[0][:240], opcional=c.get('opc', 0))
        try:
            await s.ev("if(OL.ws&&!OL.ws.addEventListener)OL.ws=null;uiCloseAll();" + c.get('depois', ''))
        except Exception as e: r['erro_fechar'] = str(e).split('\n')[0][:200]
        L = [e for e in s.err[n0:]]
        if L: r['console'] = L[:4]
        if c.get('nota'): r['nota'] = c['nota']
        s.rel.append(r)
        if not r['ok'] or L: print(' ', '!!' if not r['ok'] else '--', s.tela, c['n'], r.get('erro', ''), L[:2], flush=True)
    async def modulos(s, cx):
        # jogo em ES Modules (vite dev): cada modulo ganha, so nesta captura, a exportacao e o $set_ dos seus nomes globais;
        # depois (abre_modulos) cada nome vira window.NOME, e as cenas funcionam sem mudar nada
        mapa = json.load(open(s.a.modulos)); donos = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'globais.json')))['donos']; s.por = {}
        for n, f in donos.items(): s.por.setdefault('/' + mapa['public/' + f].replace('client/', '', 1), []).append(n)
        async def poe(r):
            c = urlparse(r.request.url).path
            if c not in s.por: return await r.fallback()
            q = await r.fetch(); t = await q.text(); tem = set(re.findall(r'export\s+(?:async\s+)?(?:function\*?|const|let|var|class)\s+([\w$]+)', t))
            for b in re.findall(r'export\s*\{([^}]*)\}', t): tem |= {x.split(' as ')[-1].strip() for x in b.split(',')}
            t += '\n' + ''.join(f'export {{ {n} }};' for n in s.por[c] if n not in tem) + ''.join(f'export function $set_{n}(v){{{n}=v}}' for n in s.por[c] if '$set_' + n not in tem)
            await r.fulfill(response=q, body=t)
        await cx.route('**/src/**', poe)
    async def abre_modulos(s):
        f = await s.pg.evaluate("async por=>{const L=[];for(const [u,N] of Object.entries(por)){const m=await import(u);for(const n of N)try{Object.defineProperty(window,n,{configurable:true,get:()=>m[n],set:v=>m['$set_'+n](v)})}catch(e){L.push(n)}}return L}", s.por)
        if f: print('  sem acesso a:', f[:8], flush=True)
    async def sessao(s, p, tela, adm, bloco, prim, ult):
        w, h = TELAS[tela]; s.tela, s.dir = tela, f'{s.a.saida}/{tela}'; os.makedirs(s.dir, exist_ok=True); cel = tela == 'cel'
        b = await p.chromium.launch(executable_path=s.a.chrome or None, args=['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--no-first-run', '--font-render-hinting=none', '--disable-lcd-text'])
        s.b = b
        cx = await b.new_context(viewport=dict(width=w, height=h), is_mobile=cel, has_touch=cel, locale='pt-BR', timezone_id='America/Sao_Paulo', service_workers='block')
        host = urlparse(s.url).netloc
        async def rota(r): await (r.continue_() if urlparse(r.request.url).netloc == host or r.request.url.startswith(('data:', 'blob:')) else r.abort())
        await cx.route('**/*', rota)
        if s.a.modulos: await s.modulos(cx)
        s.pg = pg = await cx.new_page(); s.err = []
        pg.on('pageerror', lambda e: s.err.append('ERRO ' + str(e)[:200])); pg.on('console', lambda m: m.type == 'error' and 'Failed to load resource' not in m.text and s.err.append(m.text[:200]))
        await pg.add_init_script(INIT); await pg.clock.install(time=T0); await pg.add_init_script(INIT2); await pg.goto(s.url)
        await pg.wait_for_function("()=>document.getElementById('load').hidden&&!document.getElementById('login').hidden", timeout=90000)
        if s.a.modulos: await s.abre_modulos()
        await pg.clock.pause_at(T0 + datetime.timedelta(minutes=5)); await pg.evaluate("()=>__semente(1)"); s.ms = 0
        quer = lambda n: not s.a.so or any(q in n for q in s.a.so.split(','))
        async def tela0(n):
            if quer(n): await s.quieto(300); await s.foto(n); s.rel.append(dict(cena=n, tela=tela, ok=1))
        if prim:
            await tela0('login_offline')
            await pg.evaluate("()=>{lOn.hidden=false;lOff.hidden=true}"); await tela0('login_online'); await pg.evaluate("()=>lTabUp.click()"); await tela0('login_criar_conta'); await pg.evaluate("()=>{lTabIn.click();lOn.hidden=true;lOff.hidden=false}")
        await pg.evaluate("([u,s])=>{lUser.value=u;lPass.value=s;lGo.click()}", ['adm123', 'adm123'] if adm else ['captura', ''])
        for _ in range(40):
            await pg.clock.run_for(50); await asyncio.sleep(.03)
            if await pg.evaluate("()=>!document.getElementById('chars').hidden"): break
        if prim: await tela0('personagens_vazio')
        await pg.evaluate("()=>cNew.click()"); await s.quieto(400)
        await pg.evaluate("()=>{document.querySelector('[data-cls=guerreiro]').click()}"); await s.quieto(300)
        if prim: await tela0('criar_personagem')
        await pg.evaluate("()=>{crName.value='Heroi Teste';crName.dispatchEvent(new Event('input',{bubbles:true}));crGo.click()}")
        for _ in range(600):
            await pg.clock.run_for(50); await asyncio.sleep(.03)
            if await s.ev("return !!(P&&MAP&&SCREEN==='game')"): break
        await s.quieto(1500)
        await pg.clock.pause_at(T0 + datetime.timedelta(minutes=8)); await pg.evaluate("()=>__semente(777)"); await s.ev(PREP)
        # as respostas falsas trocam funcoes globais do jogo, por isso rodam como script comum
        if s.a.ponte: await s.ev(MOCK.replace('var MOCKG=0;', '__b.MOCKG=0;'))
        else: await pg.add_script_tag(content=MOCK)
        if s.a.cobertura: await pg.add_script_tag(content="{const w0=openWin;window.__abriu=[];openWin=function(...a){__abriu.push(...(new Error().stack.match(/js\\/[\\w\\/.]+\\.js[^:]*:\\d+/g)||[]).slice(0,4).map(x=>x.replace(/\\?[^:]*/,'')));return w0.apply(this,a)}}")
        
        for _ in range(8): await pg.clock.fast_forward(1000)
        await s.quieto(300); await s.ev("uiCloseAll()"); await s.quieto(300)   # 8 s: a janela Novidades abre sozinha e e fechada aqui
        for i, c in bloco:
            if quer(c['n']) or c.get('sempre'): await s.cena(c, i)
        if ult and quer('personagens'):
            await s.ev("uiCloseAll();try{leaveArena()}catch(e){};saveAcct();CH=null;P=null;MAP=null;RUN=null;bootChars()"); await tela0('personagens_lista')
            await pg.evaluate("()=>cDel.click()"); await tela0('personagens_excluir')
        await b.close()

def hashn(n): return int(hashlib.md5(n.encode()).hexdigest()[:7], 16)

async def captura(a):
    from playwright.async_api import async_playwright
    srv = None; url = a.url
    if not url: srv = servir(a.pasta, a.porta); url = f'http://localhost:{a.porta}/index.html'
    os.makedirs(a.saida, exist_ok=True); s = Cap(a, url)
    for t in a.telas.split(','):
        s.sig = []; s.tab = {}
        s.dir = f'{a.saida}/{t}'
        for adm in (False, True):
            B = em_blocos(cenas_adm() if adm else cenas_jogador())
            for k, bloco in enumerate(B):
                prim, ult = not adm and k == 0, not adm and k == len(B) - 1
                nomes = [c['n'] for _, c in bloco] + ['login_offline', 'login_online', 'login_criar_conta', 'personagens_vazio', 'criar_personagem'] * prim + ['personagens_lista', 'personagens_excluir'] * ult
                if a.so and not any(q in n for q in a.so.split(',') for n in nomes): continue
                print('==', t, 'ADM' if adm else 'jogador', f'bloco {k + 1}/{len(B)}: {bloco[0][1]["n"]}', flush=True)
                for vez in range(5):   # se o navegador morrer (memoria), refaz so este bloco
                    n0 = len(s.rel)
                    try:
                        t0 = time.time()
                        async with async_playwright() as p: await s.sessao(p, t, adm, bloco, prim, ult)
                        print(f'   {time.time() - t0:.0f} s', flush=True); break
                    except Exception as e:
                        print('  navegador caiu, tentando de novo:', str(e).split('\n')[0][:160], flush=True); del s.rel[n0:]; await asyncio.sleep(10)
                else: s.rel += [dict(cena=n, tela=t, ok=0, erro='navegador caiu 5 vezes') for n in nomes]
        tp = f'{s.dir}/_estilos.json.gz'
        if a.so and os.path.exists(tp): s.tab = {**json.loads(gzip.open(tp).read()), **s.tab}
        with gzip.GzipFile(tp, 'wb', mtime=0) as f: f.write(json.dumps(s.tab, ensure_ascii=False).encode())
        if a.cascata: json.dump(s.sig, open(f'{s.dir}/_cascata.json', 'w'))
    if srv: srv.shutdown()
    json.dump(s.rel, open(f'{a.saida}/relatorio.json', 'w'), ensure_ascii=False, indent=1)
    ok = [r for r in s.rel if r['ok']]; print(f'cenas prontas: {len(ok)} de {len(s.rel)}'); [print('  sem foto:', r['tela'], r['cena'], r['erro']) for r in s.rel if not r['ok']]
    if len(ok) < len(s.rel): sys.exit(1)

if __name__ == '__main__':
    q = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    q.add_argument('--url'); q.add_argument('--pasta', default='/home/claude/repo/public'); q.add_argument('--porta', type=int, default=8910); q.add_argument('--saida', default='/home/claude/auditoria/base_ui')
    q.add_argument('--telas', default='pc,cel'); q.add_argument('--so'); q.add_argument('--ponte'); q.add_argument('--modulos'); q.add_argument('--cascata', action='store_true'); q.add_argument('--mundo', action='store_true'); q.add_argument('--cobertura', action='store_true')
    q.add_argument('--chrome', default='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else '');
    a = q.parse_args()
    asyncio.run(captura(a))
