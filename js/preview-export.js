/* =============================================================================
   Exportar la vista previa a PNG (html2canvas vía CDN)
   ============================================================================= */

/** CDN compatible con import() en navegador (usar con Live Server / http). */
const HTML2CANVAS_URL = 'https://esm.sh/html2canvas@1.4.1';

/**
 * @param {HTMLElement} element — nodo a capturar (contenedor de .cw-preview-card)
 * @param {string} filename — nombre del archivo descargado
 */
export async function downloadPreviewAsPng(element, filename = 'customweb-vista.png') {
    if (!element || !element.querySelector('.cw-preview-card')) {
        throw new Error('No hay vista previa: ejecuta Run con código válido primero.');
    }

    let html2canvas;
    try {
        const mod = await import(/* webpackIgnore: true */ HTML2CANVAS_URL);
        html2canvas = mod.default || mod;
    } catch {
        throw new Error(
            'No se pudo cargar html2canvas (revisa conexión a Internet o prueba con Live Server sobre http/https).'
        );
    }

    const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        allowTaint: false,
        backgroundColor: null,
        logging: false,
    });

    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
}
