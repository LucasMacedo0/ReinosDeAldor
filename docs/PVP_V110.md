# PvP v110

Duelo 1×1, PvP de ranking e treino da arena. As contas ficam em `public/js/data/pvpbal.js`; o servidor usa o mesmo arquivo, copiado para `src/regras.js` por `node ferramentas/gera_regras.mjs` (rode sempre que mudar o PvP).

## O que mudou
- Acabou o limite de dano por golpe e por segundo. Todo golpe que entra tira pelo menos 1 de vida. O texto "absorvido" saiu do duelo entre jogadores.
- Os dois modos usam a mesma conta e partem do corpo de um nível 100.
- **Poder real**: decidem equipamento, roda, pet e a diferença de nível.
- **Balanceado**: decide só a classe e o jeito de dividir a roda. O número de pontos não conta, e quem está abaixo do nível 30 usa as 10 habilidades.
- 5 poções de vida e 5 de mana por duelo (no 5×5 continuam 10).
- O Poder do personagem não mudou: 576 fichas comparadas com a versão anterior, diferença zero.

## Fórmulas
`dano = golpe × pvpDano(especialização) × pvpPar(a, b) × pvpRed(ataque, defesa) × pvpFuria(tempo) × pvpNv(nível A, nível B)`

| Peça | Conta |
|---|---|
| pvpRed | 1,5 × ataque ÷ (1,5 × ataque + defesa) |
| pvpFuria | 1 até 30 s; depois +5% por segundo |
| pvpNv (só real) | e^(0,1 × x^3,2), x = ln((A+20) ÷ (B+20)). 2× = 1,03; 5× = 1,6; 10× = 4,2; 20× = 29; no máximo 1 milhão |
| pvpEquip (só real) | ataque, defesa e vida das peças contra um set Lendário do nível dele, em raiz, até 2× |
| Extras e gemas (só real) | cada atributo tem teto (PVP_EQ) e chega à metade com 4 extras Míticos iguais; roubo de vida só na arma, até 5% |
| Conjuntos / bônus do pet | valem 30% / 40% do escrito; pet até 12% por atributo |
| Golpe do pet | metade; no balanceado o pet não luta |
| pvpRoda | teto por atributo × raiz da parte dos pontos. No real, vezes a raiz dos pontos do nível bem usados |
| Curas e escudos | % inteira, recarga × 6; roubo de vida parado até 8%, regeneração até 0,5%/s |
| Guilda, casa, elixires e comidas | não contam no PvP |

Tabelas medidas: `PVP_BAL.dmg` (dano), `PVP_BAL.real` (só no real), `PVP_FIRME` (defesa e vida) e `PVP_PAR` (acerto fino de cada confronto, no máximo ±20%, só no duelo entre jogadores).

## Servidor (src/worker.js)
- A ficha sai do personagem salvo (o jogo salva antes de pedir a luta). O que o jogo mandar vale até 5% acima. A especialização também vem do salvo.
- `pvpLimite` calcula o maior golpe, a rajada e o dano por segundo possíveis. O que passa é cortado. Golpe 10× acima, ou excesso contínuo, perde a luta e vai para a lista de suspeitos.
- Cada ficha tem um tanto de dano que aguenta (vida, poções, escudos e curas). Passou 10% disso por 3 s sem cair: perde a luta. Honestos chegaram a no máximo 81%.
- Ranking: vale com 20 s de luta e dano de verdade, ou com menos tempo se o servidor viu o outro tomar 85% da vida. Desistir na hora não dá ponto. Continua o limite de 5 lutas por hora e 6 por dia para a mesma dupla.

## Simulador
- `node ferramentas/pvp_sim.mjs` mostra a tabela; `ajustar`, depois `pares`, depois `ajustar` com CEDO=0 refazem os números; `matriz` faz os testes de nível, set, roda e pet.
- Roda os arquivos reais do jogo em dois mundos separados (`pvp_motor.mjs`), com personagens feitos por genItem (`pvp_herois.mjs`) e o tempo de cada magia medido no navegador (`pvp_atrasos.json`).

## Vitórias por especialização, sets idênticos (%)
Duas medições de 2.208 lutas por coluna, com sorteios diferentes dos usados no ajuste.

