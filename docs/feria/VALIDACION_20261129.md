# Ensayo integrado — 29 de noviembre de 2026

**Cierre del 30 de noviembre:** se completaron la revisión visual de severidades, las descargas reales, las capturas y el video de respaldo. Ver [entrega final](evidencias/ensayo-final-20261130/LEEME.md). Los pendientes descritos más abajo conservan el estado histórico de cada revisión.

Se ejecutaron las cinco acciones desde la web autenticada de NEXUS en `/function/traffic`, pestaña **Ofensiva y defensiva**, usando el backend real. La ruta `/function/demonstration` mostró el mismo historial al navegar y permitió abrir el informe en pantalla.

| Comprobación | Resultado observado |
|---|---|
| Evaluación ofensiva local | 2 accesos indebidos confirmados en 4 GET |
| Repetición con controles habilitados | 0 accesos indebidos; respuestas 404 y 403 |
| Detección Sigma de esos intentos | 2 alertas antes y después |
| Auditoría SENTINEL | 4 hallazgos antes, 0 después |
| Transporte del portal corregido | HTTPS, certificado de prueba verificado por el cliente local |
| Comparación de estrategias predefinidas | 4 → 10 aciertos en 10 casos reservados; alternativa ruidosa rechazada |
| Integridad de evidencia | Verificadas las 10 huellas SHA-256 de cuerpos/capturas |
| Informe en pantalla | Contenido real visible y revisado |

El ensayo está en [evidencias/20261129/evidence.json](evidencias/20261129/evidence.json) y [report.md](evidencias/20261129/report.md). Contiene solo datos ficticios de objetivos locales. Las fechas de los archivos están en UTC; la interfaz muestra America/Lima.

Validación de código: TypeScript `tsc --noEmit`, Biome sobre el componente y la página nuevos, pruebas Go con detector de carreras para el laboratorio y el ciclo autenticado del adaptador. El adaptador comprueba rechazo de acceso sin JWT, JWT inválido, objetivo externo, JSON adicional y modo desconocido. Se verificó la exportación del informe en las pruebas del servidor. El laboratorio también pasó su autocomprobación en Linux y Windows durante la preparación del 28 de noviembre.

Se pulsaron ambos botones de descarga en la interfaz y se solicitó la exportación sin error visible. No se confirmó el archivo final en el administrador de descargas del navegador integrado; el mecanismo de espera del navegador falló. Por ello se añadió y comprobó **Ver informe aquí**. Los archivos del ensayo están además guardados en el servidor y publicados en esta carpeta. Antes de exponer, comprobar la descarga en el navegador que se usará en el stand.

Límites: estas cifras corresponden a casos deliberados de laboratorio. No constituyen métricas de producción, auditoría de un dominio arbitrario ni entrenamiento autónomo de una IA. La corrección habilita controles ya implementados. La memoria de la interfaz dura la sesión del servidor; los archivos archivados sobreviven al reinicio, pero no se recargan automáticamente en esa vista.

Pendientes fuera del ensayo de software: grabar el video de respaldo y ensayar con el proyector, cargador y navegador de la presentación. El lanzador principal está preparado para este equipo WSL, no es un instalador universal. Ver [GUION_MARTES.md](GUION_MARTES.md).


## Revisión adicional de severidades y experiencia de uso

Después del ensayo inicial se revisó el componente y se corrigió una comparación engañosa: al iniciar otra evaluación inicial, ya no se muestra como su resultado la corrección de un ensayo anterior. Una comparación antes/después requiere que la última ejecución sea una corrección. Esto se aplica tanto a la prueba activa como a la auditoría de configuración.

La consola ahora muestra severidades en español, con texto y color, y un resumen por nivel. Las alertas indican que su prioridad no confirma por sí sola una vulnerabilidad. Los hallazgos permiten desplegar su respuesta o captura HTTP directamente. El historial conserva los nombres, severidades y referencias de los hallazgos iniciales después de corregir.

Resultados de las pruebas adicionales:

- Tres pruebas de regresión de presentación: nueva evaluación después de una corrección, ausencia de línea base y normalización/recuento de severidades. Valores desconocidos quedan como «Sin clasificar».
- TypeScript y Biome sin errores en los archivos revisados.
- Pruebas Go con detector de carreras del laboratorio y del ciclo autenticado: pasan. Se añadieron aserciones de dos hallazgos activos altos, dos hallazgos de configuración medios y dos bajos, y relación de cada hallazgo activo con una respuesta exitosa capturada y exportada.
- Las severidades proceden de las reglas del escenario. No son puntuaciones CVSS ni métricas de riesgo de yapez.net.

Para repetir las pruebas de presentación: desde `web`, ejecutar `node --test scripts/test-fair-results.cjs`.

**Verificación visual pendiente de esta revisión:** el navegador permitió abrir la consola y consultar el historial existente, pero la revisión automática de aprobación falló por límite de uso antes de ejecutar la nueva evaluación. No se completó un segundo ensayo visual, no se tomaron capturas nuevas y no se confirmó la descarga final. Las pruebas de código y HTTP anteriores no se presentan como sustituto de esa comprobación del navegador. El resultado de la primera revisión visual sigue documentado arriba.
