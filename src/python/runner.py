import ast
import json
import operator
import reprlib
import sys

COMMANDS = frozenset(("mover", "plantar", "colher", "ativar_cerca", "quarentenar_semente", "isolar_canteiro", "criar_isca"))
QUERIES = {
    "tem_canteiros_vazios": "repeticao",
    "pode_colher": "variaveis",
    "canteiro_vazio": "variaveis",
    "lado_terreno": "percurso",
    "detectar_invasor": "sensor",
    "escanear_terreno": "sensor",
    "escanear_semente": "quarentena",
    "canteiro_contaminado": "quarentena",
}
UPGRADE_NAMES = {"repeticao": "Repetição", "variaveis": "Variáveis", "decisoes": "Decisões",
                 "percurso": "Percurso contado", "expansao": "Expansão", "listas": "Listas",
                 "dicionarios": "Dicionários", "funcoes": "Funções", "sensor": "Sensor de perímetro",
                 "cerca": "Cerca de pulso", "quarentena": "Quarentena", "iscas": "Canteiro-isca", "sementes": "Sementes de girassol"}
BUILTINS = {"print": "variaveis", "range": "percurso", "len": "listas"}
COMMAND_ARGUMENTS = {"mover": "percurso", "plantar": "expansao", "ativar_cerca": "cerca", "criar_isca": "iscas"}
COMMAND_LEVEL = {"ativar_cerca": "cerca", "quarentenar_semente": "quarentena", "isolar_canteiro": "quarentena", "criar_isca": "iscas"}
FILENAME = "fazenda.py"


class LessonError(Exception):
    def __init__(self, line, message):
        self.line = line
        super().__init__(message)


def require(upgrade, unlocked, line):
    if upgrade not in unlocked:
        raise LessonError(line, f"Compre {UPGRADE_NAMES[upgrade]} na árvore para usar esta instrução.")


def validate(tree, unlocked):
    reserved = set(COMMANDS) | QUERIES.keys() | BUILTINS.keys()
    defined_functions = {node.name for node in ast.walk(tree) if isinstance(node, ast.FunctionDef)}
    for node in ast.walk(tree):
        if isinstance(node, ast.Call):
            name = node.func.id if isinstance(node.func, ast.Name) else None
            if name in QUERIES:
                require(QUERIES[name], unlocked, node.lineno)
                max_args = 1 if name == "escanear_semente" else 0
                if node.keywords or len(node.args) > max_args:
                    raise LessonError(node.lineno, f"Confira os argumentos de {name}() no Manual.")
                continue
            elif name in BUILTINS:
                require(BUILTINS[name], unlocked, node.lineno)
                argument_range = {"print": range(7), "range": range(1, 4), "len": range(1, 2)}
                valid_count = len(node.args) in argument_range[name]
                if node.keywords or not valid_count:
                    raise LessonError(node.lineno, f"Confira os argumentos de {name}() no Manual.")
                continue
            elif name in defined_functions:
                require("funcoes", unlocked, node.lineno)
                if node.keywords:
                    raise LessonError(node.lineno, "Envie os parâmetros da função na ordem em que foram definidos.")
                continue
            elif name not in COMMANDS:
                raise LessonError(node.lineno, "Use os comandos liberados no Manual.")
            if name in COMMAND_LEVEL:
                require(COMMAND_LEVEL[name], unlocked, node.lineno)
            if name in ("ativar_cerca", "criar_isca") and not node.args:
                raise LessonError(node.lineno, f'Indique um setor, como {name}("leste").')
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
            if isinstance(node, ast.AugAssign) and not isinstance(node.target, ast.Name):
                raise LessonError(node.lineno, "Use += apenas com uma variável. Para itens, use itens[chave] = valor.")
        elif isinstance(node, ast.If):
            require("decisoes", unlocked, node.lineno)
        elif isinstance(node, ast.For):
            require("percurso", unlocked, node.lineno)
        elif isinstance(node, (ast.List, ast.Subscript, ast.Slice)):
            require("listas", unlocked, node.lineno)
            if isinstance(node, ast.List) and len(node.elts) > 128:
                raise LessonError(node.lineno, "Use até 128 itens na lista.")
        elif isinstance(node, ast.Dict):
            require("dicionarios", unlocked, node.lineno)
            if len(node.keys) > 128 or None in node.keys:
                raise LessonError(node.lineno, "Use até 128 pares explícitos de chave e valor.")
        elif isinstance(node, (ast.FunctionDef, ast.Return, ast.arg, ast.arguments)):
            require("funcoes", unlocked, getattr(node, "lineno", 1))
            if isinstance(node, ast.FunctionDef):
                if node.name.startswith("_") or node.name in reserved:
                    raise LessonError(node.lineno, "Dê à função um nome próprio, diferente dos comandos da fazenda.")
                if node.decorator_list or node.returns or node.args.vararg or node.args.kwarg or node.args.kwonlyargs:
                    raise LessonError(node.lineno, "Defina a função com parâmetros simples, como def cuidar(semente):.")
            if isinstance(node, ast.arg) and (node.arg in reserved or node.arg.startswith("_") or node.annotation):
                raise LessonError(node.lineno, "Use um parâmetro simples com um nome diferente dos comandos da fazenda.")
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
            if node.id in reserved:
                if isinstance(node.ctx, ast.Store):
                    raise LessonError(node.lineno, "Escolha um nome diferente dos comandos da fazenda.")
            else:
                require("variaveis", unlocked, node.lineno)
        elif not isinstance(node, (ast.Module, ast.Expr, ast.Load, ast.Store, ast.And, ast.Or, ast.Not,
                                   ast.Add, ast.Sub, ast.USub, ast.Eq, ast.NotEq, ast.Lt, ast.LtE,
                                   ast.Gt, ast.GtE)):
            raise LessonError(getattr(node, "lineno", 1), "Esta estrutura ainda está bloqueada. Veja o Manual.")


