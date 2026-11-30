# Entrega del ensayo de NEXUS_REAL

Abrir `ABRIR_EVIDENCIAS.html` para revisar sin Internet el video, las capturas y los informes.

Se completó el recorrido de navegador los días 29 y 30 de noviembre de 2026: arranque, sesión, evaluación ofensiva, alertas Sigma, auditoría SENTINEL, corrección, repetición, evidencias e informe. Las dos descargas se verificaron como archivos reales en disco; veinte huellas de respuestas/capturas coinciden entre los dos ensayos. El video corresponde al 30 de noviembre y tiene su informe y JSON con el mismo sufijo de fecha.

Resultados por ciclo: dos hallazgos activos altos pasan a cero; dos alertas de intentos permanecen; dos hallazgos medios y dos bajos de configuración pasan a cero, con TLS local verificado. La comparación separada de estrategias predefinidas pasa de cuatro a diez aciertos en diez casos sintéticos reservados.

También se comprobó la regresión al iniciar otra evaluación después de corregir, la navegación por Tráfico, el historial y la vista móvil de 390 píxeles sin desbordamiento horizontal. El chat recibió una consulta nueva y mostró una explicación mediante el puente supervisado; no ejecutó herramientas ni auditó un dominio para esa respuesta.

El video MP4 original (aproximadamente 82 segundos, sin audio) se decodificó completo sin errores y se inspeccionó un fotograma para verificar legibilidad y proporciones. Se excluyen de esta entrega las grabaciones fallidas. Las capturas muestran respuestas y datos ficticios, no datos de clientes. Las huellas comprueban consistencia de los archivos; no son una firma de un tercero.

## Alcance y preparación física

Esto acredita el recorrido de demostración del laboratorio. No acredita una auditoría integrada de yapez.net, vigilancia empresarial continua, corrección autónoma ni ausencia de fallos en todo NEXUS. Para yapez.net siguen pendientes el acceso al proyecto y los registros del alojamiento. El proyector, el cargador y el montaje físico deben probarse en el stand.

La web de este equipo se inicia desde WSL con `cd ~/nexus-real && python3 scripts/start-review.py`; después abrir `http://127.0.0.1:3000/function/traffic` y seleccionar Ofensiva y defensiva. El lanzador depende de las herramientas ya preparadas en el equipo. El chat necesita atención activa del puente; el recorrido determinista funciona sin IA.

## Versión narrada

Abrir `nexus-demostracion-narrada-es.mp4`: voz sintética en español de Perú, sincronizada con siete etapas del ensayo. Incluye subtítulos opcionales. La pista visual es idéntica a la grabación original, comprobada por SHA-256; el MP4 completo se decodificó sin errores. El guion está en `GUION_NARRACION.txt` y la validación en `validacion-narracion.json`. La versión original sin audio se conserva.
