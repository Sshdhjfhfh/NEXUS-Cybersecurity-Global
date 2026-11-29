# Ensayo integrado — 29 de noviembre de 2026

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
