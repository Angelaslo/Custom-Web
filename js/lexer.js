/* =============================================================================
   Rama 1 — Analizador léxico (Fase 1)
   Convierte el texto fuente en una lista de tokens para el parser.
   ============================================================================= */

/* -----------------------------------------------------------------------------
   A — Patrones (orden = prioridad: gana el primero que coincida)
   ----------------------------------------------------------------------------- */
export const TOKEN_RULES = [
    { type: 'Identificador', regex: /^\$[a-zA-Z0-9_]+/ },
    /* \\b: la palabra reservada debe ser token completo (evita List→Listas, macro→macros, Title→Titles, etc.) */
    {
        type: 'Palabra reservada',
        regex: /^(def|macro|import|apply|end|Title|Link|Image|List|Table|Button)\b/,
    },
    { type: 'Operador', regex: /^(:|[+\-*\/])/ },
    { type: 'Delimitador', regex: /^;/ },
    /* ! va en literales (títulos con ¡…!, preguntas, etc.) — no se usa BANG en la gramática */
    { type: 'Símbolo Terminal', regex: /^[#\[\]\(\)]/ },
    {
        type: 'Literal',
        /* Sin \\n\\r: un literal no cruza líneas (evita que # texto se coma el apply de la siguiente línea). */
        regex:
            /^[a-zA-Z0-9áéíóúÁÉÍÓÚñÑüÜ¿¡çÇ \t\.\,\"\'\@\&\-\?\!\_\u00B7\u2013\u2014]+/,
    },
];

/* -----------------------------------------------------------------------------
   B — Lexema → símbolo gramatical (kind) + categoría visual (category)
   ----------------------------------------------------------------------------- */
const RESERVED_TO_KIND = {
    apply: 'KW_APPLY',
    Title: 'KW_TITLE',
    Link: 'KW_LINK',
    Image: 'KW_IMAGE',
    List: 'KW_LIST',
    Table: 'KW_TABLE',
    Button: 'KW_BUTTON',
    def: 'KW_DEF',
    macro: 'KW_MACRO',
    import: 'KW_IMPORT',
    end: 'KW_END',
};

const SYM_TO_KIND = {
    '#': 'HASH',
    '[': 'LBRACK',
    ']': 'RBRACK',
    '(': 'LPAREN',
    ')': 'RPAREN',
};

const OP_LEXEME_TO_KIND = {
    ':': 'COLON',
    '+': 'OP_PLUS',
    '-': 'OP_MINUS',
    '*': 'OP_MUL',
    '/': 'OP_DIV',
};

function normalizeLexeme(category, lexeme) {
    if (category === 'Identificador') return { kind: 'MACRO_ID', category };
    if (category === 'Operador') {
        const kind = OP_LEXEME_TO_KIND[lexeme];
        return { kind: kind || 'OP_UNKNOWN', category };
    }
    if (category === 'Delimitador') return { kind: 'SEMICOLON', category };
    if (category === 'Literal') return { kind: 'LITERAL', category };
    if (category === 'Palabra reservada') {
        const kind = RESERVED_TO_KIND[lexeme];
        return { kind: kind || 'KW_UNKNOWN', category };
    }
    if (category === 'Símbolo Terminal') {
        const kind = SYM_TO_KIND[lexeme];
        return { kind: kind || 'SYM_UNKNOWN', category };
    }
    return { kind: 'UNKNOWN', category };
}

/* -----------------------------------------------------------------------------
   C — tokenize: cadena → tokens + EOF
   * y - como viñeta de lista solo al inicio de línea (con espacio después).
   ----------------------------------------------------------------------------- */
/**
 * @returns {{ kind: string, lexeme: string, line: number, category: string }[]}
 */
export function tokenize(sourceCode) {
    const tokens = [];
    let cursor = 0;
    let currentLine = 1;
    let atLineStart = true;

    while (cursor < sourceCode.length) {
        const remainingCode = sourceCode.substring(cursor);

        if (remainingCode.startsWith('\n')) {
            currentLine++;
            cursor++;
            atLineStart = true;
            continue;
        }

        const whitespace = remainingCode.match(/^[ \t\r]+/);
        if (whitespace) {
            cursor += whitespace[0].length;
            continue;
        }

        if (atLineStart) {
            if (remainingCode.startsWith('*') && /^\*\s/.test(remainingCode)) {
                tokens.push({ kind: 'STAR', lexeme: '*', line: currentLine, category: 'Símbolo Terminal' });
                cursor += 1;
                atLineStart = false;
                continue;
            }
            if (remainingCode.startsWith('-') && /^-\s/.test(remainingCode)) {
                tokens.push({ kind: 'MINUS', lexeme: '-', line: currentLine, category: 'Símbolo Terminal' });
                cursor += 1;
                atLineStart = false;
                continue;
            }
        }

        let match = null;
        let matchedCategory = null;

        for (const rule of TOKEN_RULES) {
            const result = remainingCode.match(rule.regex);
            if (result) {
                match = result[0];
                matchedCategory = rule.type;
                cursor += result[0].length;
                break;
            }
        }

        if (match) {
            const { kind, category } = normalizeLexeme(matchedCategory, match);
            tokens.push({ kind, lexeme: match, line: currentLine, category });
            atLineStart = false;
        } else {
            const illegalChar = sourceCode[cursor];
            tokens.push({
                kind: 'LEX_ERROR',
                lexeme: illegalChar,
                line: currentLine,
                category: 'T_ERROR',
                message: `Símbolo ilegal "${illegalChar}"`,
            });
            cursor++;
            atLineStart = false;
        }
    }

    tokens.push({ kind: 'EOF', lexeme: '', line: tokens.length ? tokens[tokens.length - 1].line : 1, category: 'EOF' });
    return tokens;
}
