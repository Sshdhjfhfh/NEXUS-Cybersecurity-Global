# NEXUS_REAL: demostración del martes 1 de diciembre de 2026

## Preparación

La demostración principal está integrada en la web existente: `http://127.0.0.1:3000/function/traffic`, pestaña **Ofensiva y defensiva**. También se accede por el menú con ese nombre, en `/function/demonstration`. Reutiliza SENTINEL, Sigma/telemetría, detectbench y evolve; realiza peticiones y análisis reales sobre objetivos propios y datos ficticios. Estos cinco recorridos no requieren IA ni Internet.

En este equipo, arrancar desde WSL Ubuntu-22.04 con `cd ~/nexus-real && python3 scripts/start-review.py`. El lanzador usa las dependencias ya preparadas en `~/.nexus-dev` y `web/node_modules`: no es un instalador portable para otro equipo. Mantiene los servicios en segundo plano. Abrir la web e iniciar sesión con la contraseña ya configurada. No ejecutar lanzadores antiguos que reactiven tareas pendientes.

La API requiere la autenticación del panel. El lanzador habilita `NEXUS_FAIR_DEMO=1` y configura `NEXUS_FAIR_ARCHIVE_DIR=build/review/fair-evidence` mediante una ruta absoluta. La API de demostración no acepta dominios, comandos ni plantillas del cliente. Los controles del laboratorio de producción siguen vigentes.

Como respaldo separado, Windows puede ejecutar `INICIAR-NEXUS.cmd` del paquete y `COMPROBAR-NEXUS.cmd`; en WSL, `bash scripts/start-fair.sh`. Ese respaldo usa `http://127.0.0.1:8795`, no sustituye la web principal. No cerrar procesos desconocidos si un puerto está ocupado.

El chat del panel tiene un puente supervisado con una consulta real verificada. La demostración principal puede continuar aunque ese chat no responda. El puente requiere que el asistente atienda la sesión; no es una IA autónoma permanente.

## Guion de 10 minutos

1. **0:00-1:00 - Problema y alcance.** Una organización necesita convertir señales de seguridad en hallazgos revisables. Mostrar que el entorno es propio, con datos ficticios y sin objetivos externos.
2. **1:00-3:00 - Parte ofensiva.** Pulsar «Evaluar exposición». Mostrar dos fallos: configuración expuesta y acceso a un registro ajeno. Abrir la evidencia: ruta, HTTP 200 y contenido ficticio. Los resultados se obtienen de respuestas reales, no de un contador animado.
3. **3:00-4:30 - Parte defensiva.** Mostrar las dos alertas y sus identificadores de evidencia. Explicar qué regla reconoció cada intento.
4. **4:30-6:00 - Corrección y repetición.** Pulsar «Aplicar correcciones y repetir». Mostrar HTTP 404 y 403, dos hallazgos antes y cero después. Las alertas continúan porque los intentos se siguen observando. Las correcciones están implementadas en el laboratorio; no las escribe una IA en ese momento.
5. **6:00-7:30 - Auditoría de configuración.** Pulsar «Auditar configuración»: HTTP sin cifrar, falta de CSP, falta de nosniff y cookie sin protección. Pulsar «Corregir y verificar protecciones»: HTTPS con certificado local verificado, cabeceras y cookie protegida. Mostrar las capturas antes/después y sus huellas.
6. **7:30-8:30 - Evaluación de reglas.** Pulsar «Comparar estrategias». Mostrar los casos reservados y el rechazo de la alternativa con falsas alarmas. Es un experimento con estrategias predefinidas y casos sintéticos; no es reentrenamiento de IA.
7. **8:30-10:00 - Informe, autoría y límites.** Abrir la pestaña «4. Informe», pulsar «Ver informe aquí» y descargar el informe y el JSON. Mostrar que cada conclusión se puede rastrear a una respuesta. Declarar ARTEX y norma, y explicar los módulos adaptados o añadidos. El chat con IA puede interpretar evidencias mediante el puente supervisado, pero no es requisito de los pasos anteriores.

## Preguntas del jurado

- **¿Es real?** Las peticiones HTTP/TLS y el análisis se ejecutan; el sistema evaluado y los datos son ficticios y deliberadamente vulnerables. No es una auditoría de una organización real.
- **¿Por qué siguen las alertas?** Detectar un intento y confirmar que tuvo éxito son mediciones distintas. La respuesta 403/404 prueba el bloqueo de estos accesos.
- **¿Cero hallazgos significa seguro?** Solo que las comprobaciones implementadas no confirmaron esos fallos después de la corrección. No demuestra cobertura completa.
- **¿Prueba este dominio?** Esta consola está restringida a sus objetivos propios. Para evaluar otro dominio hace falta preparar su autorización, alcance y límites y usar un recorrido validado para ese destino. No afirmar esa capacidad general a partir de esta demostración.
- **¿Qué aporta la IA?** El puente permite razonar sobre solicitudes y evidencias en una conversación supervisada. Los motores de estas comprobaciones son deterministas. La comparación de reglas no es aprendizaje autónomo.

## Evidencias y respaldo

Cada acción completada guarda `evidence.json` y `report.md` en una carpeta nueva bajo `build/review/fair-evidence` para la web principal o `build/fair-evidence` para el respaldo independiente. La vista muestra las últimas 20 ejecuciones de la sesión; los respaldos de sesiones anteriores no se sobreescriben. Si un guardado falla, la interfaz lo avisa. No borrar esa carpeta antes de presentar.

El paquete incluye una autocomprobación y un informe de un ensayo previo identificados como respaldo. Un informe previo no sustituye una ejecución en vivo: presentarlo explícitamente como evidencia del ensayo si se necesita usarlo. El 30 de noviembre se grabó y verificó un video del recorrido en navegador, disponible con capturas e informes en [la entrega final](evidencias/ensayo-final-20261130/LEEME.md). Es un respaldo de ensayo, sin audio; no debe presentarse como una ejecución en vivo.

## Criterio de preparación

Antes de exponer: ejecutar la autocomprobación, abrir la consola, ensayar los botones en orden, abrir un JSON y su informe, probar el cargador y el proyector, y explicar el recorrido sin leer código. No improvisar cambios de software ni actualizaciones en el stand. Los resultados del laboratorio no certifican disponibilidad ni precisión de todo el producto empresarial.
