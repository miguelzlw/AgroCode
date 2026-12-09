// Programs used by the simulation and browser regression tests.
export const programs = {
  "basics": "# Plante e dê uma volta no terreno\nplantar()\nmover()\nmover()\nmover()\nmover()\ncolher()",
  "repeticao": "while tem_canteiros_vazios():\n    plantar()\n    mover()",
  "variaveis": "pronto = pode_colher()\nprint(pronto)\nmover()\nvazio = canteiro_vazio()\nprint(vazio)",
  "decisoes": "passos = 0\nwhile passos < 4:\n    pronto = pode_colher()\n    if pronto:\n        colher()\n        plantar()\n    elif canteiro_vazio():\n        plantar()\n    else:\n        pass\n    mover()\n    passos += 1",
  "percurso": "for linha in range(lado_terreno()):\n    for coluna in range(lado_terreno()):\n        if pode_colher():\n            colher()\n        mover()",
  "expansao": "for linha in range(lado_terreno()):\n    for coluna in range(lado_terreno()):\n        if pode_colher():\n            colher()\n        if canteiro_vazio():\n            plantar(\"feijao\")\n        mover()",
  "listas": "rota = [\"leste\", \"sul\", \"oeste\", \"norte\"]\nprint(rota[0])\nfor direcao in rota:\n    if pode_colher():\n        colher()\n    mover(direcao)",
  "dicionarios": "cultivos = {\"norte\": \"trigo\", \"sul\": \"feijao\"}\nsetores = [\"norte\", \"sul\"]\nfor setor in setores:\n    if pode_colher():\n        colher()\n    if canteiro_vazio():\n        plantar(cultivos[setor])\n    mover()",
  "funcoes": "def cuidar(semente):\n    if pode_colher():\n        colher()\n    if canteiro_vazio():\n        plantar(semente)\n        return True\n    return False\n\nfor passo in range(lado_terreno()):\n    plantou = cuidar(\"feijao\")\n    print(plantou)\n    mover()",
  "motor": "for passo in range(lado_terreno()):\n    mover()",
  "sensor": "print(escanear_terreno())\nfor passo in range(4):\n    if detectar_invasor():\n        print(escanear_terreno()[\"setor\"])\n    mover()",
  "cerca": "for passo in range(13):\n    if detectar_invasor():\n        alerta = escanear_terreno()\n        ativar_cerca(alerta[\"setor\"])\n    mover()",
  "quarentena": "for setor in range(lado_terreno()):\n    if canteiro_contaminado():\n        isolar_canteiro()\n    if pode_colher():\n        colher()\n    if canteiro_vazio():\n        lote = escanear_semente(\"feijao\")\n        if lote[\"hash_encontrado\"] != lote[\"hash_esperado\"]:\n            quarentenar_semente()\n        plantar(\"feijao\")\n    mover()",
  "iscas": "for passo in range(27):\n    if detectar_invasor():\n        alerta = escanear_terreno()\n        if alerta[\"especie\"] == \"raposa\":\n            ativar_cerca(alerta[\"setor\"])\n        else:\n            criar_isca(alerta[\"setor\"])\n    mover()"
};