| Especialização | real 30 | real 100 | real 1000 | real 5000 | real 10000 | real 100000 | real 1000000 | real 10000000 | real 1000000000 | bal. 30 | bal. 1000 | bal. 1000000 | bal. 1000000000 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| furia | 43.8 | 47.6 | 49.7 | 51.6 | 52.4 | 52.8 | 51.6 | 46.8 | 55.2 | 51.0 | 57.6 | 50.6 | 52.7 |
| armas | 50.8 | 53.0 | 43.5 | 55.2 | 50.2 | 55.2 | 50.8 | 50.8 | 47.0 | 53.5 | 53.6 | 50.5 | 45.6 |
| gladiador | 43.0 | 43.2 | 46.5 | 46.8 | 47.9 | 47.3 | 43.8 | 43.5 | 47.8 | 44.9 | 45.4 | 44.3 | 49.7 |
| fogo | 50.3 | 51.9 | 53.0 | 53.8 | 54.4 | 48.4 | 53.8 | 48.9 | 53.3 | 47.0 | 46.8 | 50.6 | 53.0 |
| gelo | 52.7 | 50.8 | 54.9 | 50.0 | 53.0 | 48.7 | 51.1 | 51.6 | 49.5 | 54.6 | 53.8 | 49.0 | 46.2 |
| arcano | 49.7 | 53.5 | 54.4 | 50.0 | 50.3 | 50.8 | 49.1 | 51.6 | 45.1 | 54.6 | 52.7 | 51.9 | 39.9 |
| precisao | 45.6 | 48.1 | 48.9 | 45.1 | 44.0 | 48.1 | 49.2 | 42.6 | 54.6 | 48.1 | 44.6 | 44.9 | 51.1 |
| tempestade | 55.7 | 47.9 | 57.3 | 50.8 | 56.0 | 50.5 | 48.9 | 53.6 | 48.7 | 58.5 | 45.4 | 49.7 | 37.5 |
| selvagem | 52.7 | 55.2 | 50.6 | 52.4 | 43.2 | 52.2 | 53.0 | 52.8 | 53.5 | 52.4 | 50.6 | 55.2 | 51.9 |
| bastiao | 49.1 | 51.4 | 48.1 | 47.6 | 51.4 | 49.2 | 49.8 | 47.6 | 50.0 | 49.2 | 50.0 | 43.0 | 51.6 |
| vinganca | 48.1 | 45.6 | 45.4 | 40.8 | 47.3 | 50.6 | 52.8 | 48.6 | 52.2 | 51.9 | 49.2 | 52.2 | 54.1 |
| juramento | 49.5 | 49.5 | 46.8 | 51.6 | 48.1 | 49.2 | 45.6 | 50.3 | 48.7 | 48.9 | 51.1 | 51.9 | 54.9 |
| luz | 51.6 | 50.3 | 52.7 | 47.6 | 52.8 | 52.4 | 50.8 | 51.6 | 48.9 | 57.6 | 51.9 | 53.3 | 49.2 |
| natureza | 55.4 | 49.5 | 52.4 | 55.5 | 44.0 | 51.1 | 47.6 | 51.6 | 46.0 | 44.9 | 51.0 | 46.2 | 55.4 |
| lua | 50.6 | 51.4 | 48.1 | 53.3 | 48.9 | 48.9 | 51.4 | 56.3 | 46.2 | 47.0 | 48.9 | 50.8 | 41.6 |
| ossos | 48.6 | 45.4 | 45.6 | 46.2 | 48.6 | 49.5 | 48.6 | 47.0 | 56.8 | 49.2 | 44.0 | 47.9 | 53.8 |
| praga | 50.0 | 51.4 | 46.2 | 51.1 | 54.1 | 48.1 | 53.0 | 48.4 | 41.0 | 45.6 | 52.4 | 49.2 | 44.9 |
| sangue | 46.5 | 47.6 | 47.9 | 46.2 | 49.5 | 50.0 | 49.5 | 49.5 | 54.6 | 47.6 | 49.2 | 51.9 | 58.9 |
| punho | 49.2 | 54.1 | 57.0 | 47.5 | 50.8 | 51.6 | 56.3 | 54.4 | 54.4 | 43.5 | 53.3 | 50.2 | 54.4 |
| vento | 56.8 | 54.9 | 53.0 | 53.8 | 55.7 | 51.9 | 53.0 | 56.5 | 45.1 | 61.1 | 57.0 | 57.1 | 42.7 |
| harmonia | 51.4 | 48.7 | 50.2 | 46.8 | 52.4 | 48.6 | 46.7 | 49.2 | 56.0 | 44.6 | 48.9 | 49.2 | 57.0 |
| elemental | 49.5 | 49.8 | 51.1 | 55.5 | 46.8 | 49.8 | 48.9 | 50.6 | 49.1 | 50.2 | 50.6 | 46.8 | 52.2 |
| draconico | 46.5 | 47.8 | 45.6 | 48.6 | 47.5 | 46.5 | 44.8 | 44.5 | 49.2 | 41.9 | 44.5 | 48.4 | 53.8 |
| espectral | 53.0 | 51.9 | 51.0 | 52.4 | 50.8 | 49.0 | 50.0 | 51.9 | 47.3 | 52.2 | 47.6 | 55.7 | 47.9 |

