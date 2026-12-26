"""Gera o atlas de ícones do jogo (assets/ui/icones.png + js/lib/pixicons.js)."""
import sys, os, json, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
import icons3d as I, icons_misc as M
OUT_PNG = sys.argv[1] if len(sys.argv) > 1 else '/tmp/icones.png'
OUT_JS = sys.argv[2] if len(sys.argv) > 2 else '/tmp/pixicons.js'
A = I.Atlas()
I.equipment(A)
def add(name, fn, extra=None, glowhalo=False):
    im = I.render_icon(fn, M.mats_from(extra))
    A.add(name, I.shadowed(im))
for k, (fn, ex) in M.D.items(): add(k, fn, ex)
FISH = [('lambari', '#c8d8e0'), ('tilapia', '#a8b8c0'), ('truta', '#d8e8f0'), ('carpa', '#f2c94c'), ('salmao', '#ff9f7a'), ('girino', '#7bdc5a'), ('koi', '#f4f0e8'), ('sardinha', '#b8c8d8'),
        ('robalo', '#9fb4c8'), ('pargo', '#ff6b6b'), ('espada', '#c0d0ff'), ('polvo', '#c58cff'), ('dourado', '#ffd166'), ('bacalhau', '#dfefff'), ('glacial', '#7fd3ff'), ('enguia', '#9fe8ff'), ('aurora_s', '#b36bff')]
for fid, col in FISH: fn, ex = M.make_fish(fid, col); add('peixe_' + fid, fn, ex)
for gid in M.GEM_COL:
    for t in range(5): fn, ex = M.make_gem(gid, t); add(f'gema_{gid}_{t}', fn, ex)
for i in range(5): fn, ex = M.make_rod(i); add(f'vara_{i}', fn, ex)
for b in ('minhoca', 'brilho', 'lunar'): fn, ex = M.make_bait(b); add('isca_' + b, fn, ex)
SEEDS = [('trigo', '#f2c94c', '#9aa84a'), ('cenoura', '#ff8a3d', '#4f9a3a'), ('erva_s', '#e5484d', '#3f7a3a'), ('morango', '#ff3d5a', '#3f8a3a'), ('flor_l', '#9fb4ff', '#3d6a5a'),
         ('abobora', '#ff7a1a', '#3f7a3a'), ('raiz_d', '#ffd166', '#6b8a3a'), ('estrela', '#fff3a0', '#2f6a4a')]
for sid, c, f in SEEDS: fn, ex = M.make_seed(sid, c, f); add('semente_' + sid, fn, ex)
if os.environ.get('SKILLS'):
    import icons_ui as U
    for k, (fn, ex) in U.D.items(): add(k, fn, ex)
ALIAS = {'health-potion': 'pocao_vida', 'magic-potion': 'pocao_mana', 'fish-cooked': 'peixe_assado', 'cooking-pot': 'ensopado', 'bread': 'pao', 'pie-slice': 'torta', 'pumpkin': 'm_abobora',
  'wheat': 'm_trigo', 'carrot': 'm_cenoura', 'strawberry': 'm_morango', 'ore': 'm_ferro', 'mineral-heart': 'm_mitril', 'crystal-growth': 'm_cristal', 'herbs-bundle': 'm_erva', 'flower-twirl': 'm_flor',
  'present': 'm_presente', 'chest': 'bau', 'cut-diamond': 'gema_rubi_2', 'fishbone': 'peixe_tilapia', 'fishing-pole': 'vara_1', 'boots': 'eq_botas_1_ferro', 'visored-helm': 'eq_elmo_1_aco',
  'breastplate': 'eq_peito_2_aco', 'armored-pants': 'eq_calcas_1_aco', 'ring': 'eq_anel_0_aco', 'gem-necklace': 'eq_amuleto_1_aco', 'broadsword': 'eq_arma_guerreiro_aco', 'wizard-staff': 'eq_arma_mago_aco',
  'bow-arrow': 'eq_arma_arqueira_aco', 'thor-hammer': 'eq_arma_guardiao_aco', 'holy-grail': 'eq_arma_sacerdotisa_aco', 'scythe': 'eq_arma_necromante_aco', 'poison-bottle': 'veneno'}
for k, t in ALIAS.items():
    if k not in A.idx: A.idx[k] = A.idx[t]
im = A.save(OUT_PNG, OUT_JS)
im.resize((im.width * 2, im.height * 2), Image.NEAREST).save('/tmp/icones_2x.png')
print(len(A.items), im.size)
