/* =============================================================================
   Rama 3 — Analizador sintáctico (Fase 2, descenso recursivo)
   Entrada: lista de tokens (termina en EOF). Salida: AST + errores.
   ============================================================================= */

/**
 * @param {object[]} tokens
 * @returns {{ ast: object, errors: { line: number, message: string }[], consumed: number }}
 */
export function parseTokens(tokens) {
    const errs = [];
    let i = 0;

    function peek() {
        return tokens[i] || { kind: 'EOF', lexeme: '', line: 1, category: 'EOF' };
    }

    function advance() {
        const t = peek();
        if (t.kind !== 'EOF') i++;
        return t;
    }

    function expect(kind) {
        const t = peek();
        if (t.kind !== kind) {
            errs.push({
                line: t.line,
                message: `Se esperaba ${kind}, se encontró ${t.kind}${t.lexeme ? ` ("${t.lexeme}")` : ''}`,
            });
            return null;
        }
        return advance();
    }

    /* Expresiones en macros: precedencia * / sobre + - */
    function parseFactor() {
        const t = peek();
        if (t.kind === 'LITERAL') {
            advance();
            return { type: 'Literal', value: t.lexeme.trim(), line: t.line };
        }
        if (t.kind === 'MACRO_ID') {
            advance();
            return { type: 'MacroRef', name: t.lexeme, line: t.line };
        }
        if (t.kind === 'LPAREN') {
            advance();
            const inner = parseExpression();
            expect('RPAREN');
            return inner;
        }
        return null;
    }

    function parseTerm() {
        let left = parseFactor();
        if (!left) return null;
        while (peek().kind === 'OP_MUL' || peek().kind === 'OP_DIV') {
            const opTok = advance();
            const right = parseFactor();
            if (!right) {
                errs.push({ line: peek().line, message: 'Falta operando después de ' + opTok.lexeme });
                break;
            }
            left = { type: 'BinaryExpr', op: opTok.lexeme, left, right };
        }
        return left;
    }

    function parseExpression() {
        let left = parseTerm();
        if (!left) return null;
        while (peek().kind === 'OP_PLUS' || peek().kind === 'OP_MINUS') {
            const opTok = advance();
            const right = parseTerm();
            if (!right) {
                errs.push({ line: peek().line, message: 'Falta operando después de ' + opTok.lexeme });
                break;
            }
            left = { type: 'BinaryExpr', op: opTok.lexeme, left, right };
        }
        return left;
    }

    function parseMacroDecl() {
        const idTok = expect('MACRO_ID');
        expect('COLON');
        const val = parseExpression();
        expect('SEMICOLON');
        return { type: 'MacroDecl', name: idTok?.lexeme, value: val, line: idTok?.line };
    }

    function parseApply() {
        expect('KW_APPLY');
        const idTok = expect('MACRO_ID');
        expect('SEMICOLON');
        return { type: 'Apply', name: idTok?.lexeme, line: idTok?.line };
    }

    function parseBracketContent() {
        expect('LBRACK');
        const t = peek();
        let inner = null;
        if (t.kind === 'LITERAL') {
            advance();
            inner = t.lexeme.trim();
        }
        expect('RBRACK');
        return inner;
    }

    function parseTitleBlock() {
        const kw = expect('KW_TITLE');
        const inner = parseBracketContent();
        return { type: 'Title', text: inner, line: kw?.line };
    }

    function parseLinkBlock() {
        const kw = expect('KW_LINK');
        const inner = parseBracketContent();
        return { type: 'Link', text: inner, line: kw?.line };
    }

    function parseImageBlock() {
        const kw = expect('KW_IMAGE');
        expect('LPAREN');
        const t = peek();
        let inner = null;
        if (t.kind === 'LITERAL' || t.kind === 'MACRO_ID') {
            advance();
            inner = t.lexeme.trim();
        }
        expect('RPAREN');
        return { type: 'Image', path: inner, line: kw?.line };
    }

    function parseHeading() {
        let level = 0;
        let lineStart = peek().line;
        while (peek().kind === 'HASH') {
            if (level === 0) lineStart = peek().line;
            advance();
            level++;
        }
        const t = peek();
        let text = null;
        if (t.kind === 'LITERAL') {
            advance();
            text = t.lexeme.trim();
        }
        return { type: 'Heading', level, text, line: lineStart };
    }

    function parseListLine() {
        const t = advance();
        const bullet = t.kind;
        let text = null;
        const p = peek();
        if (p.kind === 'LITERAL') {
            advance();
            text = p.lexeme.trim();
        }
        return { type: 'ListItem', bullet, text, line: t.line };
    }

    function parseKeywordBlock() {
        const kwTok = advance();
        const kw = kwTok.lexeme;
        const next = peek();
        const lineKw = kwTok.line;
        if (next.kind === 'LBRACK') {
            const inner = parseBracketContent();
            return { type: 'KeywordBlock', keyword: kw, bracket: inner, line: lineKw };
        }
        if (next.kind === 'LPAREN') {
            advance();
            const t = peek();
            let inner = null;
            if (t.kind === 'LITERAL' || t.kind === 'MACRO_ID') {
                advance();
                inner = t.lexeme.trim();
            }
            expect('RPAREN');
            return { type: 'KeywordBlock', keyword: kw, paren: inner, line: lineKw };
        }
        if (next.kind === 'LITERAL') {
            advance();
            return { type: 'KeywordBlock', keyword: kw, text: next.lexeme.trim(), line: lineKw };
        }
        return { type: 'KeywordBlock', keyword: kw, line: lineKw };
    }

    function parseDeclaration() {
        const t = peek();
        if (t.kind === 'EOF') return null;

        if (t.kind === 'MACRO_ID' && tokens[i + 1]?.kind === 'COLON') return parseMacroDecl();
        if (t.kind === 'KW_APPLY') return parseApply();
        if (t.kind === 'KW_TITLE') return parseTitleBlock();
        if (t.kind === 'KW_IMAGE') return parseImageBlock();
        if (t.kind === 'KW_LINK') return parseLinkBlock();
        if (t.kind === 'KW_LIST' || t.kind === 'KW_TABLE' || t.kind === 'KW_BUTTON' || t.kind === 'KW_DEF' || t.kind === 'KW_MACRO' || t.kind === 'KW_IMPORT' || t.kind === 'KW_END') {
            return parseKeywordBlock();
        }
        if (t.kind === 'HASH') return parseHeading();
        if (t.kind === 'STAR' || t.kind === 'MINUS') return parseListLine();
        if (t.kind === 'LITERAL') {
            advance();
            return { type: 'Text', value: t.lexeme.trim(), line: t.line };
        }

        errs.push({ line: t.line, message: `Token inesperado: ${t.kind} ("${t.lexeme}")` });
        advance();
        return { type: 'ErrorNode', token: t };
    }

    function parseProgram() {
        const body = [];
        while (peek().kind !== 'EOF') {
            const node = parseDeclaration();
            if (node) body.push(node);
            if (errs.length > 30) break;
        }
        if (peek().kind !== 'EOF' && !errs.length) {
            const t = peek();
            if (t.kind !== 'EOF') errs.push({ line: t.line, message: `Entrada incompleta cerca de "${t.lexeme}"` });
        }
        return { type: 'Program', body };
    }

    const ast = parseProgram();
    return { ast, errors: errs, consumed: i };
}

/** Serializa el AST a texto indentado (para el panel de sintaxis). */
export function formatAst(node, indent = 0) {
    const pad = '  '.repeat(indent);
    if (!node || typeof node !== 'object') return `${pad}${node}\n`;
    if (Array.isArray(node)) {
        return node.map((n) => formatAst(n, indent)).join('');
    }
    const { type, ...rest } = node;
    let s = `${pad}${type}`;
    const keys = Object.keys(rest);
    if (keys.length === 0) return `${s}\n`;
    if (keys.length === 1 && keys[0] === 'body' && Array.isArray(rest.body)) {
        s += '\n';
        s += rest.body.map((c) => formatAst(c, indent + 1)).join('');
        return s;
    }
    const simple = keys
        .filter((k) => typeof rest[k] !== 'object')
        .map((k) => `${k}=${JSON.stringify(rest[k])}`)
        .join(', ');
    if (simple) s += ` (${simple})`;
    s += '\n';
    for (const k of keys) {
        if (typeof rest[k] === 'object' && rest[k] !== null) {
            s += `${pad}  ${k}:\n`;
            s += formatAst(rest[k], indent + 2);
        }
    }
    return s;
}