Fora de 40–60%: arcano bal 1000000000 39.9%, tempestade bal 1000000000 37.5%, vento bal 30 61.1% (de 312 casas).

Duração média de 50 s em todas as colunas (80% das lutas entre 40 e 60 s). Maior golpe: metade das lutas até 7% da vida, 99% até 15,5%, máximo 23,6%. Nenhuma morte em 1 golpe no mesmo nível.

Confrontos isolados fora de 20–80% (nível 1.000, 16 lutas cada): 32 de 276 no real e 41 de 276 no balanceado.

## Matriz
Aqui as duas fichas são sempre da mesma especialização (as 24 somadas, 96 lutas por linha), jogadas pelo automático. Por isso vantagens pequenas viram porcentagens altas.
"Bom" = Mítico +12, extras escolhidos, roda boa e pet nível 1.000; "médio" = Lendário +6, extras ao acaso, roda por igual, pet nível 200; "ruim" = Incomum +0, roda em ouro e experiência, sem pet.

### Diferença de nível

| Confronto (o primeiro contra o segundo) | O primeiro vence | Tempo | Maior golpe dele: comum / máximo | Morte em 1 golpe |
|---|---|---|---|---|
| 5 mil bom x 10 mil médio | 100% | 30.0 s | 8.0% / 17.5% | 0% |
| 5 mil bom x 10 mil ruim | 100% | 12.5 s | 11.4% / 24.3% | 0% |
| 5 mil bom x 10 mil bom | 19% | 42.9 s | 7.1% / 14.7% | 0% |
| 5 mil médio x 10 mil médio | 7% | 52.6 s | 6.3% / 16.2% | 0% |
| 100 x 200 (iguais) | 21% | 50.2 s | 7.1% / 14.8% | 0% |
| 1 mil x 5 mil (iguais) | 0% | 33.1 s | 3.2% / 7.2% | 0% |
| 1 mil bom x 5 mil ruim | 100% | 20.8 s | 8.5% / 20.4% | 0% |
| 1 mil bom x 10 mil ruim | 56% | 53.9 s | 7.2% / 15.6% | 0% |
| 10 milhões bom x 500 mil bom | 100% | 1.4 s | 51.3% / 100.0% | 1% |
| 10 milhões ruim x 500 mil bom | 100% | 6.8 s | 15.4% / 46.0% | 0% |
| 10 milhões ruim x 500 mil médio | 100% | 3.7 s | 28.9% / 74.5% | 0% |
| 10 milhões bom x 10 milhões ruim | 100% | 12.1 s | 10.9% / 31.4% | 0% |
| 10 milhões bom x 10 milhões médio | 100% | 29.1 s | 8.1% / 19.8% | 0% |
| 1 bilhão x nível 1 (sem nada) | 100% | 0.5 s | 100.0% / 100.0% | 100% |
| 1 bilhão sem nada x nível 1 | 100% | 0.5 s | 100.0% / 100.0% | 100% |

### Set, nível 100

