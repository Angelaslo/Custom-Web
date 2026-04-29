/* =============================================================================
   Vista previa visual desde el AST CustomWeb (para exportar a imagen)
   ============================================================================= */

const THEME_KEYWORDS = {
    oscuro: '#0f172a',
    midnight: '#111827',
    claro: '#f8fafc',
    negro: '#0a0a0a',
    blanco: '#ffffff',
    azul: '#1e40af',
    verde: '#065f46',
    rojo: '#7f1d1d',
    gris: '#334155',
};

function escapeHtml(s) {
    return String(s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

/** Evalúa el valor de una macro (literales, refs, aritmética). */
export function evalExpr(node, macros) {
    if (!node) return '';
    switch (node.type) {
        case 'Literal':
            return node.value != null ? String(node.value) : '';
        case 'MacroRef': {
            const v = macros[node.name];
            return v != null ? String(v) : '';
        }
        case 'BinaryExpr': {
            const L = evalExpr(node.left, macros);
            const R = evalExpr(node.right, macros);
            const ln = parseFloat(L);
            const rn = parseFloat(R);
            if (!Number.isNaN(ln) && !Number.isNaN(rn)) {
                switch (node.op) {
                    case '+':
                        return String(ln + rn);
                    case '-':
                        return String(ln - rn);
                    case '*':
                        return String(ln * rn);
                    case '/':
                        return rn === 0 ? L : String(ln / rn);
                    default:
                        break;
                }
            }
            return `${L} ${node.op} ${R}`.trim();
        }
        default:
            return '';
    }
}

function resolveBackgroundColor(valueStr) {
    if (!valueStr || !String(valueStr).trim()) return null;
    const t = String(valueStr).trim();
    const low = t.toLowerCase();
    if (THEME_KEYWORDS[low]) return THEME_KEYWORDS[low];
    if (/^#[0-9a-f]{3,8}$/i.test(t)) return t;
    if (/^rgb\s*\(/i.test(t)) return t;
    return null;
}

function luminance(hex) {
    if (!hex || hex[0] !== '#') return 0.2;
    let r;
    let g;
    let b;
    const h = hex.replace('#', '');
    if (h.length === 3) {
        r = parseInt(h[0] + h[0], 16);
        g = parseInt(h[1] + h[1], 16);
        b = parseInt(h[2] + h[2], 16);
    } else if (h.length >= 6) {
        r = parseInt(h.slice(0, 2), 16);
        g = parseInt(h.slice(2, 4), 16);
        b = parseInt(h.slice(4, 6), 16);
    } else return 0.2;
    const [R, G, B] = [r, g, b].map((c) => {
        const x = c / 255;
        return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * R + 0.7152 * G + 0.0722 * B;
}

function textColorForBg(bg) {
    if (!bg) return '#f1f5f9';
    if (bg[0] === '#') {
        const lum = luminance(bg);
        return lum > 0.45 ? '#0f172a' : '#f1f5f9';
    }
    return '#f1f5f9';
}

/**
 * Construye DOM de vista previa dentro de target (se vacía antes).
 * @param {object} ast — nodo Program
 * @param {HTMLElement} target — contenedor (ej. #preview-capture-root)
 */
export function renderAstToPreview(ast, target) {
    if (!target) return;

    if (!ast || ast.type !== 'Program' || !Array.isArray(ast.body)) {
        target.innerHTML = '<p class="cw-preview-empty">AST no válido.</p>';
        return;
    }

    const macros = {};
    let cardBg = '#1e293b';
    let appliedFromApply = false;

    target.innerHTML = '';
    const card = document.createElement('div');
    card.className = 'cw-preview-card';

    let activeUl = null;

    const closeList = () => {
        activeUl = null;
    };

    const ensureList = () => {
        if (!activeUl) {
            activeUl = document.createElement('ul');
            activeUl.className = 'cw-preview-list';
            card.appendChild(activeUl);
        }
    };

    const applyThemeFromMacroName = (macroName) => {
        const raw = macros[macroName];
        if (raw == null) return;
        const col = resolveBackgroundColor(String(raw));
        if (col) {
            cardBg = col;
            appliedFromApply = true;
        }
    };

    for (const node of ast.body) {
        if (!node || !node.type) continue;

        switch (node.type) {
            case 'MacroDecl': {
                const val = evalExpr(node.value, macros);
                if (node.name) macros[node.name] = val;
                break;
            }
            case 'Apply': {
                closeList();
                if (node.name) applyThemeFromMacroName(node.name);
                break;
            }
            case 'Title': {
                closeList();
                const h = document.createElement('h1');
                h.className = 'cw-preview-title';
                h.textContent = node.text ?? '';
                card.appendChild(h);
                break;
            }
            case 'Heading': {
                closeList();
                const level = Math.min(Math.max(node.level || 1, 1), 6);
                const h = document.createElement(`h${level}`);
                h.className = 'cw-preview-heading';
                h.textContent = node.text ?? '';
                card.appendChild(h);
                break;
            }
            case 'Image': {
                closeList();
                const path = (node.path ?? '').trim();
                const box = document.createElement('div');
                box.className = 'cw-preview-figure';
                const img = document.createElement('img');
                img.className = 'cw-preview-img';
                img.alt = path || 'imagen';
                if (path) img.src = path;
                img.onerror = () => {
                    img.style.display = 'none';
                    const ph = document.createElement('div');
                    ph.className = 'cw-preview-img-fallback';
                    ph.innerHTML = `<span class="cw-preview-img-icon">🖼</span><span>${escapeHtml(path || 'sin ruta')}</span>`;
                    if (!box.querySelector('.cw-preview-img-fallback')) box.appendChild(ph);
                };
                box.appendChild(img);
                card.appendChild(box);
                break;
            }
            case 'Link': {
                closeList();
                const a = document.createElement('a');
                a.className = 'cw-preview-link';
                a.href = '#';
                a.textContent = node.text ?? 'enlace';
                card.appendChild(a);
                break;
            }
            case 'ListItem': {
                ensureList();
                const li = document.createElement('li');
                li.className = 'cw-preview-li';
                li.textContent = node.text ?? '';
                activeUl.appendChild(li);
                break;
            }
            case 'KeywordBlock': {
                closeList();
                const div = document.createElement('div');
                div.className = 'cw-preview-kwblock';
                const k = node.keyword ?? '';
                let body = '';
                if (node.bracket != null) body = node.bracket;
                else if (node.paren != null) body = node.paren;
                else if (node.text != null) body = node.text;
                div.innerHTML = `<span class="cw-preview-kw">${escapeHtml(k)}</span> ${escapeHtml(body)}`;
                card.appendChild(div);
                break;
            }
            case 'Text': {
                closeList();
                const p = document.createElement('p');
                p.className = 'cw-preview-text';
                p.textContent = node.value ?? '';
                card.appendChild(p);
                break;
            }
            default:
                closeList();
                break;
        }
    }

    closeList();

    card.style.backgroundColor = cardBg;
    card.style.color = textColorForBg(cardBg);

    const badge = document.createElement('div');
    badge.className = 'cw-preview-watermark';
    badge.textContent = appliedFromApply ? 'CustomWeb · tema apply' : 'CustomWeb';

    card.appendChild(badge);
    target.appendChild(card);
}

export function showPreviewError(target, message) {
    if (!target) return;
    target.innerHTML = `<p class="cw-preview-empty">${escapeHtml(message)}</p>`;
}