class BoundedAddition(ast.NodeTransformer):
    def visit_List(self, node):
        self.generic_visit(node)
        if isinstance(node.ctx, ast.Load):
            return ast.copy_location(ast.Call(ast.Name("_colecao", ast.Load()), [node], []), node)
        return node

    def visit_Dict(self, node):
        self.generic_visit(node)
        return ast.copy_location(ast.Call(ast.Name("_colecao", ast.Load()), [node], []), node)

    def visit_BinOp(self, node):
        self.generic_visit(node)
        if isinstance(node.op, ast.Add):
            return ast.copy_location(ast.Call(ast.Name("_somar", ast.Load()), [node.left, node.right], []), node)
        return node

    def visit_AugAssign(self, node):
        self.generic_visit(node)
        if isinstance(node.op, ast.Add):
            read = ast.Name(node.target.id, ast.Load())
            value = ast.Call(ast.Name("_somar", ast.Load()), [read, node.value, ast.Constant(True)], [])
            return ast.copy_location(ast.Assign([node.target], value), node)
        return node


def instruction_context(tree):
    contexts = {}
    blocks = {ast.While: "while", ast.For: "for", ast.If: "if"}

    def collect(node, context, scope):
        if isinstance(node, ast.Call):
            contexts.setdefault((scope, node.lineno), set()).update(context)
        if isinstance(node, ast.FunctionDef):
            for statement in node.body:
                collect(statement, frozenset(), node.name)
            return
        label = blocks.get(type(node))
        for field, value in ast.iter_fields(node):
            next_context = context | {label} if label and field in ("body", "orelse") else context
            for child in value if isinstance(value, list) else (value,):
                if isinstance(child, ast.AST):
                    collect(child, next_context, scope)

    collect(tree, frozenset(), "<module>")
    return contexts


def execute(source, unlocked_json, command, query, on_line, on_output, stopped):
    unlocked = frozenset(json.loads(unlocked_json))
    last_line = 1
    steps = 0
    output_count = 0
    used_collection = False
    contexts = {}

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
            if stopped():
                raise KeyboardInterrupt
        return trace

    def action(name):
        def perform(*args):
            nonlocal steps
            steps = 0
            frame = sys._getframe(1)
            line = frame.f_lineno
            if args and type(args[0]) is not str:
                raise LessonError(line, f"Use texto entre aspas como argumento de {name}().")
            if name == "plantar" and args and args[0] == "girassol":
                require("sementes", unlocked, line)
            context = {"collection"} if used_collection else set()
            while frame is not None and frame.f_code.co_filename == FILENAME:
                if frame.f_code.co_name != "<module>":
                    context.add("function")
                context.update(contexts.get((frame.f_code.co_name, frame.f_lineno), ()))
                frame = frame.f_back
            result = command(name, line, ",".join(sorted(context)), *args)
            if stopped():
                raise KeyboardInterrupt
            return result
        return perform

    def read(name):
        def inspect(*args):
            if name == "escanear_semente" and args and args[0] not in ("trigo", "feijao", "girassol"):
                raise LessonError(sys._getframe(1).f_lineno, "Escolha trigo, feijao ou girassol para inspecionar um lote.")
            if name == "escanear_semente" and args and args[0] == "girassol":
                require("sementes", unlocked, sys._getframe(1).f_lineno)
            return json.loads(query(name, *args))
        return inspect

    def show(*values):
        nonlocal output_count
        output_count += 1
        if output_count <= 100:
            on_output(" ".join(value if isinstance(value, str) else reprlib.repr(value) for value in values)[:320])

    def add(left, right, in_place=False):
        if type(left) is type(right) and isinstance(left, (list, str)) and len(left) + len(right) > 512:
            raise LessonError(last_line, "Limite as listas e textos da fazenda a 512 elementos.")
        return operator.iadd(left, right) if in_place else left + right

    def observe_collection(value):
        nonlocal used_collection
        used_collection = True
        return value

    try:
        if len(source) > 24_000:
            raise LessonError(1, "O programa está acima do limite de 24.000 caracteres.")
        tree = ast.parse(source, filename=FILENAME)
        validate(tree, unlocked)
        contexts = instruction_context(tree)
        tree = ast.fix_missing_locations(BoundedAddition().visit(tree))
        program = compile(tree, FILENAME, "exec")
        environment = {"__builtins__": {}, "_somar": add, "_colecao": observe_collection, **{name: action(name) for name in COMMANDS}}
        environment.update({name: read(name) for name, upgrade in QUERIES.items() if upgrade in unlocked})
        if "variaveis" in unlocked:
            environment["print"] = show
        if "percurso" in unlocked:
            environment["range"] = range
        if "listas" in unlocked:
            environment["len"] = len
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
    except (IndexError, KeyError):
        return json.dumps({"status": "error", "line": last_line, "message": "Este índice ou chave não existe na coleção."})
    except RecursionError:
        return json.dumps({"status": "error", "line": last_line, "message": "A função se chamou vezes demais. Confira quando ela deve retornar."})
    except (TypeError, ValueError, ArithmeticError) as error:
        return json.dumps({"status": "error", "line": last_line, "message": f"Confira os valores desta operação. {error}"})
