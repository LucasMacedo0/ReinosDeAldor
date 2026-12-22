"""Exporta camadas LPC (personalizáveis) por classe, NPCs e monstros, num layout padrão de 17 linhas."""
import json, os, subprocess, sys, shutil
import numpy as np
from PIL import Image
LPC = '/home/claude/assets/lpc'
OUT = '/home/claude/aldor3/assets/chars'
STD = [8, 9, 10, 11, 0, 1, 2, 3, 12, 13, 14, 15, 16, 17, 18, 19, 20]   # andar, magia, golpe, tiro, dano
DEF = {}
def d(name):
    if name not in DEF: DEF[name] = json.load(open(f'{LPC}/sheet_definitions/{name}.json'))
    return DEF[name]
def paths(defn, variant, bt):
    out = []
    for k, L in d(defn).items():
        if not k.startswith('layer_') or L.get('custom_animation'): continue
        p = L.get(bt) or L.get('male') or L.get('female')
        if p: out.append((L['zPos'], f'spritesheets/{p}{variant.replace(" ", "_")}.png'))
    return out

TONES = ['light', 'amber', 'olive', 'bronze', 'brown', 'black']
HAIR = {'male': ['plain', 'spiked', 'long', 'messy1', 'buzzcut', 'ponytail'], 'female': ['ponytail', 'long', 'bob', 'pixie', 'bunches', 'xlong']}
HC = 'platinum'
# grupo: chest, legs, feet, acc (capa/capuz), fix (não tinge), metal (tinge leve)
CLASSES = {
    'guerreiro': ('male', [('legs_armour', 'silver', 'legs'), ('feet_armour', 'silver', 'feet'), ('torso_armour_plate', 'silver', 'chest'), ('arms_armour', 'silver', 'chest'),
                           ('shoulders_plate', 'silver', 'chest'), ('cape_solid', 'gray', 'acc'), ('hat_helmet_barbuta', 'steel', 'hat'), ('shield_crusader', 'crusader', 'fix'), ('weapon_sword_longsword', 'longsword', 'fix')]),
    'mago': ('male', [('legs_pants', 'gray', 'legs'), ('feet_boots', 'gray', 'feet'), ('torso_clothes_longsleeve', 'gray', 'chest'), ('cape_solid', 'gray', 'acc'), ('hat_magic_wizard', 'gray', 'hat'), ('weapon_magic_gnarled', 'medium', 'fix')]),
    'arqueira': ('female', [('legs_pants', 'gray', 'legs'), ('feet_boots', 'gray', 'feet'), ('torso_armour_leather', 'gray', 'chest'), ('cape_solid', 'gray', 'acc'), ('quiver', 'quiver', 'fix'), ('weapon_ranged_bow_normal', 'normal', 'fix')]),
    'guardiao': ('male', [('legs_armour', 'silver', 'legs'), ('feet_armour', 'silver', 'feet'), ('torso_armour_plate', 'silver', 'chest'), ('arms_armour', 'silver', 'chest'), ('shoulders_plate', 'silver', 'chest'),
                          ('torso_jacket_tabard', 'gray', 'acc'), ('cape_solid', 'gray', 'acc'), ('hat_helmet_greathelm', 'steel', 'hat'), ('shield_spartan', 'spartan', 'fix'), ('weapon_blunt_mace', 'mace', 'fix')]),
    'sacerdotisa': ('female', [('legs_pants', 'gray', 'legs'), ('feet_slippers', 'gray', 'feet'), ('torso_clothes_robe', 'light gray', 'chest'), ('cape_solid', 'gray', 'acc'), ('hat_formal_tiara', 'tiara_gold', 'hat'),
                               ('neck_amulet_cross', 'brass_yellow', 'fix'), ('weapon_magic_crystal', 'yellow', 'fix')]),
    'necromante': ('male', [('legs_pants', 'gray', 'legs'), ('feet_boots', 'gray', 'feet'), ('torso_clothes_longsleeve', 'gray', 'chest'), ('cape_tattered', 'gray', 'acc'), ('hat_hood_cloth', 'gray', 'hat'), ('weapon_polearm_scythe', 'scythe', 'fix')]),
}
def sheet(rel):
    im = Image.open(f'{LPC}/{rel}').convert('RGBA')
    if im.size != (832, 2944): c = Image.new('RGBA', (832, 2944)); c.paste(im, (0, 0)); im = c
    O = Image.new('RGBA', (832, 64 * len(STD)))
    for i, r in enumerate(STD): O.paste(im.crop((0, r * 64, 832, r * 64 + 64)), (0, i * 64))
    return O
