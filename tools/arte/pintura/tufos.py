"""Folha de tufos de capim para a beira dos pisos (16 verdes, 4 secos, 4 de neve). Uso: python3 tufos.py <saida.webp>"""
import sys
from folhas import *
K = int(os.environ.get('HD', '1'))
def folha():
    A = Image.new('RGBA', (28 * 24 * K, 24 * K)); FL = [('white', 'yellow'), ('pink', 'white'), ('purple', 'white')]
    for i in range(24):
        c, q = (['#62883a', '#527632', '#7c9444'][i % 3], '#c8c862') if i < 16 else (('#94803c', '#e4d088') if i < 20 else ('#9db4c4', '#f4f8fc'))
        A.paste(capim(i, 28, 24, 8, 8 + i % 7, 14, c, q, foot=3, flores=FL[i % 3] if i % 7 == 0 and i < 16 else None, ss=SS // K), (i * 28 * K, 0))
    return A
if __name__ == '__main__': folha().save(sys.argv[1], 'WEBP', quality=90)
