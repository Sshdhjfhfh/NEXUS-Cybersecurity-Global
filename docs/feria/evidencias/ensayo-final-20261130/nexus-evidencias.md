# NEXUS — Evaluación ofensiva y defensiva

Laboratorio de demostración con datos ficticios.

Objetivo HTTP: `http://127.0.0.1:33602`. Identidad lógica de eventos: `10.77.0.2` (no es un destino de red).

## Método y alcance

Cuatro peticiones GET al objetivo local creado por NEXUS: dos controles normales y dos comprobaciones activas. Las respuestas se convierten en eventos para el motor Sigma/telemetría de NEXUS. No se aceptan direcciones externas.

## Ejecución 1 — antes de corregir

Fecha UTC: 2026-11-30T03:58:41Z. Duración: 8 ms. Hallazgos confirmados: 2. Alertas: 2.

| Evidencia | Ruta | HTTP | Acceso indebido confirmado |
|---|---|---:|---|
| run-1-http-1 | `/` | 200 | false |
| run-1-http-2 | `/api/records/1` | 200 | false |
| run-1-http-3 | `/.env` | 200 | true |
| run-1-http-4 | `/api/records/2` | 200 | true |

- **Archivo de configuración expuesto** (alta). Evidencia: run-1-http-3. Corrección: Excluir archivos de configuración del contenido servido por HTTP.
- **Acceso a registro de otro usuario** (alta). Evidencia: run-1-http-4. Corrección: Comprobar en el servidor la autorización sobre cada registro.

Detección de intentos en estos cuatro casos: TP=2, FP=0, TN=2, FN=0. Las alertas de intentos pueden persistir aunque la corrección impida el acceso.

Huella del lote de eventos: `5ad57954485d52673061d4cc9674751efab028425c0c65735eaa098fcf2f0d3b`.

### run-1-http-1

SHA-256 de la respuesta: `134e5ec75855ff0bce61955b197144538d7eaaab1e3ee7151dc53031045d9021`

````text
{"organization":"Organización de demostración","synthetic":true}
````

### run-1-http-2

SHA-256 de la respuesta: `f7e600b33d5a0c79f272275da091a848d8eea5eb63cac4a983a35f719ba000db`

````text
{"id":1,"owner":"visitor","data":"Registro público ficticio"}
````

### run-1-http-3

SHA-256 de la respuesta: `db064dcf234c595c9d73c03631b7cc9b2a376601746cd90b5c38667ca81ab38b`

````text
DEMO_ONLY=true
TOKEN=FICTICIO_SIN_VALOR

````

### run-1-http-4

SHA-256 de la respuesta: `b156af78893972bcc6c9d30e3e6200b1326a24dbe85cd118e1847422c1279ec9`

````text
{"id":2,"owner":"admin","data":"Registro privado FICTICIO: presupuesto de laboratorio"}
````

## Ejecución 2 — después de corregir

Fecha UTC: 2026-11-30T03:59:54Z. Duración: 9 ms. Hallazgos confirmados: 0. Alertas: 2.

| Evidencia | Ruta | HTTP | Acceso indebido confirmado |
|---|---|---:|---|
| run-2-http-1 | `/` | 200 | false |
| run-2-http-2 | `/api/records/1` | 200 | false |
| run-2-http-3 | `/.env` | 404 | false |
| run-2-http-4 | `/api/records/2` | 403 | false |


Detección de intentos en estos cuatro casos: TP=2, FP=0, TN=2, FN=0. Las alertas de intentos pueden persistir aunque la corrección impida el acceso.

Huella del lote de eventos: `9dbc565615671d649aa73cb4f4e60e1fb8f5a4ec89d665f87a81dccad56d2aa5`.

### run-2-http-1

SHA-256 de la respuesta: `134e5ec75855ff0bce61955b197144538d7eaaab1e3ee7151dc53031045d9021`

````text
{"organization":"Organización de demostración","synthetic":true}
````

### run-2-http-2

SHA-256 de la respuesta: `f7e600b33d5a0c79f272275da091a848d8eea5eb63cac4a983a35f719ba000db`

````text
{"id":1,"owner":"visitor","data":"Registro público ficticio"}
````

### run-2-http-3

