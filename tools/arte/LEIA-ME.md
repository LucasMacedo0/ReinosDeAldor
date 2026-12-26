# Ferramentas de arte e som de Reinos de Aldor

Estes programas geram toda a arte, música e efeitos do jogo. Você não precisa deles para jogar; só para refazer ou criar arte nova.

Requisitos: Python 3 com `numpy`, `pillow` e `scipy`; um compilador C (gcc); `ffmpeg` (para os sons).

1. Compile o desenhista 3D: `cd r3d && gcc -O3 -march=native -ffast-math -o sdf sdf.c -lm`
2. Personagens: `python3 chars3d.py` (camadas) e depois `python3 npcs.py` (NPCs).
3. Monstros, chefes e pets: `python3 build_mons.py <pasta de saída>` (um só: `python3 build_mons.py <pasta> orc`).
4. Ícones: `SKILLS=1 python3 build_icons.py <icones.png> <pixicons.js>`.
5. Cidade, pisos e dungeons: `cenario/build_city2.py`, `build_floors2.py`, `build_dungeon2.py`.
6. Músicas e sons: `som/music.py` e `som/sfx.py`.

Os caminhos de saída ficam no topo de cada arquivo (variável `OUT`); ajuste para a pasta do seu jogo.
