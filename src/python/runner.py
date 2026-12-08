import ast
import json
import sys

COMMANDS = frozenset(("mover", "plantar", "colher"))
QUERIES = {
    "tem_canteiros_vazios": "repeticao",
    "pode_colher": "variaveis",
    "canteiro_vazio": "variaveis",
    "lado_terreno": "percurso",
}
UPGRADE_NAMES = {"repeticao": "Repetição", "variaveis": "Variáveis", "decisoes": "Decisões",
                 "percurso": "Percurso contado", "expansao": "Expansão"}
BUILTINS = {"print": "variaveis", "range": "percurso"}
COMMAND_ARGUMENTS = {"mover": "percurso", "plantar": "expansao"}
FILENAME = "fazenda.py"


class LessonError(Exception):
    def __init__(self, line, message):
        self.line = line
        super().__init__(message)


def require(upgrade, unlocked, line):
    if upgrade not in unlocked:
        raise LessonError(line, f"Compre {UPGRADE_NAMES[upgrade]} na árvore para usar esta instrução.")


def validate(tree, unlocked):
    for node in ast.walk(tree):
        if isinstance(node, ast.Call):
            name = node.func.id if isinstance(node.func, ast.Name) else None
            if name in QUERIES:
                require(QUERIES[name], unlocked, node.lineno)
            elif name in BUILTINS:
                require(BUILTINS[name], unlocked, node.lineno)
                valid_count = len(node.args) <= 6 if name == "print" else 1 <= len(node.args) <= 3
                if node.keywords or not valid_count:
                    raise LessonError(node.lineno, f"Confira os argumentos de {name}() no Manual.")
                continue
            elif name not in COMMANDS:
                raise LessonError(node.lineno, "Use os comandos liberados no Manual.")
            if name in COMMAND_ARGUMENTS and len(node.args) == 1 and not node.keywords:
                require(COMMAND_ARGUMENTS[name], unlocked, node.lineno)
            elif node.args or node.keywords:
                raise LessonError(node.lineno, f"Use {name}() sem argumentos nesta etapa.")
        elif isinstance(node, (ast.While, ast.Pass, ast.Break, ast.Continue, ast.BoolOp, ast.UnaryOp)):
            require("repeticao", unlocked, node.lineno)
            if isinstance(node, ast.While) and node.orelse:
                raise LessonError(node.orelse[0].lineno, "Este exercício usa while sem o bloco else.")
            if isinstance(node, ast.UnaryOp) and isinstance(node.op, ast.USub):
                require("variaveis", unlocked, node.lineno)
            elif isinstance(node, ast.UnaryOp) and not isinstance(node.op, ast.Not):
                raise LessonError(node.lineno, "Use not para inverter uma condição ou - para um número negativo.")
        elif isinstance(node, (ast.Assign, ast.AugAssign, ast.BinOp, ast.Compare)):
            require("variaveis", unlocked, node.lineno)
        elif isinstance(node, ast.If):
            require("decisoes", unlocked, node.lineno)
        elif isinstance(node, ast.For):
            require("percurso", unlocked, node.lineno)
        elif isinstance(node, ast.Constant):
            if type(node.value) is bool:
                require("repeticao", unlocked, node.lineno)
            elif type(node.value) is int and abs(node.value) <= 1_000_000:
                require("variaveis", unlocked, node.lineno)
            elif type(node.value) is str and len(node.value) <= 180:
                require("percurso", unlocked, node.lineno)
            else:
                raise LessonError(node.lineno, "Use booleanos, inteiros de até um milhão ou textos curtos.")
        elif isinstance(node, ast.Name):
            if node.id.startswith("_") and node.id != "_":
                raise LessonError(node.lineno, "Comece o nome da variável com uma letra.")
            if node.id in COMMANDS or node.id in QUERIES or node.id in BUILTINS:
                if isinstance(node.ctx, ast.Store):
                    raise LessonError(node.lineno, "Escolha um nome diferente dos comandos da fazenda.")
            else:
                require("variaveis", unlocked, node.lineno)
        elif not isinstance(node, (ast.Module, ast.Expr, ast.Load, ast.Store, ast.And, ast.Or, ast.Not,
                                   ast.Add, ast.Sub, ast.USub, ast.Eq, ast.NotEq, ast.Lt, ast.LtE,
                                   ast.Gt, ast.GtE)):
            raise LessonError(getattr(node, "lineno", 1), "Esta estrutura ainda está bloqueada. Veja o Manual.")


def execute(source, unlocked_json, command, query, on_line, on_output, stopped):
    unlocked = frozenset(json.loads(unlocked_json))
    last_line = 1
    steps = 0
    output_count = 0

    def trace(frame, event, _arg):
        nonlocal last_line, steps
        if frame.f_code.co_filename != FILENAME:
            return None
        if event == "line":
            last_line = frame.f_lineno
            steps += 1
            if stopped():
                raise KeyboardInterrupt
            if steps > 12_000:
                raise LessonError(last_line, "O laço ficou repetindo sem agir. Confira a condição de parada.")
            on_line(last_line)
        return trace

    def action(name):
        def perform(*args):
            nonlocal steps
            steps = 0
            line = sys._getframe(1).f_lineno
            if args and type(args[0]) is not str:
                raise LessonError(line, f"Use texto entre aspas como argumento de {name}().")
            result = command(name, line, *args)
            if stopped():
                raise KeyboardInterrupt
            return result
        return perform

    def read(name):
        return lambda: query(name)

    def show(*values):
        nonlocal output_count
        output_count += 1
        if output_count <= 100:
            on_output(" ".join(map(str, values))[:320])

    try:
        if len(source) > 24_000:
            raise LessonError(1, "O programa está acima do limite de 24.000 caracteres.")
        tree = ast.parse(source, filename=FILENAME)
        validate(tree, unlocked)
        program = compile(tree, FILENAME, "exec")
        environment = {"__builtins__": {}, **{name: action(name) for name in COMMANDS}}
        environment.update({name: read(name) for name, upgrade in QUERIES.items() if upgrade in unlocked})
        if "variaveis" in unlocked:
            environment["print"] = show
        if "percurso" in unlocked:
            environment["range"] = range
        sys.settrace(trace)
        try:
            exec(program, environment)
        finally:
            sys.settrace(None)
        return json.dumps({"status": "finished", "message": "Programa concluído."})
    except KeyboardInterrupt:
        return json.dumps({"status": "stopped", "message": "Execução interrompida."})
    except SyntaxError as error:
        message = "Confira a indentação desta linha." if isinstance(error, IndentationError) else "Confira a sintaxe desta linha. Verifique os parênteses e os dois-pontos."
        return json.dumps({"status": "error", "line": error.lineno or 1, "message": message})
    except LessonError as error:
        return json.dumps({"status": "error", "line": error.line, "message": str(error)})
    except NameError as error:
        return json.dumps({"status": "error", "line": last_line, "message": f"Defina {error.name} antes de usar este nome."})
    except (TypeError, ValueError, ArithmeticError) as error:
        return json.dumps({"status": "error", "line": last_line, "message": f"Confira os valores desta operação. {error}"})
