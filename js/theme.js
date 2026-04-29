/* =============================================================================
   Rama 6 — Tema claro / oscuro 
   ============================================================================= */

const THEME_STORAGE_KEY = 'cw-theme';

export function applyTheme(mode) {
    const root = document.documentElement;
    const darkBtn = document.getElementById('theme-dark');
    const lightBtn = document.getElementById('theme-light');
    root.dataset.theme = mode;
    try {
        localStorage.setItem(THEME_STORAGE_KEY, mode);
    } catch (e) {
        /* localStorage no disponible */
    }
    if (darkBtn) darkBtn.setAttribute('aria-pressed', mode === 'dark' ? 'true' : 'false');
    if (lightBtn) lightBtn.setAttribute('aria-pressed', mode === 'light' ? 'true' : 'false');
}

export function initThemeControls() {
    const darkBtn = document.getElementById('theme-dark');
    const lightBtn = document.getElementById('theme-light');
    const current = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
    applyTheme(current);
    darkBtn?.addEventListener('click', () => applyTheme('dark'));
    lightBtn?.addEventListener('click', () => applyTheme('light'));
}