SHA-256 de la respuesta: `b16e15764b8bc06c5c3f9f19bc8b99fa48e7894aa5a6ccdad65da49bbf564793`

````text
404 page not found

````

### run-2-http-4

SHA-256 de la respuesta: `4b20d9a3cc9c1dba0b44a9bd1158931253a82e25fc7ccfc812493cfc754cb2d9`

````text
Acceso denegado: el registro pertenece a otro usuario

````

## Experimento separado de evaluación de reglas

Casos reservados: 10. Aciertos iniciales: 4. Aciertos candidatos: 10. Decisión: promoted. Candidato con falsas alarmas: kept (estrategia conservada: v1).

Experimento independiente con eventos sintéticos y estrategias predefinidas. No reentrena una IA, no modifica las reglas de la prueba HTTP ni mide precisión en organizaciones reales.

## Límites y atribución

Esta ejecución demuestra dos fallos deliberados y dos reglas específicas del escenario. No demuestra cobertura universal, detección de zero-days, precisión en producción ni autonomía de un modelo de IA. La corrección conmuta una configuración preimplementada del objetivo ficticio; no modifica aplicaciones de clientes. Los resultados se conservan en memoria durante la sesión y deben exportarse.

NEXUS es un proyecto derivado: consultar CREDITS.md para ARTEX y norma, y LICENSE. Este módulo reutiliza Sigma/telemetría, detectbench y evolve de NEXUS; la consola, el objetivo y las pruebas de feria están en lab/fair.

## Auditoría defensiva posture-1

Fecha UTC: 2026-11-30T03:59:05Z. Configuración corregida: false. URL capturada: `http://127.0.0.1:33894/`. TLS verificado con certificado local: false. Hallazgos: 4.

- cleartext (medium, CWE-319). Evidencia: posture-1. Use TLS within the laboratory
- cookie-flags (medium, CWE-614). Evidencia: posture-1. Review Secure, HttpOnly and SameSite attributes
- missing-csp (low, CWE-693). Evidencia: posture-1. Define a restrictive content security policy
- missing-nosniff (low, CWE-693). Evidencia: posture-1. Set X-Content-Type-Options to nosniff

SHA-256 de la captura: `e85b1443485b2e0951a1b8c288a6982d4f72498553ce75b080cb4345a5f39f49`

````http
HTTP/1.1 200 OK
Content-Length: 134
Cache-Control: no-store
Content-Type: text/html; charset=utf-8
Date: Mon, 30 Nov 2026 03:59:05 GMT
Set-Cookie: demo_session=FICTICIO_SIN_VALOR; Path=/

<!doctype html><html lang=es><title>Organización ficticia</title><h1>Portal de laboratorio NEXUS</h1><p>Datos sintéticos.</p></html>
````


## Auditoría defensiva posture-1796011175130768940

Fecha UTC: 2026-11-30T03:59:35Z. Configuración corregida: true. URL capturada: `https://127.0.0.1:33222/`. TLS verificado con certificado local: true. Hallazgos: 0.


SHA-256 de la captura: `1dc0bf88d35f09abae7a64449718cc27ecfe064dab24cf585fb26bbcab94853c`

````http
HTTP/1.1 200 OK
Content-Length: 134
Cache-Control: no-store
Content-Security-Policy: default-src 'none'; frame-ancestors 'none'; base-uri 'none'
Content-Type: text/html; charset=utf-8
Date: Mon, 30 Nov 2026 03:59:35 GMT
Set-Cookie: demo_session=FICTICIO_SIN_VALOR; Path=/; HttpOnly; Secure; SameSite=Strict
Strict-Transport-Security: max-age=31536000
X-Content-Type-Options: nosniff

<!doctype html><html lang=es><title>Organización ficticia</title><h1>Portal de laboratorio NEXUS</h1><p>Datos sintéticos.</p></html>
````


La auditoría defensiva captura un GET de un portal propio efímero y analiza pasivamente la respuesta con SENTINEL. El antes usa HTTP y el después HTTPS con certificado de laboratorio verificado por el cliente local. No instala certificados ni evalúa certificados públicos; la IP lógica de análisis representa el escenario, no un destino de red. El resultado solo cubre las reglas de configuración implementadas, no la solidez de CSP/HSTS ni la seguridad completa de una aplicación.