def compose(layers):
    O = Image.new('RGBA', (832, 64 * len(STD)))
    for z, p in sorted(layers): O.alpha_composite(sheet(p))
    return O

NPC = {
    'mirela': ('female', [('body', 'light'), ('heads_human_female_elderly', 'light'), ('eyes', 'gray'), ('torso_clothes_robe', 'purple'), ('hair_bunches', 'platinum'), ('weapon_magic_simple', 'simple')]),
    'tobias': ('male', [('body', 'light'), ('heads_human_male', 'light'), ('eyes', 'brown'), ('legs_pants', 'brown'), ('feet_boots', 'black'), ('torso_clothes_longsleeve', 'maroon'), ('torso_aprons_apron', 'leather'), ('beards_beard', 'dark brown'), ('hair_plain', 'dark brown')]),
    'bruno': ('male', [('body', 'light'), ('heads_human_male', 'bronze'), ('eyes', 'brown'), ('legs_armour', 'iron'), ('feet_armour', 'iron'), ('torso_armour_plate', 'iron'), ('arms_armour', 'iron'), ('shoulders_plate', 'iron'), ('cape_solid', 'navy'), ('hat_helmet_armet', 'iron'), ('shield_crusader', 'crusader'), ('weapon_sword_longsword', 'longsword')]),
    'brasa': ('male', [('body', 'bronze'), ('heads_human_male', 'bronze'), ('eyes', 'brown'), ('legs_pants', 'charcoal'), ('feet_boots', 'black'), ('torso_aprons_apron', 'leather'), ('beards_beard', 'redhead'), ('hair_buzzcut', 'redhead'), ('arms_bracers', 'iron')]),
    'lira': ('female', [('body', 'light'), ('heads_human_female', 'light'), ('eyes', 'green'), ('torso_clothes_robe', 'forest green'), ('hair_long', 'chestnut'), ('weapon_magic_crystal', 'green')]),
    'safira': ('female', [('body', 'amber'), ('heads_human_female', 'amber'), ('eyes', 'blue'), ('legs_pants', 'navy'), ('feet_slippers', 'blue'), ('torso_clothes_longsleeve', 'blue'), ('hair_bob', 'black'), ('hat_formal_tiara', 'tiara_silver')]),
    'marta': ('female', [('body', 'olive'), ('heads_human_female', 'olive'), ('eyes', 'brown'), ('legs_pants', 'brown'), ('feet_boots', 'brown'), ('torso_clothes_longsleeve', 'green'), ('torso_aprons_apron', 'leather'), ('hair_ponytail', 'ginger')]),
    'hiro': ('male', [('body', 'amber'), ('heads_human_male', 'amber'), ('eyes', 'brown'), ('legs_pants', 'black'), ('feet_boots', 'black'), ('torso_clothes_longsleeve', 'white'), ('torso_aprons_apron', 'white'), ('hair_topknot_short', 'black')]),
    'tome': ('male', [('body', 'light'), ('heads_human_male_elderly', 'light'), ('eyes', 'gray'), ('legs_pants', 'blue'), ('feet_boots', 'brown'), ('torso_clothes_vest', 'brown'), ('beards_beard', 'platinum'), ('hat_cap_feather', 'brown')]),
    'durga': ('female', [('body', 'brown'), ('heads_human_female', 'brown'), ('eyes', 'brown'), ('legs_pants', 'charcoal'), ('feet_boots', 'black'), ('torso_armour_leather', 'brown'), ('hair_ponytail', 'black'), ('hat_bandana', 'bandana_red')]),
    'kaia': ('female', [('body', 'light'), ('heads_human_female', 'light'), ('eyes', 'green'), ('legs_pants', 'forest'), ('feet_boots', 'brown'), ('torso_armour_leather', 'forest'), ('cape_solid', 'brown'), ('hair_long', 'blonde')]),
    'valeria': ('female', [('body', 'light'), ('heads_human_female', 'light'), ('eyes', 'purple'), ('legs_armour', 'gold'), ('feet_armour', 'gold'), ('torso_armour_plate', 'gold'), ('arms_armour', 'gold'), ('cape_solid', 'lavender'), ('hair_long', 'platinum'), ('weapon_polearm_spear', 'spear')]),
    'elandra': ('female', [('body', 'light'), ('heads_human_female', 'light'), ('eyes', 'purple'), ('torso_clothes_robe', 'red'), ('hair_xlong', 'strawberry'), ('neck_amulet_cross', 'brass_red')]),
    'noel': ('male', [('body', 'light'), ('heads_human_male_plump', 'light'), ('eyes', 'blue'), ('legs_pants', 'maroon'), ('feet_boots', 'black'), ('torso_jacket_santa', 'maroon'), ('beards_winter', 'platinum'), ('hat_holiday_santa', 'white')]),
    'cid1': ('male', [('body', 'olive'), ('heads_human_male', 'olive'), ('eyes', 'brown'), ('legs_pants', 'leather'), ('feet_boots', 'brown'), ('torso_clothes_longsleeve', 'bluegray'), ('hair_messy1', 'dark brown')]),
    'cid2': ('female', [('body', 'light'), ('heads_human_female', 'light'), ('eyes', 'blue'), ('legs_pants', 'lavender'), ('feet_slippers', 'brown'), ('torso_clothes_longsleeve', 'lavender'), ('hair_bunches', 'blonde')]),
    'cid3': ('male', [('body', 'brown'), ('heads_human_male', 'brown'), ('eyes', 'brown'), ('legs_pants', 'gray'), ('feet_boots', 'black'), ('torso_clothes_vest', 'green'), ('torso_clothes_longsleeve', 'white'), ('hair_spiked', 'black')]),
    'cid4': ('female', [('body', 'bronze'), ('heads_human_female', 'bronze'), ('eyes', 'green'), ('torso_clothes_robe', 'blue'), ('hair_pixie', 'redhead')]),
}
MON = {
    'rato': ('male', [('body', 'fur_brown'), ('heads_rat', 'fur_brown'), ('legs_pants', 'charcoal'), ('torso_clothes_longsleeve', 'charcoal')]),
    'lobo': ('male', [('body', 'fur_grey'), ('heads_wolf_male', 'fur_grey'), ('legs_pants', 'leather'), ('feet_boots', 'black'), ('weapon_blunt_club', 'club')]),
    'javali': ('male', [('body', 'fur_brown'), ('heads_boarman', 'fur_brown'), ('legs_pants', 'brown'), ('torso_armour_leather', 'brown'), ('weapon_blunt_waraxe', 'waraxe')]),
    'goblin': ('male', [('body', 'green'), ('heads_goblin', 'green'), ('legs_pants', 'brown'), ('torso_armour_leather', 'brown'), ('weapon_blunt_waraxe', 'waraxe')]),
    'orc': ('male', [('body', 'dark_green'), ('heads_orc_male', 'dark_green'), ('legs_armour', 'iron'), ('feet_armour', 'iron'), ('torso_armour_leather', 'black'), ('shoulders_plate', 'iron'), ('weapon_blunt_waraxe', 'waraxe')]),
    'esqueleto': ('male', [('body_skeleton', 'skeleton'), ('heads_skeleton', 'skeleton'), ('shield_crusader', 'crusader'), ('weapon_sword_longsword', 'longsword')]),
    'zumbi': ('male', [('body_zombie', 'zombie'), ('heads_zombie', 'zombie'), ('legs_pants', 'gray'), ('torso_clothes_longsleeve', 'charcoal')]),
    'rei': ('male', [('body_skeleton', 'skeleton'), ('heads_skeleton', 'skeleton'), ('legs_armour', 'gold'), ('torso_armour_plate', 'gold'), ('shoulders_plate', 'gold'), ('cape_solid', 'black'), ('hat_formal_crown', 'crown_gold'), ('weapon_sword_longsword', 'longsword')]),
    'lagarto': ('male', [('body', 'green'), ('heads_lizard_male', 'green'), ('legs_pants', 'leather'), ('torso_armour_leather', 'green'), ('weapon_polearm_spear', 'spear')]),
    'minotauro': ('male', [('body', 'fur_brown'), ('heads_minotaur', 'fur_brown'), ('legs_armour', 'bronze'), ('feet_armour', 'bronze'), ('shoulders_plate', 'bronze'), ('weapon_blunt_waraxe', 'waraxe')]),
    'troll': ('male', [('body', 'olive'), ('heads_troll', 'olive'), ('legs_pants', 'brown'), ('weapon_blunt_club', 'club')]),
    'vampiro': ('male', [('body', 'light'), ('heads_vampire', 'light'), ('legs_pants', 'black'), ('feet_boots', 'black'), ('torso_clothes_longsleeve', 'black'), ('cape_solid', 'maroon'), ('weapon_sword_longsword', 'longsword')]),
    'demonio': ('male', [('body', 'lavender'), ('heads_human_male', 'lavender'), ('eyes', 'red'), ('head_horns_curled', 'horns'), ('wings_bat', 'black'), ('legs_pants', 'black'), ('weapon_polearm_scythe', 'scythe')]),
    'krampus': ('male', [('body', 'fur_black'), ('heads_sheep', 'fur_black'), ('head_horns_curled', 'horns'), ('legs_pants', 'maroon'), ('torso_jacket_santa', 'black'), ('hat_holiday_santa', 'white'), ('weapon_blunt_flail', 'flail')]),
}
TINT = {'esqueleto_gelo': ('esqueleto', (0.62, 0.86, 1.35)), 'esqueleto_fogo': ('esqueleto', (1.45, 0.72, 0.42)), 'lobo_alfa': ('lobo', (0.55, 0.5, 0.62)),
        'orc_chefe': ('orc', (1.25, 1.1, 0.55)), 'minotauro_rei': ('minotauro', (1.2, 0.75, 0.7)), 'lagarto_dragao': ('lagarto', (1.45, 0.7, 0.5)),
        'zumbi_putrido': ('zumbi', (0.8, 1.15, 0.6)), 'vampiro_lorde': ('vampiro', (1.05, 0.7, 1.2))}

