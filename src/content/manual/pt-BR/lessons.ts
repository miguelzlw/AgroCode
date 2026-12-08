import type { UpgradeId } from '../../upgrades/tree';

export const firstProgram = '# Plante e dê uma volta no terreno\nplantar()\nmover()\nmover()\nmover()\nmover()\ncolher()';
export const loopProgram = 'while tem_canteiros_vazios():\n    plantar()\n    mover()';

type Lesson = { tab: string; title: string; description: string; example: string; note?: string };

export const lessons: Record<'basics' | UpgradeId, Lesson> = {
  basics: {
    tab: 'Comandos básicos',
    title: 'Sua primeira colheita',
    description: 'O drone segue as instruções de cima para baixo. Plante trigo, mova o drone pelo terreno e volte para colher.',
    example: firstProgram,
  },
  repeticao: {
    tab: 'Repetição',
    title: 'Preencha os canteiros com while',
    description: 'O bloco recuado se repete enquanto houver espaço. O drone passa pelos canteiros ocupados e o laço termina quando todos estiverem preenchidos.',
    example: loopProgram,
  },
  variaveis: {
    tab: 'Variáveis',
    title: 'Guarde um resultado',
    description: 'Use = para dar um nome a um valor. Aqui, pronto guarda o resultado da consulta. Veja True ou False na área Saída, sob o editor.',
    example: 'pronto = pode_colher()\nprint(pronto)\nmover()\nvazio = canteiro_vazio()\nprint(vazio)',
  },
  decisoes: {
    tab: 'Decisões',
    title: 'Adapte o roteiro a cada canteiro',
    description: 'if executa seu bloco quando a condição é verdadeira. Com elif e else, você pode cuidar de canteiros vazios ou em crescimento na mesma volta.',
    example: 'passos = 0\nwhile passos < 4:\n    pronto = pode_colher()\n    if pronto:\n        colher()\n        plantar()\n    elif canteiro_vazio():\n        plantar()\n    else:\n        pass\n    mover()\n    passos += 1',
  },
  percurso: {
    tab: 'Percurso',
    title: 'Faça uma volta com for e range',
    description: 'range(n) fornece n números para o for. Neste exemplo, dois laços percorrem o quadrado inteiro. Você também pode chamar mover com "norte", "sul", "leste" ou "oeste".',
    example: 'for linha in range(lado_terreno()):\n    for coluna in range(lado_terreno()):\n        if pode_colher():\n            colher()\n        mover()',
  },
  expansao: {
    tab: 'Expansão',
    title: 'Cultive feijão no novo terreno',
    description: 'O feijão rende quatro créditos. Quando dois feijoeiros crescem em canteiros vizinhos, ambos amadurecem após três ações bem-sucedidas. Sozinho, cada feijoeiro leva cinco ações.',
    example: 'for linha in range(lado_terreno()):\n    for coluna in range(lado_terreno()):\n        if pode_colher():\n            colher()\n        if canteiro_vazio():\n            plantar("feijao")\n        mover()',
  },
};
