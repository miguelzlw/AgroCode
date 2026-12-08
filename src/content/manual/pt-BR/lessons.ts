export const firstProgram = '# Plante e dê uma volta no terreno\nplantar()\nmover()\nmover()\nmover()\nmover()\ncolher()';
export const loopProgram = 'while tem_canteiros_vazios():\n    plantar()\n    mover()';

export const lessons = {
  basics: {
    tab: 'Comandos básicos',
    title: 'Sua primeira colheita',
    description: 'O drone segue as instruções de cima para baixo. Plante trigo, mova o drone pelo terreno e volte para colher.',
    example: firstProgram,
  },
  repetition: {
    tab: 'Repetição',
    title: 'Preencha os canteiros com while',
    description: 'O bloco recuado se repete enquanto houver espaço. O drone passa pelos canteiros ocupados e o laço termina quando todos estiverem preenchidos.',
    example: loopProgram,
  },
};