| Confronto (o primeiro contra o segundo) | O primeiro vence | Tempo | Maior golpe dele: comum / máximo | Morte em 1 golpe |
|---|---|---|---|---|
| mítico +10 x lendário +10 | 100% | 41.0 s | 7.1% / 17.0% | 0% |
| lendário +8 x raro +4 | 100% | 33.5 s | 7.9% / 17.7% | 0% |
| lendário +8 x comum | 100% | 22.5 s | 9.0% / 18.8% | 0% |
| mítico +15 x mítico +0 | 100% | 34.6 s | 8.4% / 18.1% | 0% |
| mítico +10 x comum | 100% | 16.8 s | 10.0% / 22.4% | 0% |
| lendário x itens de nível 10× menor | 100% | 26.8 s | 7.9% / 17.2% | 0% |
| lendário x sem equipamento | 100% | 10.6 s | 13.6% / 50.2% | 0% |
| extras bons x extras ao acaso | 92% | 50.2 s | 7.3% / 18.4% | 0% |

### Set, nível 10000

| Confronto (o primeiro contra o segundo) | O primeiro vence | Tempo | Maior golpe dele: comum / máximo | Morte em 1 golpe |
|---|---|---|---|---|
| mítico +10 x lendário +10 | 100% | 41.6 s | 7.5% / 15.9% | 0% |
| lendário +8 x raro +4 | 100% | 33.8 s | 7.9% / 17.7% | 0% |
| lendário +8 x comum | 100% | 22.8 s | 8.1% / 21.3% | 0% |
| mítico +15 x mítico +0 | 100% | 34.8 s | 7.3% / 16.7% | 0% |
| mítico +10 x comum | 100% | 16.8 s | 9.7% / 24.2% | 0% |
| lendário x itens de nível 10× menor | 100% | 24.6 s | 7.7% / 18.1% | 0% |
| lendário x sem equipamento | 100% | 10.7 s | 13.7% / 51.2% | 0% |
| extras bons x extras ao acaso | 90% | 50.5 s | 6.8% / 14.4% | 0% |

### Set, nível 10000000

| Confronto (o primeiro contra o segundo) | O primeiro vence | Tempo | Maior golpe dele: comum / máximo | Morte em 1 golpe |
|---|---|---|---|---|
| mítico +10 x lendário +10 | 100% | 41.4 s | 7.7% / 15.5% | 0% |
| lendário +8 x raro +4 | 100% | 33.9 s | 8.2% / 16.8% | 0% |
| lendário +8 x comum | 100% | 22.8 s | 8.3% / 18.0% | 0% |
| mítico +15 x mítico +0 | 100% | 35.0 s | 7.7% / 16.4% | 0% |
| mítico +10 x comum | 100% | 16.7 s | 9.8% / 22.4% | 0% |
| lendário x itens de nível 10× menor | 100% | 24.6 s | 8.6% / 17.2% | 0% |
| lendário x sem equipamento | 100% | 10.7 s | 13.4% / 39.3% | 0% |
| extras bons x extras ao acaso | 88% | 50.5 s | 6.9% / 14.6% | 0% |

### Roda, nível 100

| Confronto (o primeiro contra o segundo) | O primeiro vence | Tempo | Maior golpe dele: comum / máximo | Morte em 1 golpe |
|---|---|---|---|---|
| boa x espalhada por igual | 85% | 50.3 s | 6.9% / 14.4% | 0% |
| boa x vazia | 100% | 47.2 s | 7.4% / 12.4% | 0% |
| boa x quase tudo em ouro e experiência | 100% | 47.3 s | 6.9% / 13.9% | 0% |
| balanceado: boa x espalhada | 82% | 49.0 s | 7.1% / 15.1% | 0% |

### Roda, nível 10000

| Confronto (o primeiro contra o segundo) | O primeiro vence | Tempo | Maior golpe dele: comum / máximo | Morte em 1 golpe |
|---|---|---|---|---|
| boa x espalhada por igual | 85% | 50.4 s | 7.0% / 16.7% | 0% |
| boa x vazia | 100% | 47.3 s | 6.7% / 14.7% | 0% |
| boa x quase tudo em ouro e experiência | 100% | 47.2 s | 7.2% / 14.4% | 0% |
| balanceado: boa x espalhada | 89% | 49.2 s | 6.8% / 15.1% | 0% |

