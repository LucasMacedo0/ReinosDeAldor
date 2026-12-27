import json, sys
sys.path.insert(0, '/home/claude/arte'); from compor import build
meta = json.load(open('/home/claude/arte/chars3d/meta.json'))
N = {
 'mirela': ('sacerdotisa', dict(tone='light', hair='xlong', hairC='#e8e8e8', chestC='#7a4ab0', legsC='#3a2a48', feetC='#3a2a1e', accC='#d4a72c', hat=True)),
 'noel': ('mago', dict(tone='light', hair='long', hairC='#f4f4f4', chestC='#c8262a', legsC='#c8262a', feetC='#2a2020', accC='#c8262a', beard=True, hat=True)),
 'tobias': ('guerreiro', dict(tone='amber', hair='plain', hairC='#5a3a22', chestC='#3a7a4a', legsC='#5a4632', feetC='#3a2a1e', accC='#c9a227', hat=False)),
 'safira': ('sacerdotisa', dict(tone='bronze', hair='bob', hairC='#1d1a2a', chestC='#2f6fd6', legsC='#2a2a40', feetC='#2a2a40', accC='#9fe8ff', hat=True)),
 'marta': ('arqueira', dict(tone='olive', hair='bunches', hairC='#8a3a1e', chestC='#e07a3a', legsC='#6b4a2b', feetC='#3a2a1e', accC='#f2d488', hat=False)),
 'brasa': ('guerreiro', dict(tone='bronze', hair='buzzcut', hairC='#2a1a12', chestC='#6b4a2b', legsC='#3a2a22', feetC='#2a1e18', accC='#d06a2a', beard=True, hat=False)),
 'lira': ('sacerdotisa', dict(tone='light', hair='long', hairC='#5bd06a', chestC='#3a8a6a', legsC='#2a4a3a', feetC='#3a2a1e', accC='#b36bff', hat=False)),
 'hiro': ('guerreiro', dict(tone='amber', hair='spiked', hairC='#1d1a1a', chestC='#f0ece0', legsC='#3a3a44', feetC='#2a2a2e', accC='#e5484d', hat=False)),
 'tome': ('mago', dict(tone='olive', hair='plain', hairC='#c8c8c8', chestC='#4a6a8a', legsC='#3a4a5a', feetC='#3a2a1e', accC='#8a6a3a', beard=True, hat=False)),
 'durga': ('arqueira', dict(tone='brown', hair='ponytail', hairC='#2a1a12', chestC='#8a6a4a', legsC='#4a3a2a', feetC='#2a1e18', accC='#c9a227', hat=False)),
 'kaia': ('arqueira', dict(tone='bronze', hair='xlong', hairC='#1d1a1a', chestC='#c49a62', legsC='#6b4a2b', feetC='#6b4a2b', accC='#3f7a3a', hat=False)),
 'valeria': ('arqueira', dict(tone='light', hair='ponytail', hairC='#b4462a', chestC='#9aa4b5', legsC='#4a4a55', feetC='#3a3a44', accC='#2f6fd6', hat=False)),
 'bruno': ('guardiao', dict(tone='amber', hair='plain', hairC='#3a2a1e', chestC='#9aa4b5', legsC='#4a4a55', feetC='#3a3a44', accC='#2f6fd6', hat=True)),
 'elandra': ('sacerdotisa', dict(tone='black', hair='pixie', hairC='#ff6bb0', chestC='#b36bff', legsC='#3a2848', feetC='#2a1e2a', accC='#ff8cf0', hat=False)),
 'cid1': ('guerreiro', dict(tone='light', hair='messy1', hairC='#8a5a2b', chestC='#6a8ab0', legsC='#4a3a2a', feetC='#3a2a1e', accC='#6b4a2b', hat=False)),
 'cid2': ('arqueira', dict(tone='amber', hair='bob', hairC='#3a2a1e', chestC='#c06a8a', legsC='#5a4632', feetC='#3a2a1e', accC='#f2d488', hat=False)),
 'cid3': ('guerreiro', dict(tone='brown', hair='plain', hairC='#1d1a1a', chestC='#c9a227', legsC='#3a3a44', feetC='#2a2a2e', accC='#6b4a2b', hat=False)),
 'cid4': ('sacerdotisa', dict(tone='olive', hair='ponytail', hairC='#c48a3a', chestC='#5bc0aa', legsC='#3a4a5a', feetC='#3a2a1e', accC='#ffffff', hat=False)),
}
import os
os.makedirs('/home/claude/arte/chars3d/npc', exist_ok=True)
for k, (c, lk) in N.items():
    sh = build(meta, c, lk)
    # NPCs e cidadãos não carregam arma: apaga armas (camadas fix) refazendo sem elas
    meta2 = json.loads(json.dumps(meta)); meta2['classes'][c]['layers'] = [e for e in meta2['classes'][c]['layers'] if not e['f'].endswith('_arma.png')]
    sh = build(meta2, c, lk); sh.save(f'/home/claude/arte/chars3d/npc/{k}.png')
print('ok', len(N))