def all_rel():
    rel = set()
    for bt in ('male', 'female'):
        for t in TONES:
            for z, p in paths('body', t, bt) + paths('heads_human_' + bt, t, bt): rel.add(p)
        for h in HAIR[bt]:
            for z, p in paths('hair_' + h, HC, bt): rel.add(p)
        for z, p in paths('eyes', 'brown', bt): rel.add(p)
    for z, p in paths('beards_beard', HC, 'male'): rel.add(p)
    for c, (bt, L) in CLASSES.items():
        for dn, v, g in L:
            for z, p in paths(dn, v, bt): rel.add(p)
    for c, (bt, L) in list(NPC.items()) + list(MON.items()):
        for dn, v in L:
            for z, p in paths(dn, v, bt): rel.add(p)
    return sorted(rel)

if __name__ == '__main__':
    rel = all_rel()
    missing = [p for p in rel if not os.path.exists(f'{LPC}/{p}')]
    if missing and '--fetch' in sys.argv:
        subprocess.run(['git', '-C', LPC, 'sparse-checkout', 'add'] + ['/' + p for p in missing], check=True)
        subprocess.run(['git', '-C', LPC, 'checkout', '-q', 'HEAD'], check=True)
        missing = [p for p in rel if not os.path.exists(f'{LPC}/{p}')]
    if missing: print('FALTANDO', missing); sys.exit(1)
    os.makedirs(OUT + '/layers', exist_ok=True)
    meta = {'std': {'walk': 0, 'cast': 4, 'slash': 8, 'shoot': 12, 'hurt': 16}, 'tones': TONES, 'hair': HAIR, 'classes': {}, 'base': {}}
    def save_layer(name, defn, variant, bt):
        ps = paths(defn, variant, bt); out = []
        for i, (z, p) in enumerate(ps):
            fn = f'{name}{"_" + str(i) if len(ps) > 1 else ""}.png'; sheet(p).save(f'{OUT}/layers/{fn}'); out.append({'f': fn, 'z': z})
        return out
    for bt in ('male', 'female'):
        b = meta['base'][bt] = {'body': {}, 'head': {}, 'hair': {}, 'eyes': save_layer(f'{bt}_eyes', 'eyes', 'brown', bt)}
        for t in TONES:
            b['body'][t] = save_layer(f'{bt}_body_{t}', 'body', t, bt); b['head'][t] = save_layer(f'{bt}_head_{t}', 'heads_human_' + bt, t, bt)
        for h in HAIR[bt]: b['hair'][h] = save_layer(f'{bt}_hair_{h}', 'hair_' + h, HC, bt)
    meta['base']['male']['beard'] = save_layer('male_beard', 'beards_beard', HC, 'male')
    for c, (bt, L) in CLASSES.items():
        lst = []
        for i, (dn, v, g) in enumerate(L):
            for e in save_layer(f'{c}_{i}', dn, v, bt): e['g'] = g; lst.append(e)
        meta['classes'][c] = {'bt': bt, 'layers': lst}
    for n, (bt, L) in list(NPC.items()) + list(MON.items()):
        layers = []
        for dn, v in L: layers += paths(dn, v, bt)
        compose(layers).save(f'{OUT}/{n}.png')
    for n, (src, mul) in TINT.items():
        a = np.array(Image.open(f'{OUT}/{src}.png')).astype(np.float32); a[..., :3] = np.clip(a[..., :3] * np.array(mul), 0, 255)
        Image.fromarray(a.astype(np.uint8)).save(f'{OUT}/{n}.png')
    json.dump(meta, open(f'{OUT}/meta.json', 'w'), separators=(',', ':'))
    print('ok', len(os.listdir(OUT + '/layers')), 'camadas;', len(NPC) + len(MON) + len(TINT), 'folhas completas')
