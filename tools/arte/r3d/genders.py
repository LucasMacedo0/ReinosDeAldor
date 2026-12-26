"""Roupas de cada classe no outro corpo (masculino/feminino), para a escolha de gênero.
Gera camadas <classe>_<corpo>_<parte>.png e alt_meta.json. Uso: python3 genders.py"""
import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from chars3d import *
def build():
    sheets = Sheets(); frames = list(all_frames()); mats = {**TINT, **FIX}; extra_var = {}
    for (anim, d, f, row, col, hurt) in frames:
        yaw = DIRS[d]; L = d == 'right'
        for cls, bt0 in CLASS_BT.items():
            bt = 'female' if bt0 == 'male' else 'male'; var = VARIANT[cls]
            if var not in BT_VARS[bt] and var != DEFV[bt]:   # corpo do outro gênero nessa pose
                extra_var[(bt, var)] = 1
            P = pose(anim, f, bt, var); J = skeleton(P, bt); cl = lambda sc, J, c=cls: add_clothes(sc, J, c)
            g, dep, n, names = render_frame([add_body, add_head, cl], J, yaw, hurt)
            for lay, grp in (('legs', {'legs'}), ('feet', {'feet'}), ('chest', {'chest', 'chest_m'}), ('acc', {'acc'}), ('det', {x for x in names if x.startswith('d_')})):
                sheets.put(f'{cls}_{bt}_{lay}', paint(g, dep, n, names, mats, grp), row, col, L)
            g, dep, n, names = render_frame([add_body, add_head, cl, lambda sc, J, c=cls: add_hat(sc, J, c), lambda sc, J, c=cls: add_weapon(sc, J, c)], J, yaw, hurt)
            sheets.put(f'{cls}_{bt}_hat', paint(g, dep, n, names, mats, {'hat'}), row, col, L)
            sheets.put(f'{cls}_{bt}_hatfix', paint(g, dep, n, names, mats, {x for x in names if x.startswith('h_')}), row, col, L)
            sheets.put(f'{cls}_{bt}_arma', paint(g, dep, n, names, mats, {x for x in names if x.startswith('w_')}), row, col, L)
        for (bt, var) in list(extra_var):
            Jv = skeleton(pose(anim, f, bt, var), bt); g, dep, n, names = render_frame([add_body, add_head], Jv, yaw, hurt)
            for t in TONES:
                sm = {'body': (SKIN[t], 0), 'head': (SKIN[t], 0), 'hands': (SKIN[t], 0)}
                sheets.put(f'{bt}_body_{t}_{var}', paint(g, dep, n, names, sm, {'body'}), row, col, L); sheets.put(f'{bt}_head_{t}_{var}', paint(g, dep, n, names, sm, {'head', 'hands'}), row, col, L)
        print(anim, d, f, flush=True)
    sheets.save(); meta = {}
    for cls, bt0 in CLASS_BT.items():
        bt = 'female' if bt0 == 'male' else 'male'; var = VARIANT[cls]
        lays = [('legs', 20, 'legs'), ('feet', 25, 'feet'), ('chest', 40, 'chest'), ('det', 45, 'fix'), ('acc', 85, 'acc'), ('hat', 130, 'hat'), ('hatfix', 131, 'hatfix'), ('arma', 140, 'fix')]
        e = {}
        if var != DEFV[bt]: e = {'body': {t: [{'f': f'{bt}_body_{t}_{var}.png', 'z': 10}] for t in TONES}, 'head': {t: [{'f': f'{bt}_head_{t}_{var}.png', 'z': 100}] for t in TONES}}
        meta[cls] = {'bt': bt, **e, 'layers': [{'f': f'{cls}_{bt}_{n}.png', 'z': z, 'g': g} for n, z, g in lays if sheets.has(f'{cls}_{bt}_{n}')]}
    json.dump(meta, open(OUT + 'alt_meta.json', 'w'))
if __name__ == '__main__': build()
