/* =============================================================================
   Rama 2 — Tabla de símbolos (macros $identificador)
   Se alimenta escaneando tokens con el patrón MACRO_ID : … ;
   ============================================================================= */

export let symbolTable = [];

export function addToSymbolTable(identifier, line, valor) {
    const exists = symbolTable.find((s) => s.identificador === identifier);
    const v = valor != null ? valor : 'Pendiente (Asignación)';
    if (!exists) {
        symbolTable.push({
            identificador: identifier,
            tipo: 'Macro de estilo/contenido',
            valor: v,
            ambito: 'Global',
            linea: line,
            estado: 'Detectado',
        });
    } else if (valor != null && valor !== 'Pendiente (Asignación)') {
        exists.valor = valor;
    }
}

/** Recorre tokens y detecta declaraciones $nombre : valor ; */
export function fillSymbolTableFromMacros(tokens) {
    symbolTable = [];
    const list = tokens.filter((t) => t.kind !== 'EOF');
    for (let i = 0; i < list.length; i++) {
        if (list[i].kind !== 'MACRO_ID') continue;
        if (list[i + 1]?.kind !== 'COLON') continue;
        const name = list[i].lexeme;
        const line = list[i].line;
        let j = i + 2;
        const parts = [];
        while (j < list.length && list[j].kind !== 'SEMICOLON') {
            parts.push(list[j].lexeme);
            j++;
        }
        if (list[j]?.kind === 'SEMICOLON') {
            const valor = parts.join(' ').trim() || 'Pendiente (Asignación)';
            addToSymbolTable(name, line, valor);
            i = j;
        }
    }
}

/** Tras el análisis semántico: marca filas según si hubo errores semánticos. */
export function applySemanticMark(semanticErrorCount) {
    symbolTable.forEach((row) => {
        row.estado = semanticErrorCount > 0 ? 'Error semántico' : 'Validado';
    });
}
