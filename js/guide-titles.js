/* =============================================================================
   Animación letra a letra en títulos de la guía (parpadeo suave en cascada)
   ============================================================================= */

const SELECTORS = [
    '.guide-article-title',
    '.guide-section h2',
    '.guide-content .guide-heading',
    '.guide-content .guide-sub',
];

function wrapChars(el) {
    if (!el || el.dataset.charsWrapped === '1') return;
    const text = el.textContent;
    if (!text.trim()) return;

    el.dataset.charsWrapped = '1';
    el.textContent = '';

    let i = 0;
    for (const ch of text) {
        const span = document.createElement('span');
        span.className = 'guide-title-char';
        span.style.animationDelay = `${i * 0.06}s`;
        span.textContent = ch === ' ' ? '\u00A0' : ch;
        el.appendChild(span);
        i += 1;
    }
}

export function initGuideTitleAnimations() {
    SELECTORS.forEach((sel) => {
        document.querySelectorAll(sel).forEach(wrapChars);
    });
}
