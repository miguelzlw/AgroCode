# API da fazenda

O editor executa Python no navegador. O painel de missões mostra as ações que habilitam a próxima etapa. Depois de cumprir uma missão, use os créditos na árvore para adquirir novas construções e comandos. O manual apresenta sintaxe e comportamento da fazenda.

| Etapa | Exercício | Sintaxe ou comandos |
| --- | --- | --- |
| 1. Primeira colheita | Plante trigo e volte ao canteiro para colher. | `mover()`, `plantar()`, `colher()` |
| 2. Volta automática | Preencha os espaços vazios com um laço. | `while`, `tem_canteiros_vazios()` |
| 3. Colher na hora certa | Escolha o que fazer de acordo com o estado de cada canteiro. | Variáveis, `if/elif/else`, `pode_colher()`, `canteiro_vazio()`, `print()` |
| 4. Talhões maiores | Percorra o terreno 4×4 e plante feijão em canteiros vizinhos. | `for`, `range()`, `lado_terreno()`, argumentos de `mover()` e `plantar()` |
| 5. Rotinas reutilizáveis | Combine coleções e uma função de plantio. Entregue trigo, feijão e girassol. | Listas, dicionários, `len()`, `def`, `return`, `plantar("girassol")` |
| 6. Primeira defesa | Use os alertas para ligar a cerca no setor da raposa. | `detectar_invasor()`, `escanear_terreno()`, `ativar_cerca(setor)` |
| 7. Defesa avançada | Inspecione lotes, isole cultivos e use iscas para conter corvos e pragas. | `escanear_semente(cultivo)`, `quarentenar_semente()`, `canteiro_contaminado()`, `isolar_canteiro()`, `criar_isca(setor)` |

## Terreno e cultivos

- `mover()` avança um canteiro por uma rota circular que cobre o terreno inteiro. Com **Percurso contado**, indique uma direção entre `"norte"`, `"sul"`, `"leste"` e `"oeste"`.
- `plantar()` usa trigo por padrão. **Expansão** libera feijão e **Sementes de girassol** libera girassol. Cada plantio ocupa o canteiro atual.
- `colher()` retira um cultivo maduro e sadio do canteiro atual. Trigo rende dois créditos, feijão rende quatro e girassol rende cinco.
- `tem_canteiros_vazios()` consulta o terreno inteiro. `pode_colher()`, `canteiro_vazio()` e `canteiro_contaminado()` consultam a célula sob o drone.
- `lado_terreno()` devolve `2` ou `4`. Dois `for` aninhados com `range(lado_terreno())` dão uma volta completa usando `mover()`.

Cada ação bem-sucedida avança um passo de tempo. As consultas devolvem valores sem avançar o relógio. O trigo amadurece após duas ações seguintes. O feijão leva cinco ações, ou três quando plantado ao lado de outro feijoeiro saudável. O girassol leva quatro ações na borda e sete no centro.

## Perímetro e lotes

`escanear_terreno()` retorna um dicionário. Use `detectado` para saber se há uma aproximação, `especie` e `setor` para escolher a proteção, e `passos` para saber quanto falta para a chegada. O dicionário também informa `bloqueios`, `perdas`, `capturas` e `contaminacoes`.

`ativar_cerca(setor)` protege um setor por quatro ações seguintes. A cerca bloqueia raposas e pragas que chegam por esse setor. Corvos voam acima da barreira. `criar_isca(setor)` protege um setor por seis ações seguintes ou até a primeira captura. O alvo capturado fica em observação e o contador aumenta.

`escanear_semente()` consulta o próximo lote de trigo. Use `escanear_semente("feijao")` para consultar o feijão. O resultado contém `lote`, `semente`, `integra`, `hash_esperado` e `hash_encontrado`. `quarentenar_semente()` avança para o próximo lote quando encontra uma divergência. `isolar_canteiro()` limpa o canteiro contaminado sob o drone.

## Execução e recuperação

Use **1×**, **2×** ou **5×** para controlar a apresentação. O programa produz o mesmo resultado em qualquer velocidade. **Parar** mantém as ações já aplicadas. Erros de sintaxe e de uso aparecem na área **Saída**, com a linha correspondente marcada no editor. O terreno, os desbloqueios e o rascunho são gravados no navegador.

Use **Passo** para executar uma instrução de cada vez. A seleção âmbar indica a próxima linha. Clique em **Pausar** durante uma execução para suspender o programa antes da próxima instrução. Quando o programa estiver em pausa, **Continuar** retoma o ritmo normal.