### Roda, nível 10000000

| Confronto (o primeiro contra o segundo) | O primeiro vence | Tempo | Maior golpe dele: comum / máximo | Morte em 1 golpe |
|---|---|---|---|---|
| boa x espalhada por igual | 74% | 50.6 s | 7.1% / 19.0% | 0% |
| boa x vazia | 100% | 47.5 s | 7.3% / 14.1% | 0% |
| boa x quase tudo em ouro e experiência | 100% | 47.3 s | 6.7% / 15.2% | 0% |
| balanceado: boa x espalhada | 90% | 49.5 s | 6.9% / 13.6% | 0% |

### Pet, nível 1.000

| Confronto (o primeiro contra o segundo) | O primeiro vence | Tempo | Maior golpe dele: comum / máximo | Morte em 1 golpe |
|---|---|---|---|---|
| pet nível 50 x sem pet | 70% | 50.3 s | 7.4% / 13.3% | 0% |
| pet nível 1.000 Sombrio x sem pet | 100% | 45.1 s | 7.0% / 16.0% | 0% |
| pet nível 1.000 Divino x sem pet | 100% | 46.5 s | 6.7% / 15.8% | 0% |
| Sombrio x Divino | 20% | 48.1 s | 7.4% / 13.5% | 0% |
| pet nível 1.000 x pet nível 50 | 99% | 44.7 s | 7.3% / 16.0% | 0% |
| balanceado: pet nível 1.000 x sem pet | 49% | 49.8 s | 6.8% / 13.4% | 0% |

### Extras escolhidos x extras ao acaso (nível 5 mil, mítico +10)

| Confronto (o primeiro contra o segundo) | O primeiro vence | Tempo | Maior golpe dele: comum / máximo | Morte em 1 golpe |
|---|---|---|---|---|
| grupo bons | 89% | 48.6 s | 8.3% / 15.9% | 0% |
| grupo ataque | 68% | 45.8 s | 7.5% / 15.1% | 0% |
| grupo defesa | 20% | 53.1 s | 6.1% / 14.9% | 0% |
| só atk | 0% | 47.7 s | 5.3% / 11.9% | 0% |
| só hp | 0% | 53.3 s | 5.1% / 9.9% | 0% |
| só def | 0% | 49.5 s | 4.4% / 9.3% | 0% |
| só crit | 0% | 47.6 s | 5.0% / 9.3% | 0% |
| só critDmg | 0% | 47.4 s | 5.1% / 12.0% | 0% |
| só aspd | 0% | 47.7 s | 4.5% / 9.4% | 0% |
| só cdr | 0% | 47.4 s | 5.0% / 10.9% | 0% |
| só sk | 0% | 47.5 s | 5.3% / 11.4% | 0% |
| só ls | 0% | 54.2 s | 4.9% / 9.8% | 0% |

### Roda toda num atributo só x roda boa (nível 5 mil)

| Confronto (o primeiro contra o segundo) | O primeiro vence | Tempo | Maior golpe dele: comum / máximo | Morte em 1 golpe |
|---|---|---|---|---|
| só atk | 2% | 47.6 s | 6.0% / 15.2% | 0% |
| só hp | 2% | 54.1 s | 6.1% / 12.3% | 0% |
| só def | 0% | 49.6 s | 5.9% / 12.8% | 0% |
| só crit | 0% | 47.8 s | 6.0% / 11.5% | 0% |
| só aspd | 0% | 47.5 s | 5.1% / 10.8% | 0% |
| só sk | 1% | 47.7 s | 5.8% / 13.9% | 0% |
| só critDmg | 1% | 47.4 s | 5.6% / 12.4% | 0% |
| só cdr | 0% | 47.7 s | 5.5% / 14.4% | 0% |
| só mspd | 0% | 47.2 s | 5.1% / 10.2% | 0% |
| só mpr | 0% | 47.5 s | 5.3% / 11.7% | 0% |
| só ls | 0% | 48.1 s | 5.3% / 10.7% | 0% |
| só refl | 0% | 47.4 s | 5.5% / 12.1% | 0% |
| só heal | 0% | 47.4 s | 5.0% / 10.4% | 0% |
| só dot | 0% | 47.3 s | 5.1% / 10.7% | 0% |
| só aoe | 0% | 47.9 s | 5.6% / 11.1% | 0% |
| só summ | 0% | 47.3 s | 5.1% / 11.2% | 0% |

