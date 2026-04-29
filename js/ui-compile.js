/* =============================================================================
   Orquestación Run: léxico → sintaxis → semántica → pestañas y consola
   ============================================================================= */

import { tokenize } from './lexer.js';
import { fillSymbolTableFromMacros, applySemanticMark } from './symbol-table.js';
import { parseTokens, formatAst } from './parser.js';
import { analyzeSemantics } from './semantic.js';
import { renderTokenList, refreshSymbolTable } from './ui-lexer.js';
import { renderAstToPreview, showPreviewError } from './preview-renderer.js';

export function activateTab(tabId) {
    document.querySelectorAll('.tab-btn').forEach((btn) => {
        const on = btn.dataset.tab === tabId;
        btn.classList.toggle('tab-active', on);
        btn.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    document.querySelectorAll('.tab-panel').forEach((panel) => {
        panel.classList.toggle('panel-active', panel.dataset.panel === tabId);
    });
}

function setConsoleMessage(lines) {
    const el = document.getElementById('console-output');
    if (el) el.textContent = lines.join('\n');
}

/**
 * Run: léxico → sintaxis → semántica; actualiza paneles (y opcionalmente la pestaña activa).
 * @param {{ manageTabs?: boolean }} [opts] — si manageTabs es false (p. ej. al escribir en vivo), no se fuerza Errores/AST.
 */
export function runCompilation(opts = {}) {
    const { manageTabs = true } = opts;
    const input = document.getElementById('input')?.value ?? '';
    const tokens = tokenize(input);

    const tokenEl = document.getElementById('tokens-stream');
    renderTokenList(tokenEl, tokens);

    const symBody = document.getElementById('symbol-table-body');
    if (symBody) symBody.innerHTML = '';

    const lexErrors = tokens.filter((t) => t.kind === 'LEX_ERROR');
    if (!lexErrors.length) fillSymbolTableFromMacros(tokens);
    refreshSymbolTable();

    const errPanel = document.getElementById('panel-errors');
    const astPanel = document.getElementById('panel-ast');
    const semPanel = document.getElementById('panel-semantic');
    const previewRoot = document.getElementById('preview-capture-root');

    let syntaxErrors = [];
    let astFormatted = '';
    let astOk = false;
    let semantic = { errors: [], warnings: [], reportLines: [] };
    let semanticOk = false;

    function setSemanticPlaceholder(msg, stateClass = 'panel-state-muted') {
        if (!semPanel) return;
        semPanel.textContent = msg;
        semPanel.className = `panel-pre ${stateClass}`;
    }

    if (lexErrors.length) {
        if (errPanel) {
            errPanel.textContent = 'Errores léxicos:\n\n' + lexErrors.map((e) => `L${e.line}: ${e.message}`).join('\n');
            errPanel.className = 'panel-pre panel-state-error';
        }
        if (astPanel) {
            astPanel.textContent = 'No hay AST hasta corregir errores léxicos.';
            astPanel.className = 'panel-pre panel-state-muted';
        }
        setSemanticPlaceholder('No hay análisis semántico hasta corregir errores léxicos.');
        showPreviewError(previewRoot, 'Corrige los errores léxicos para generar la vista en imagen.');
    } else {
        const { ast, errors } = parseTokens(tokens);
        syntaxErrors = errors;
        if (errors.length) {
            if (errPanel) {
                errPanel.textContent = 'Errores sintácticos:\n\n' + errors.map((e) => `L${e.line}: ${e.message}`).join('\n');
                errPanel.className = 'panel-pre panel-state-error';
            }
            if (astPanel) {
                astPanel.textContent = 'No se obtuvo un árbol válido por errores de sintaxis.';
                astPanel.className = 'panel-pre panel-state-muted';
            }
            setSemanticPlaceholder('No hay análisis semántico hasta corregir errores sintácticos.');
            showPreviewError(previewRoot, 'Corrige los errores sintácticos para generar la vista en imagen.');
        } else {
            astFormatted = formatAst(ast).trimEnd();
            astOk = true;
            semantic = analyzeSemantics(ast);
            semanticOk = semantic.errors.length === 0;
            applySemanticMark(semantic.errors.length);
            refreshSymbolTable();

            const errLines = [];
            if (semantic.errors.length) {
                errLines.push(
                    'Errores semánticos:\n\n' + semantic.errors.map((e) => `L${e.line}: ${e.message}`).join('\n')
                );
            }
            if (semantic.warnings.length) {
                errLines.push(
                    'Advertencias semánticas:\n\n' + semantic.warnings.map((w) => `L${w.line}: ${w.message}`).join('\n')
                );
            }
            if (errPanel) {
                if (semantic.errors.length === 0 && semantic.warnings.length === 0) {
                    errPanel.textContent =
                        'Sin errores ni advertencias. El análisis léxico, sintáctico y semántico finalizó correctamente.';
                    errPanel.className = 'panel-pre panel-state-ok';
                } else {
                    errPanel.textContent = errLines.join('\n\n— — —\n\n');
                    errPanel.className =
                        'panel-pre ' +
                        (semantic.errors.length ? 'panel-state-error' : 'panel-state-warn');
                }
            }

            if (astPanel) {
                astPanel.textContent = astFormatted;
                astPanel.className = 'panel-pre panel-state-ok';
            }

            if (semPanel) {
                semPanel.textContent = semantic.reportLines.join('\n');
                semPanel.className =
                    'panel-pre ' +
                    (semantic.errors.length ? 'panel-state-error' : semantic.warnings.length ? 'panel-state-warn' : 'panel-state-ok');
            }

            if (semanticOk) {
                renderAstToPreview(ast, previewRoot);
            } else {
                showPreviewError(previewRoot, 'Corrige los errores semánticos para generar la vista en imagen.');
            }
        }
    }

    const nTok = tokens.filter((t) => t.kind !== 'EOF').length;
    const time = new Date().toLocaleTimeString();
    let estadoLine = '// Estado: revisa la pestaña Errores';
    if (!lexErrors.length && !syntaxErrors.length && astOk) {
        if (!semanticOk) estadoLine = '// Estado: error semántico — revisa Errores';
        else if (semantic.warnings.length) estadoLine = '// Estado: OK con advertencias semánticas — vista Imagen disponible';
        else estadoLine = '// Estado: OK — AST, Semántico e Imagen listos';
    }
    setConsoleMessage([
        `// [${time}] Análisis completado`,
        `// Tokens (sin EOF): ${nTok}`,
        `// Errores léxicos: ${lexErrors.length}`,
        `// Errores sintácticos: ${syntaxErrors.length}`,
        `// Errores semánticos: ${semantic.errors.length}`,
        `// Advertencias semánticas: ${semantic.warnings.length}`,
        estadoLine,
    ]);

    if (manageTabs) {
        if (
            lexErrors.length ||
            syntaxErrors.length ||
            semantic.errors.length ||
            semantic.warnings.length
        ) {
            activateTab('errors');
        } else {
            activateTab('ast');
        }
    }

    return {
        lexErrors,
        syntaxErrors,
        semantic,
        astOk,
        semanticOk,
    };
}

const LIVE_DEBOUNCE_MS = 320;
let liveCompileTimer = 0;

/** Al escribir en el editor: misma canalización que Run; si el programa es válido, muestra la pestaña Imagen. */
export function scheduleLiveCompilation() {
    if (liveCompileTimer) window.clearTimeout(liveCompileTimer);
    liveCompileTimer = window.setTimeout(() => {
        liveCompileTimer = 0;
        const r = runCompilation({ manageTabs: false });
        if (r.astOk && r.semanticOk) activateTab('preview');
    }, LIVE_DEBOUNCE_MS);
}

export function loadTemplate(key, templates) {
    const ta = document.getElementById('input');
    const code = templates[key];
    if (ta && code != null) {
        ta.value = code;
        ta.dispatchEvent(new Event('input', { bubbles: true }));
    }
}
