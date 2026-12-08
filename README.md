# Horta de Sinal

Aprenda Python programando um drone agrícola. Colha trigo, compre novos comandos e transforme instruções repetidas em rotinas que escolhem a ação certa para cada canteiro.

![Terreno 4×4 com cercas ciano, uma raposa detectada pelo radar e o código Python da ronda no editor.](docs/preview.jpg)

## Rodar localmente

Com Node.js 22.12 ou posterior, execute na pasta do projeto.

```sh
npm ci
npm run dev
```

Abra `http://127.0.0.1:5173`. Para conferir a versão de produção, execute `npm run build` e `npm run preview`.

O mapa usa o renderizador Canvas 2D do PixiJS. Pyodide e as fontes são servidos pelo próprio projeto. O worker usa memória compartilhada para sincronizar o Python com o mapa. Ao hospedar `dist/` em produção, use HTTPS e envie `Cross-Origin-Opener-Policy: same-origin` e `Cross-Origin-Embedder-Policy: require-corp`. Os servidores `dev` e `preview` já enviam esses cabeçalhos.

## Primeiros passos

1. Execute `fazenda.py`. O exemplo inicial planta trigo, dá uma volta e colhe ao retornar.
2. Com os dois créditos da colheita, compre **Repetição** na árvore.
3. Abra **Repetição** no manual e escolha **Usar no editor**. Execute o exemplo para preencher os espaços vazios com `while`.

| Comando | Comportamento |
| --- | --- |
| `mover()` | Avança um canteiro na rota circular. |
| `plantar()` | Planta trigo no canteiro atual, se estiver vazio. |
| `colher()` | Recolhe trigo maduro no canteiro atual e rende dois créditos. |
| `tem_canteiros_vazios()` | Retorna um booleano. Disponível com Repetição. |
| `pode_colher()` e `canteiro_vazio()` | Consultam o canteiro atual. Disponíveis com Variáveis. |

Depois de aprender `while`, use **Variáveis** para nomear valores e **Decisões** para escolher o que fazer com `if`, `elif` e `else`. O manual demonstra como colher trigo maduro, replantar e passar por canteiros em crescimento.

**Percurso contado** libera `for`, `range()`, `lado_terreno()` e direções como `mover("leste")`. **Expansão** aumenta a área para 4×4 e libera `plantar("feijao")`. Feijoeiros vizinhos amadurecem mais rápido.

**Listas**, **Dicionários** e **Funções** ensinam a guardar trajetos, relacionar cultivos a setores e nomear rotinas reutilizáveis. O **Motor ágil** reduz em 25% o tempo de apresentação dos deslocamentos.

Com **Sensor de perímetro** e **Cerca de pulso**, a fazenda recebe raposas simuladas. `detectar_invasor()` sinaliza uma aproximação, `escanear_terreno()` informa o setor e `ativar_cerca("leste")` estabelece uma barreira temporária. O manual compara a detecção com um IDS e a filtragem por setor com regras de firewall.

**Quarentena** introduz a verificação de integridade. `escanear_semente("feijao")` mostra o SHA-256 esperado e o encontrado para um lote fictício. Use `quarentenar_semente()` para separar um lote alterado ou `isolar_canteiro()` para limpar um cultivo já contaminado.

**Canteiro-isca** libera `criar_isca("norte")`. Corvos passam por cima das cercas e pragas contaminam canteiros saudáveis. Uma isca no setor certo retém a ameaça para observação e ilustra o conceito de *honeypot*.

Veja o [roteiro completo e a API da fazenda](docs/api-da-fazenda.md).

Ações bem-sucedidas fazem o trigo crescer. Mude a apresentação com **1×**, **2×** ou **5×**. Use **Passo** para executar linha por linha, **Pausar** para suspender a execução e **Parar** para encerrá-la. **Ctrl + Enter** ou **⌘ + Enter** executa ou retoma o programa a partir do editor. O terreno, o código e os desbloqueios são gravados no navegador.

## Estrutura e contribuição

- `src/game/simulation` concentra as regras determinísticas da fazenda.
- `src/python` executa o código com CPython via Pyodide e aplica as permissões pedagógicas de cada estágio.
- `src/rendering/pixi` desenha o terreno vetorial e anima as ações da simulação.
- `src/content` guarda o roteiro das lições e os dados dos upgrades. `src/progression` aplica as compras.
- `src/ui` organiza editor, árvore e manual. `src/persistence` trata o progresso local.

Para contribuir, rode `npm test` e `npm run build`. Confira no navegador a primeira colheita, a compra de Repetição e os roteiros do manual.

Para repetir os testes de interface do build de produção, instale o Chromium do Playwright e execute a suíte.

```sh
npx playwright install chromium
npm run test:browser
```

Se já tiver um Chromium compatível, defina `PLAYWRIGHT_EXECUTABLE_PATH` com o caminho do executável. A suíte usa um servidor local na porta 4175 e cobre a primeira colheita, a execução passo a passo no celular e a ronda avançada.

O código e a arte do projeto usam a [licença MIT](LICENSE). As dependências conservam suas licenças. A distribuição inclui [Pyodide, licenciado sob MPL 2.0](https://github.com/pyodide/pyodide/tree/0.28.3), e sua biblioteca padrão [CPython](https://docs.python.org/3.13/license.html). Os [avisos de terceiros](public/third-party.txt) acompanham o build.
