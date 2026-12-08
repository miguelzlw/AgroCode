import ast
import json
import sys

COMMANDS = frozenset(("mover", "plantar", "colher"))
QUERY = "tem_canteiros_vazios"
FILENAME = "fazenda.py"


class LessonError(Exception):
    def __init__(self, line, message):
        self.line = line
        super().__init__(message)


def validate(tree, unlocked):
    for node in ast.walk(tree):
        if isinstance(node, ast.Call):
            name = node.func.id if isinstance(node.func, ast.Name) else None
            if name == QUERY and not unlocked:
                raise LessonError(node.lineno, "Compre Repetição para consultar os canteiros.")
            if name not in COMMANDS and name != QUERY:
                raise LessonError(node.lineno, "Use os comandos liberados no Manual.")
            if node.args or node.keywords:
                raise LessonError(node.lineno, f"Use {name}() sem argumentos nesta etapa.")
        elif isinstance(node, (ast.While, ast.Pass, ast.Break, ast.Continue, ast.BoolOp, ast.UnaryOp)):
            if not unlocked:
                raise LessonError(node.lineno, "Compre Repetição na árvore para usar laços e condições.")
            if isinstance(node, ast.While) and node.orelse:
                raise LessonError(node.orelse[0].lineno, "Este exercício usa while sem o bloco else.")
            if isinstance(node, ast.UnaryOp) and not isinstance(node.op, ast.Not):
                raise LessonError(node.lineno, "Use not para inverter uma condição.")
        elif isinstance(node, ast.Constant):
            if not unlocked or type(node.value) is not bool:
                raise LessonError(node.lineno, "Use True ou False nas condições da etapa Repetição.")
        elif isinstance(node, ast.Name):
            if node.id not in COMMANDS and (node.id != QUERY or not unlocked):
                raise LessonError(node.lineno, "Variáveis chegam em uma etapa posterior.")
        elif not isinstance(node, (ast.Module, ast.Expr, ast.Load, ast.And, ast.Or, ast.Not)):
            raise LessonError(getattr(node, "lineno", 1), "Esta estrutura ainda está bloqueada. Veja o Manual.")


def execute(source, unlocked, command, query, on_line, stopped):
    last_line = 1
    steps = 0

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
        def perform():
            nonlocal steps
            steps = 0
            result = command(name, sys._getframe(1).f_lineno)
            if stopped():
                raise KeyboardInterrupt
            return result
        return perform

    try:
        if len(source) > 24_000:
            raise LessonError(1, "O programa está acima do limite de 24.000 caracteres.")
        tree = ast.parse(source, filename=FILENAME)
        for token in tree.body:
            if not unlocked and (not isinstance(token, ast.Expr) or not isinstance(token.value, ast.Call)):
                raise LessonError(token.lineno, "Use uma chamada por instrução ou libere Repetição na árvore.")
        validate(tree, unlocked)
        program = compile(tree, FILENAME, "exec")
        environment = {"__builtins__": {}, **{name: action(name) for name in COMMANDS}}
        if unlocked:
            environment[QUERY] = query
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
