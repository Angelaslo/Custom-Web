/* =============================================================================
   Punto de entrada — layout tipo IDE (Run, plantillas, pestañas, tema)
   ============================================================================= */

import { runCompilation, activateTab, loadTemplate, scheduleLiveCompilation } from './ui-compile.js';
import { TEMPLATES } from './templates.js';
import { initThemeControls } from './theme.js';
import { initGuideTitleAnimations } from './guide-titles.js';
import { downloadPreviewAsPng } from './preview-export.js';

document.getElementById('btn-run')?.addEventListener('click', runCompilation);

document.querySelectorAll('[data-template]').forEach((btn) => {
    btn.addEventListener('click', () => loadTemplate(btn.dataset.template, TEMPLATES));
});

document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => activateTab(btn.dataset.tab));
});

function initLineGutter() {
    const ta = document.getElementById('input');
    const gutter = document.getElementById('line-gutter');
    if (!ta || !gutter) return;

    const sync = () => {
        const lines = ta.value.split('\n').length;
        const nums = Array.from({ length: lines }, (_, i) => `<span>${i + 1}</span>`).join('');
        gutter.innerHTML = nums || '<span>1</span>';
    };

    const onInput = () => {
        sync();
        scheduleLiveCompilation();
    };
    ta.addEventListener('input', onInput);
    ta.addEventListener('scroll', () => {
        gutter.scrollTop = ta.scrollTop;
    });
    sync();
}

initLineGutter();
activateTab('guia');
initThemeControls();
initGuideTitleAnimations();

document.getElementById('btn-export-png')?.addEventListener('click', async () => {
    const wrap = document.getElementById('preview-export-wrap');
    try {
        await downloadPreviewAsPng(wrap, `customweb-${Date.now()}.png`);
    } catch (e) {
        alert(e?.message || String(e));
    }
});
