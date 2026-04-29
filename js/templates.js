/* =============================================================================
   Ejemplos CustomWeb — sintaxis alineada al léxico y al parser
   Reglas clave: $macro : valor ; | apply $macro ; | * o - solo con espacio tras el simbolo al inicio de linea
   ============================================================================= */

export const TEMPLATES = {
    /** Intro mínima: macro literal + bloque Title + encabezado + apply */
    hola: `$titulo_app : CustomWeb ;

Title [¡Hola Mundo!]
# Tu primer programa en el lenguaje CustomWeb

apply $titulo_app ;
`,

    /** Macros con literales, aritmética, referencias $id y paréntesis */
    variables: `$base : 100 ;
$factor : 2 ;
$extra : 50 ;
$total : $base * $factor + $extra ;
$margen : ( 10 + 5 ) / 3 ;

$nombre_vista : panel principal ;
$color_texto : azul ;

Title [Variables y expresiones — ejemplo en español]
## Valores calculados y literales

apply $nombre_vista ;
`,

    /** Varias macros de estilo/contenido + bloques reservados + apply */
    macros: `$tema_visual : oscuro ;
$ancho_max : 960 ;

Title [Página con macros CustomWeb]
## Las macros guardan datos reutilizables en el documento

Image (banner.png)
Link [Sitio de ejemplo · documentación]

apply $tema_visual ;
`,
};
