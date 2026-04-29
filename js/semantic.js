/* =============================================================================
   Rama — Analizador semántico (Fase 3)
   Trabaja sobre el AST ya parseado: coherencia de macros, apply y contenido.
   ============================================================================= */

/**
 * @param {object} ast — nodo Program
 * @returns {{ errors: { line: number, message: string }[], warnings: { line: number, message: string }[], reportLines: string[] }}
 */
export function analyzeSemantics(ast) {
    const errors = [];
    const warnings = [];
    const reportLines = [];

    if (!ast || ast.type !== 'Program' || !Array.isArray(ast.body)) {
        return {
            errors: [{ line: 0, message: 'No hay programa válido para analizar semánticamente.' }],
            warnings: [],
            reportLines: ['El AST no es un Programa válido.'],
        };
    }

    /** @type {Map<string, number>} nombre macro → línea de declaración */
    const declared = new Map();

    for (const node of ast.body) {
        if (node?.type === 'MacroDecl' && node.name) {
            const ln = node.line ?? 0;
            if (declared.has(node.name)) {
                warnings.push({
                    line: ln,
                    message: `La macro ${node.name} se vuelve a declarar (ya existía en L${declared.get(node.name)}).`,
                });
            }
            declared.set(node.name, ln);
        }
    }

    function visitExpr(expr, lineCtx) {
        if (!expr) return;
        if (expr.type === 'MacroRef') {
            if (!declared.has(expr.name)) {
                errors.push({
                    line: lineCtx,
                    message: `Macro no declarada en expresión: ${expr.name}.`,
                });
            }
        } else if (expr.type === 'BinaryExpr') {
            visitExpr(expr.left, lineCtx);
            visitExpr(expr.right, lineCtx);
        }
    }

    let applyCount = 0;
    for (const node of ast.body) {
        if (!node?.type) continue;
        const ln = node.line ?? 0;

        switch (node.type) {
            case 'MacroDecl':
                visitExpr(node.value, ln);
                break;
            case 'Apply': {
                applyCount += 1;
                if (node.name && !declared.has(node.name)) {
                    errors.push({
                        line: ln,
                        message: `apply sobre macro no declarada: ${node.name}.`,
                    });
                }
                break;
            }
            case 'Title':
                if (node.text == null || String(node.text).trim() === '') {
                    warnings.push({ line: ln, message: 'Title sin texto entre corchetes.' });
                }
                break;
            case 'Link':
                if (node.text == null || String(node.text).trim() === '') {
                    warnings.push({ line: ln, message: 'Link sin texto descriptivo.' });
                }
                break;
            case 'Image':
                if (node.path == null || String(node.path).trim() === '') {
                    warnings.push({ line: ln, message: 'Image sin ruta entre paréntesis.' });
                }
                break;
            case 'Heading':
                if (node.text == null || String(node.text).trim() === '') {
                    warnings.push({ line: ln, message: `Encabezado (#…) nivel ${node.level ?? 0} sin texto.` });
                }
                break;
            case 'ListItem':
                if (node.text == null || String(node.text).trim() === '') {
                    warnings.push({ line: ln, message: 'Ítem de lista sin texto.' });
                }
                break;
            default:
                break;
        }
    }

    /* Informe legible para la pestaña Semántico */
    reportLines.push('— Resumen semántico —');
    reportLines.push(`Macros declaradas: ${declared.size}${declared.size ? ` → ${[...declared.keys()].join(', ')}` : ''}.`);
    reportLines.push(`Instrucciones apply analizadas: ${applyCount}.`);
    if (!errors.length) {
        reportLines.push('✓ Todas las referencias $macro en expresiones apuntan a macros declaradas.');
        reportLines.push('✓ Cada apply referencia una macro declarada en el programa.');
    }
    if (warnings.length) {
        reportLines.push(`Advertencias: ${warnings.length} (revisa la pestaña Errores).`);
    }
    if (errors.length) {
        reportLines.push(`Errores semánticos: ${errors.length} — el programa no se considera válido a nivel semántico.`);
    } else if (!warnings.length) {
        reportLines.push('Sin errores ni advertencias semánticas.');
    }

    return { errors, warnings, reportLines };
}
