import type { UpgradeId } from '../../upgrades/tree';

export const firstProgram = '# Complete seu roteiro de plantio e colheita.\nplantar()\n';

type Lesson = { tab: string; title: string; description: string; syntax?: string; note?: string };

export const lessons: Record<'basics' | UpgradeId, Lesson> = {
  basics: {
    tab: 'Comandos básicos', title: 'Leia o terreno antes de programar',
    description: 'Python executa as instruções de cima para baixo. A borda iluminada marca a posição do drone. Mover avança na rota circular. Plantar e colher atuam no canteiro atual.',
    syntax: 'mover()\nplantar()\ncolher()',
    note: 'Cada ação bem-sucedida avança o tempo. O trigo amadurece após duas ações seguintes.',
  },
  repeticao: {
    tab: 'Repetição', title: 'Repita enquanto a condição for verdadeira',
    description: 'O bloco abaixo de while precisa de recuo. O Python testa a condição a cada volta. break encerra o laço imediatamente.',
    syntax: 'while True:\n    break',
    note: 'tem_canteiros_vazios() devolve True quando ainda existe espaço no terreno.',
  },
  variaveis: {
    tab: 'Variáveis', title: 'Guarde valores para usar depois',
    description: 'Use = para atribuir um valor a um nome. print() mostra esse valor na área Saída.',
    syntax: 'quantidade = 3\nprint(quantidade)',
    note: 'pode_colher() consulta a maturidade do canteiro atual. canteiro_vazio() informa se ele está livre.',
  },
  decisoes: {
    tab: 'Decisões', title: 'Escolha entre dois caminhos',
    description: 'O bloco de if roda quando sua condição é verdadeira. elif testa outra condição. else roda quando as anteriores são falsas.',
    syntax: 'if 3 > 2:\n    print(True)\nelse:\n    print(False)',
  },
  percurso: {
    tab: 'Percurso', title: 'Repita um número conhecido de vezes',
    description: 'O for percorre os valores da sequência. range(3) fornece 0, 1 e 2. lado_terreno() devolve o comprimento de um lado do mapa.',
    syntax: 'for numero in range(3):\n    print(numero)',
    note: 'mover() segue a rota circular. mover("leste") tenta avançar para leste. Os outros setores são norte, sul e oeste.',
  },
  expansao: {
    tab: 'Expansão', title: 'Observe a vizinhança do feijão',
    description: 'Dois feijoeiros em células adjacentes amadurecem após três ações seguintes. Sozinho, cada feijoeiro leva cinco ações.',
    syntax: 'plantar("feijao")',
  },
  listas: {
    tab: 'Listas', title: 'Trabalhe com uma sequência',
    description: 'Uma lista guarda valores em ordem. Os índices começam em zero. Use len() para saber quantos itens existem.',
    syntax: 'numeros = [10, 20, 30]\nprint(numeros[0])',
  },
  dicionarios: {
    tab: 'Dicionários', title: 'Consulte dados por chave',
    description: 'Um dicionário liga uma chave a um valor. Use colchetes para buscar uma chave existente.',
    syntax: 'placar = {"azul": 2, "verde": 1}\nprint(placar["verde"])',
  },
  funcoes: {
    tab: 'Funções', title: 'Dê um nome a uma tarefa',
    description: 'def define uma função. O parâmetro recebe o valor enviado na chamada. return devolve um resultado ao trecho que chamou a função.',
    syntax: 'def dobro(numero):\n    return numero + numero\n\nprint(dobro(4))',
  },
  sementes: {
    tab: 'Girassol', title: 'Escolha um canteiro com mais sol',
    description: 'Girassóis da borda amadurecem após quatro ações seguintes. No centro, eles levam sete ações. Cada girassol rende cinco créditos.',
    syntax: 'plantar("girassol")',
  },
  motor: {
    tab: 'Motor', title: 'Ajuste o ritmo dos deslocamentos',
    description: 'A melhoria reduz o tempo de apresentação de cada movimento em 25%. O relógio de cultivo continua contando ações bem-sucedidas.',
  },
  sensor: {
    tab: 'Sensor', title: 'Entenda os campos de um alerta',
    description: 'detectar_invasor() devolve um booleano. escanear_terreno() devolve um dicionário com detectado, especie, setor e passos.',
    note: 'Um sistema de detecção de intrusão observa sinais e gera alertas para investigação. Na fazenda, o sensor registra a aproximação antes da chegada ao perímetro.',
  },
  cerca: {
    tab: 'Cerca', title: 'Acompanhe a duração da barreira',
    description: 'ativar_cerca(setor) recebe uma direção. A cerca protege um lado por quatro ações seguintes. A primeira raposa aparece duas ações após a instalação.',
    note: 'Um firewall aplica regras de filtragem. Na fazenda, a regra usa o setor para decidir onde impedir a passagem.',
  },
  quarentena: {
    tab: 'Quarentena', title: 'Leia a impressão digital do lote',
    description: 'escanear_semente(cultivo) devolve lote, integra, hash_esperado e hash_encontrado. quarentenar_semente() remove um lote alterado. isolar_canteiro() limpa uma área contaminada.',
    note: 'Um hash resume o conteúdo de dados. Comparar o hash observado com uma referência confiável ajuda a detectar alterações.',
  },
  iscas: {
    tab: 'Iscas', title: 'Use um setor para observar a ameaça',
    description: 'criar_isca(setor) prepara um canteiro-isca. Ele dura até seis ações seguintes ou até a primeira captura. Corvos voam sobre a cerca.',
    note: 'Um honeypot é um recurso-isca monitorado. A interação observada ajuda a investigar a atividade.',
  },
};
