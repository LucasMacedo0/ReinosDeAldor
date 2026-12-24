# acha funções globais com o mesmo nome em arquivos diferentes (a última carregada apaga a outra)
import re,glob,collections,sys
D=collections.defaultdict(list)
for f in glob.glob('js/**/*.js',recursive=True):
    s=open(f).read()
    for m in re.finditer(r'^(?:async )?function\*? ([\w$]+)\s*\(',s,re.M): D[m.group(1)].append(f+':'+str(s.count('\n',0,m.start())+1))
    for m in re.finditer(r'^(?:const|let|var) ([\w$]+)\s*=',s,re.M): D[m.group(1)].append(f+':'+str(s.count('\n',0,m.start())+1))
OK={'netSend','log','admMsg'}  # troca de propósito: o chat novo substitui o antigo
R={k:v for k,v in D.items() if len(v)>1 and k not in OK}
for k,v in R.items(): print('NOME REPETIDO',k,v)
sys.exit(1 if R else 0)
