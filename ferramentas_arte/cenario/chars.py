import json,os,sys
LPC='/home/claude/assets/lpc'
CH={
 'guerreiro':('male',[('body','light'),('heads_human_male','light'),('eyes','brown'),('legs_armour','steel'),('feet_armour','steel'),('torso_armour_plate','steel'),('arms_armour','steel'),('shoulders_plate','steel'),('cape_solid','maroon'),('hat_helmet_barbuta','steel'),('shield_crusader','crusader'),('weapon_sword_longsword','longsword')]),
 'mago':('male',[('body','light'),('heads_human_male','light'),('eyes','blue'),('legs_pants','navy'),('feet_boots','brown'),('torso_clothes_longsleeve','navy'),('cape_solid','blue'),('beards_beard','platinum'),('hair_long','platinum'),('hat_magic_wizard','blue'),('weapon_magic_gnarled','medium')]),
 'arqueira':('female',[('body','light'),('heads_human_female','light'),('eyes','green'),('legs_pants','leather'),('feet_boots','brown'),('torso_armour_leather','forest'),('cape_solid','forest'),('hair_ponytail','redhead'),('quiver','quiver'),('weapon_ranged_bow_normal','normal')]),
 'mirela':('female',[('body','light'),('heads_human_female_elderly','light'),('eyes','gray'),('torso_clothes_robe','purple'),('hair_bunches','platinum'),('weapon_magic_simple','simple')]),
 'tobias':('male',[('body','light'),('heads_human_male','light'),('eyes','brown'),('legs_pants','brown'),('feet_boots','black'),('torso_clothes_longsleeve','maroon'),('torso_aprons_apron','leather'),('beards_beard','dark brown'),('hair_plain','dark brown')]),
 'bruno':('male',[('body','light'),('heads_human_male','bronze'),('eyes','brown'),('legs_armour','iron'),('feet_armour','iron'),('torso_armour_plate','iron'),('arms_armour','iron'),('shoulders_plate','iron'),('cape_solid','navy'),('hat_helmet_armet','iron'),('shield_crusader','crusader'),('weapon_sword_longsword','longsword')]),
 'rato':('male',[('body','fur_brown'),('heads_rat','fur_brown'),('legs_pants','charcoal'),('torso_clothes_longsleeve','charcoal')]),
 'lobo':('male',[('body','fur_grey'),('heads_wolf_male','fur_grey'),('legs_pants','leather'),('feet_boots','black')]),
 'goblin':('male',[('body','green'),('heads_goblin','green'),('legs_pants','brown'),('torso_armour_leather','brown'),('weapon_blunt_waraxe','waraxe')]),
 'esqueleto':('male',[('body_skeleton','skeleton'),('heads_skeleton','skeleton'),('shield_crusader','crusader'),('weapon_sword_longsword','longsword')]),
 'rei':('male',[('body_skeleton','skeleton'),('heads_skeleton','skeleton'),('legs_armour','gold'),('torso_armour_plate','gold'),('shoulders_plate','gold'),('cape_solid','black'),('hat_formal_crown','crown_gold'),('weapon_sword_longsword','longsword')]),
}
def layers(name):
    bt,items=CH[name];out=[]
    for d,v in items:
        j=json.load(open(f'{LPC}/sheet_definitions/{d}.json'))
        for k,L in j.items():
            if not k.startswith('layer_') or L.get('custom_animation'):continue
            p=L.get(bt) or L.get('male')
            if not p: continue
            out.append((L['zPos'],f'spritesheets/{p}{v.replace(" ","_")}.png'))
    return sorted(out)
if __name__=='__main__':
    for n in CH:
        for z,p in layers(n):print(p)
