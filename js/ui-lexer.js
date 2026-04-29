/* =============================================================================
   Rama 4 — Visualización léxica (tokens + tabla de símbolos)
   ============================================================================= */

import { tokenize } from './lexer.js';
import { fillSymbolTableFromMacros, symbolTable } from './symbol-table.js';

function escapeHtml(s) {
    return String(s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function appendTokenSpan(container, category, value, line) {
    const span = document.createElement('span');
    span.className = `token ${category}`;
    span.title = `Línea ${line}`;
    span.textContent = category === 'T_ERROR' ? value : `<${category}, "${value}", L:${line}> `;
    container.appendChild(span);
}

/** Actualiza resumen numérico y tabla # / línea / categoría / lexema / kind. */
function renderTokenMeta(list) {
    const summaryEl = document.getElementById('tokens-summary');
    const tbody = document.getElementById('tokens-table-body');

    const n = list.length;
    if (summaryEl) {
        if (n === 0) {
            summaryEl.innerHTML = 'No se generaron tokens (editor vacío o solo espacios).';
        } else {
            const lines = list.map((t) => t.line);
            const minL = Math.min(...lines);
            const maxL = Math.max(...lines);
            const uniqueLines = new Set(lines).size;
            summaryEl.innerHTML = [
                `<strong>${n}</strong> token${n === 1 ? '' : 's'} generado${n === 1 ? '' : 's'}`,
                `(sin contar <code>EOF</code>).`,
                `Aparecen en <strong>${uniqueLines}</strong> línea${uniqueLines === 1 ? '' : 's'} distinta${uniqueLines === 1 ? '' : 's'}`,
                `(rango de líneas en el código: <strong>${minL}</strong> – <strong>${maxL}</strong>).`,
            ].join(' ');
        }
    }

    if (tbody) {
        tbody.innerHTML = '';
        list.forEach((t, i) => {
            const tr = document.createElement('tr');
            const isErr = t.kind === 'LEX_ERROR';
            const category = isErr ? 'T_ERROR' : t.category;
            const lexeme = isErr ? t.message || t.lexeme : t.lexeme;
            const kind = isErr ? 'LEX_ERROR' : t.kind;
            tr.innerHTML = [
                `<td class="tokens-meta-idx">${i + 1}</td>`,
                `<td class="tokens-meta-line"><span class="line-badge">Línea ${t.line}</span></td>`,
                `<td class="tokens-meta-cat"><span class="token ${category} token-inline-badge">${escapeHtml(category)}</span></td>`,
                `<td class="tokens-meta-lex"><code>${escapeHtml(lexeme)}</code></td>`,
                `<td class="tokens-meta-kind"><code>${escapeHtml(kind)}</code></td>`,
            ].join('');
            tbody.appendChild(tr);
        });
    }
}

/** Pinta metadatos + lista de tokens en el contenedor indicado (pestaña Tokens). */
export function renderTokenList(container, tokens) {
    const list = tokens.filter((t) => t.kind !== 'EOF');
    renderTokenMeta(list);

    if (!container) return;
    container.innerHTML = '';
    for (const t of list) {
        if (t.kind === 'LEX_ERROR') {
            appendTokenSpan(container, 'T_ERROR', `ERROR: ${t.message}`, t.line);
            console.error(`Error léxico L${t.line}: ${t.message}`);
        } else {
            appendTokenSpan(container, t.category, t.lexeme, t.line);
        }
    }
}

export function refreshSymbolTable() {
    const body = document.getElementById('symbol-table-body');
    if (!body) return;
    body.innerHTML = '';
    symbolTable.forEach((s) => {
        const row = document.createElement('tr');
        row.innerHTML = `<td>${escapeHtml(s.identificador)}</td><td>${escapeHtml(s.tipo)}</td><td>${escapeHtml(s.ambito)}</td><td>${s.linea}</td><td>${escapeHtml(s.estado)}</td>`;
        body.appendChild(row);
    });
}

/**
 * Análisis solo léxico (si se enlaza un botón aparte).
 * @param {HTMLElement | null} tokenContainer — si null, usa #tokens-stream
 */
export function analyzeLexemes(tokenContainer = null) {
    const input = document.getElementById('input').value;
    const output = tokenContainer || document.getElementById('tokens-stream');
    const symbolBody = document.getElementById('symbol-table-body');
    if (!output) return;

    output.innerHTML = '';
    if (symbolBody) symbolBody.innerHTML = '';

    const tokens = tokenize(input);
    renderTokenList(output, tokens);

    const hasLexErrors = tokens.some((t) => t.kind === 'LEX_ERROR');
    if (!hasLexErrors) fillSymbolTableFromMacros(tokens);
    refreshSymbolTable();
}