### Conjunto de 6 peças x o mesmo set sem conjunto (nível 5 mil)

| Confronto (o primeiro contra o segundo) | O primeiro vence | Tempo | Maior golpe dele: comum / máximo | Morte em 1 golpe |
|---|---|---|---|---|
| bastiao | 100% | 50.2 s | 7.1% / 16.2% | 0% |
| dragao | 100% | 41.8 s | 8.3% / 15.8% | 0% |
| arcano | 100% | 41.2 s | 6.6% / 14.6% | 0% |
| ceifador | 100% | 46.7 s | 6.7% / 14.6% | 0% |
| tempestade | 93% | 48.2 s | 6.9% / 14.6% | 0% |
| aurora | 100% | 50.4 s | 7.0% / 17.7% | 0% |
| pacto | 96% | 48.2 s | 7.1% / 13.6% | 0% |
| lotus | 100% | 44.8 s | 7.0% / 14.9% | 0% |
| fortuna | 70% | 50.5 s | 6.7% / 13.4% | 0% |

### Todas as gemas iguais x gemas misturadas (nível 5 mil, mítico)

| Confronto (o primeiro contra o segundo) | O primeiro vence | Tempo | Maior golpe dele: comum / máximo | Morte em 1 golpe |
|---|---|---|---|---|
| rubi | 48% | 47.0 s | 7.1% / 13.6% | 0% |
| safira | 10% | 47.9 s | 7.1% / 13.4% | 0% |
| esmeralda | 39% | 49.4 s | 7.1% / 16.2% | 0% |
| topazio | 21% | 47.1 s | 7.4% / 13.7% | 0% |

## Navegador
| Teste | Resultado |
|---|---|
| Fila real, 1.000 × 1.000 (mago fogo × guerreiro armas) | 59 e 66 s, maior golpe 8,0%, +15/−10 no ranking |
| Fila balanceado, mesmos heróis | 61 e 63 s, um venceu cada, maior golpe 9,5% |
| Duelo na cidade | 57 s, sem pontos |
| 1 bilhão × 1, real | 1 golpe, 2 s, pontos valem |
| 1 bilhão × 1, balanceado | 66 s, luta parelha (golpes de até 12,3% e 8,2%) |
| 10 milhões bom × 500 mil bom | 4 e 5 s |
| Vida nas duas telas | diferença comum de 0 a 0,8%; picos de 25 a 29% por um instante, do tamanho de uma poção |
| Ficha inflada | cortada para 5% acima do personagem salvo |
| Golpe gigante / 5× sem parar | derrota em 2 s / 4 s, sem pontos, na lista de suspeitos |
| Imortal que não bate | derrota aos 88 s, na lista de suspeitos |
| Desistência combinada | 0 ponto |
| Honestos | nenhum suspeito de PvP, nenhum erro no console |
| Robôs da arena (1×1) | 32 a 37 s, jogador vence com 50 a 72% da vida |

Simulador × navegador: antes do ajuste final o vencedor bateu em 8 de 8 lutas; depois dele, em 3 confrontos medidos, os favoritos venceram (47/52/20 s no simulador, 56/59/34 s no navegador, com a máquina carregada a cerca de 10 quadros por segundo).

## Limitações
- Um imortal que também bate normal costuma vencer antes de o servidor ter certeza.
- Um trapaceiro que fique logo abaixo do limite ainda bate mais que um honesto médio.
- No balanceado, no nível 1 bilhão, a roda enche todos os espaços e algumas especializações saem um pouco da faixa.
- `ferramentas/poder_sim.mjs` não roda mais; ficou só como histórico.
- A batalha 5×5 não foi jogada no navegador. Pelas contas, o dano médio ficou 11% maior e a vida 2,5% maior que antes.
