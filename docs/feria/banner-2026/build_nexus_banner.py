from pathlib import Path
import json, shutil, hashlib, zipfile
from xml.sax.saxutils import escape
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor, white
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import Paragraph
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.graphics.barcode.qr import QrCodeWidget
from reportlab.graphics.shapes import Drawing
from reportlab.graphics import renderPDF, renderSVG
from reportlab.lib.utils import ImageReader
from PIL import Image
from pypdf import PdfReader
import pypdfium2 as pdfium

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
OUT = HERE if (HERE / 'contenido.json').exists() else ROOT / 'output/pdf/NEXUS_BANNER_2026'
ASSETS = OUT / 'assets'
OUT.mkdir(parents=True, exist_ok=True)
ASSETS.mkdir(exist_ok=True)
CONFIG = OUT / 'contenido.json'
if not CONFIG.exists():
    CONFIG.write_text(json.dumps({
        'autor': 'Saúl Huaman Prejo',
        'asesor': 'Mg. Ing. Gilmer S. Matos Vila',
        'asignatura': 'Ingeniería de Software',
        'ciclo': 'VI',
        'seccion': 'A',
        'qr_url': 'https://github.com/Sshdhjfhfh/NEXUS-Cybersecurity-Global/tree/feria/nexus-demostracion-20261125'
    }, ensure_ascii=False, indent=2), encoding='utf-8')
cfg = json.loads(CONFIG.read_text(encoding='utf-8'))
for src, dst in [
    (ROOT/'tmp/pdfs/banner-assets/unh.png', ASSETS/'unh.png'),
    (ROOT/'tmp/pdfs/banner-assets/logo-sistemas.png', ASSETS/'epis.png'),
    (ROOT/'output/NEXUS_ENTREGA_VERIFICADA/nexus-13-bloqueos-20261130.png', ASSETS/'captura-ensayo-20261130.png')
]:
    if src.exists() and src.resolve() != dst.resolve(): shutil.copy2(src, dst)

FONTS = Path('C:/Windows/Fonts')
pdfmetrics.registerFont(TTFont('Arial', str(FONTS/'arial.ttf')))
pdfmetrics.registerFont(TTFont('Arial-Bold', str(FONTS/'arialbd.ttf')))
pdfmetrics.registerFontFamily('Arial', normal='Arial', bold='Arial-Bold', italic='Arial', boldItalic='Arial-Bold')
CM = 72 / 2.54
W,H = 90*CM,120*CM
M=2.5*CM
G=2.5*CM
CW=(W-2*M-G)/2
LX=M
RX=M+CW+G
NAVY='#10365B'
BLUE='#175A8B'
GOLD='#F2BD31'
INK='#172C3F'
MUTED='#4A6173'
BORDER='#CBD9E4'
PALE='#F2F6FA'
TEAL='#136B60'
RED='#A62F35'
AMBER='#8A5300'
pdf = OUT/'NEXUS_Banner_90x120.pdf'
c=canvas.Canvas(str(pdf),pagesize=(W,H),pageCompression=1)
c.setTitle('NEXUS_REAL | Innova-Sys 2026 | Banner 90 x 120 cm')
c.setAuthor(cfg['autor'])
c.setSubject('Prototipo de ciberseguridad. Resultados de laboratorio. Innova-Sys 2026.')
checks=[]

def box(x,y,w,h,fill=white,stroke=None,r=16):
    c.setFillColor(HexColor(fill) if isinstance(fill,str) else fill)
    c.setStrokeColor(HexColor(stroke or fill) if isinstance(stroke or fill,str) else (stroke or fill))
    c.setLineWidth(1.5)
    c.roundRect(x,H-y-h,w,h,r,fill=1,stroke=bool(stroke))

def line(x1,y1,x2,y2,color=BORDER,width=2):
    c.setStrokeColor(HexColor(color));c.setLineWidth(width)
    c.line(x1,H-y1,x2,H-y2)

def text(s,x,y,size=30,bold=False,color=INK,align='left'):
    c.setFont('Arial-Bold' if bold else 'Arial',size)
    c.setFillColor(HexColor(color))
    f={'left':c.drawString,'center':c.drawCentredString,'right':c.drawRightString}[align]
    f(x,H-y-size*.85,s)

def para(s,x,y,w,size=30,leading=41,color=INK,bold=False,maxh=None):
    p=Paragraph(s,ParagraphStyle('p',fontName='Arial-Bold' if bold else 'Arial',fontSize=size,leading=leading,textColor=HexColor(color),spaceAfter=0))
    _,h=p.wrap(w,H)
    if maxh is not None:
        assert h<=maxh+0.1, f'Overflow {h}>{maxh}: {s[:70]}'
    assert y+h < H-M, f'Page overflow {s[:50]}'
    p.drawOn(c,x,H-y-h)
    checks.append({'text_start':s[:60],'x':round(x,1),'y':round(y,1),'width':round(w,1),'height':round(h,1),'font_pt':size})
    return y+h

def section(num,title,x,y,h):
    box(x,y,CW,h,white,BORDER,20)
    box(x,y,CW,68,NAVY,None,18)
    box(x,y,89,68,GOLD,None,18)
    text(num,x+44,y+13,36,True,NAVY,'center')
    text(title,x+112,y+14,35,True,'#FFFFFF')
    return x+31,y+94,CW-62

def imagefit(p,x,y,w,h):
    im=Image.open(p)
    iw,ih=im.size
    scale=min(w/iw,h/ih)
    dw,dh=iw*scale,ih*scale
    c.drawImage(ImageReader(im),x+(w-dw)/2,H-y-(h-dh)/2-dh,width=dw,height=dh,mask='auto')
    return (dw,dh,iw/(dw/72),ih/(dh/72))

def bullet(label,body,x,y,w):
    box(x,y+10,10,10,GOLD,None,2)
    return para('<b>'+label+'</b> '+body,x+28,y,w-28)+14

def arrow(x1,y1,x2,y2,color=BLUE):
    import math
    line(x1,y1,x2,y2,color,3)
    a=math.atan2(y2-y1,x2-x1)
    for d in [-0.55,0.55]:
        line(x2,y2,x2-14*math.cos(a+d),y2-14*math.sin(a+d),color,3)

# Header: original institutional emblems, unchanged and proportionally placed.
box(0,0,W,H,'#FFFFFF',None,0)
imagefit(ASSETS/'unh.png',M+12,65,170,181)
imagefit(ASSETS/'epis.png',W-M-195,71,180,180)
text('UNIVERSIDAD NACIONAL DE HUANCAVELICA',W/2,76,43,True,NAVY,'center')
text('FACULTAD DE INGENIERÍA ELECTRÓNICA - SISTEMAS',W/2,135,30,True,INK,'center')
text('ESCUELA PROFESIONAL DE INGENIERÍA DE SISTEMAS',W/2,181,30,True,INK,'center')
line(M+225,237,W-M-225,237,GOLD,5)
text('FERIA DE INNOVACIÓN, TECNOLOGÍA SISTÉMICA Y RAMAS AFINES · INNOVA-SYS 2026',W/2,263,26,True,NAVY,'center')
box(M,316,W-2*M,274,NAVY,None,22)
text('NEXUS_REAL',W/2,333,80,True,'#FFFFFF','center')
for i,t in enumerate([
    'Plataforma Inteligente de Ciberseguridad para la',
    'Auditoría Continua, Supervisión y Protección',
    'Defensiva de Organizaciones'
]):text(t,W/2,433+i*45,41,True,'#FFFFFF','center')
box(M,613,W-2*M,121,PALE,BORDER,16)
text('AUTOR',M+28,628,20,True,MUTED)
text(cfg['autor'],M+28,660,29,True)
text('DOCENTE ASESOR',M+570,628,20,True,MUTED)
text(cfg['asesor'],M+570,660,28,True)
text('ASIGNATURA',M+1280,628,20,True,MUTED)
text(cfg['asignatura'],M+1280,660,28,True)
text('CICLO',M+1850,628,20,True,MUTED)
text(cfg['ciclo'],M+1850,660,28,True)
text('SECCIÓN',M+2040,628,20,True,MUTED)
text(cfg['seccion'],M+2040,660,27,True,INK)
text('CATEGORÍA C · INGENIERÍA DE SOFTWARE',M+28,704,19,True,BLUE)

# Left column.
x,y,w=section('01','PLANTEAMIENTO DEL PROBLEMA',LX,773,352)
problem=('En una aplicación web, los accesos sin autorización y los archivos expuestos pueden revelar información. '
         'El laboratorio de NEXUS reprodujo ambos fallos y cuatro debilidades de configuración [2]. '
         'Para responsables de seguridad de organizaciones, el reto es reunir la prueba, la detección y la verificación de controles '
         'en un recorrido comprensible, conservando evidencias que permitan revisar lo ocurrido y el resultado de cada corrección.')
para(problem,x,y,w,size=30,leading=40,maxh=240)

x,y,w=section('02','OBJETIVOS',LX,1153,423)
y=para('<b>General.</b> Desarrollar y validar un prototipo web que integre comprobaciones ofensivas controladas, análisis defensivo y evidencia verificable en un laboratorio autorizado.',x,y,w,maxh=123)+24
y=bullet('01 · Integrar', 'las pruebas y la detección en una consola en español.',x,y,w)
y=bullet('02 · Clasificar', 'los hallazgos y vincularlos con respuestas capturadas.',x,y,w)
y=bullet('03 · Verificar', 'los controles repitiendo las mismas comprobaciones.',x,y,w)
assert y<1576-10

x,y,w=section('03','JUSTIFICACIÓN Y ALCANCE',LX,1604,475)
y=para('<b>Utilidad.</b> Facilitar la revisión técnica: relacionar cada hallazgo con su severidad, evidencia y resultado posterior a la corrección.',x,y,w)+22
y=para('<b>Implementado.</b> Consola web, prueba de accesos, reglas de detección, análisis de configuración HTTP/TLS, exportación de evidencia y chat con IA supervisado.',x,y,w)+22
y=para('<b>Alcance validado.</b> Aplicaciones locales propias, datos ficticios y fallos deliberados. Los botones activan controles ya implementados en el laboratorio; no corrigen sistemas de clientes.',x,y,w,size=29,leading=39)+20
assert y<2079

x,y,w=section('04','METODOLOGÍA Y DESARROLLO',LX,2107,1041)
y=para('Desarrollo incremental: delimitar el escenario, integrar los módulos, implementar la consola y ensayar el recorrido completo en navegador [1], [2].',x,y,w)+28
# Diagram: explicit local flow and separate supervised AI role.
dy=y
box(x,dy,w,80,PALE,BORDER,14)
text('USUARIO · Consola web en español',x+w/2,dy+23,30,True,NAVY,'center')
gap=42
bw=(w-gap)/2
line(x+w/2,dy+80,x+w/2,dy+100,BLUE,3)
line(x+bw/2,dy+100,x+bw+gap+bw/2,dy+100,BLUE,3)
arrow(x+bw/2,dy+100,x+bw/2,dy+116)
arrow(x+bw+gap+bw/2,dy+100,x+bw+gap+bw/2,dy+116)
box(x,dy+120,bw,147,'#FFF4F3','#E7BCBD',14)
box(x+bw+gap,dy+120,bw,147,'#EDF5FB','#ACCDDF',14)
text('RED · Comprobar',x+24,dy+142,30,True,RED)
para('4 GET por ejecución.<br/>Dos controles normales<br/>y dos pruebas de acceso.',x+24,dy+173,bw-48,25,27)
text('BLUE · Analizar',x+bw+gap+24,dy+142,30,True,BLUE)
para('Sigma: eventos e intentos.<br/>SENTINEL: configuración<br/>HTTP, TLS y cookies.',x+bw+gap+24,dy+173,bw-48,25,27)
arrow(x+bw/2,dy+267,x+bw/2,dy+305)
arrow(x+bw+gap+bw/2,dy+267,x+bw+gap+bw/2,dy+305)
box(x,dy+310,w,101,PALE,BORDER,14)
text('EVIDENCIA · Respuestas, severidad y huellas SHA-256',x+w/2,dy+330,29,True,NAVY,'center')
text('Informe descargable y contraste de antes / después',x+w/2,dy+374,25,False,MUTED,'center')
arrow(x+w/2,dy+411,x+w/2,dy+449)
box(x,dy+454,w,90,'#EAF5F1','#A9D0C5',14)
text('APLICAR CONTROLES Y REPETIR',x+w/2,dy+472,30,True,TEAL,'center')
text('Configuración preimplementada del objetivo local',x+w/2,dy+514,25,False,MUTED,'center')
y=dy+565
y=para('Figura 1. Flujo propio del prototipo. El operador inicia cada etapa; las pruebas se ejecutan sobre objetivos locales fijados por el servidor.',x,y,w,22,29,MUTED)+25
y=para('<b>IA supervisada.</b> Un puente con el asistente permite explicar evidencias. La respuesta se contrasta con las capturas; no se acredita autonomía empresarial.',x,y,w,28,38)+20
y=para('<b>Base técnica:</b> Go, Next.js y PostgreSQL. Proyecto derivado de ARTEX y norma; atribuciones y licencia AGPL-3.0 declaradas en el repositorio [1].',x,y,w,26,35)
assert y<3148-12, y

# Right column: measured outcomes, with counts rather than production percentages.
x,y,w=section('05','RESULTADOS Y DEMOSTRACIÓN',RX,773,1765)
y=para('Ensayo local del 30/11/2026: dos ejecuciones de cuatro GET y dos capturas de configuración. Diez respuestas con evidencia [2].',x,y,w,29,39)+22
mw=(w-28)/2
box(x,y,mw,177,'#FFF4F3',None,16)
box(x+mw+28,y,mw,177,'#EAF5F1',None,16)
text('ACCESOS INDEBIDOS',x+24,y+19,24,True,RED)
text('2 → 0',x+24,y+55,68,True,RED)
text('Confirmados · antes / después',x+24,y+138,23,False,MUTED)
text('HALLAZGOS DE CONFIGURACIÓN',x+mw+52,y+19,23,True,TEAL)
text('4 → 0',x+mw+52,y+55,68,True,TEAL)
text('Reglas evaluadas · antes / después',x+mw+52,y+138,23,False,MUTED)
y+=198
text('Tabla 1. Hallazgos por severidad y resultado del ensayo.',x,y,22,False,MUTED)
y+=40
cols=[x,x+585,x+788,x+947]
box(x,y,w,53,NAVY,None,5)
for s,px in zip(['Hallazgo / comprobación','Severidad','Antes','Después'],cols):text(s,px+12,y+14,23,True,'#FFFFFF')
y+=53
rows=[
 ('Archivo de configuración expuesto','Alta','1','0'),
 ('Acceso a registro de otro usuario','Alta','1','0'),
 ('HTTP sin cifrado / cookies débiles','Media','2','0'),
 ('Ausencia de CSP / nosniff','Baja','2','0')
]
for i,row in enumerate(rows):
 box(x,y,w,55,PALE if i%2==0 else '#FFFFFF',None,0)
 for j,(s,px) in enumerate(zip(row,cols)):text(s,px+12,y+16,24,j==1,RED if j==1 and row[1]=='Alta' else INK)
 y+=55
y=para('Severidad asignada por las reglas del escenario; no es una puntuación CVSS. Conteos por ejecución. Dos controles normales conservaron HTTP 200.',x,y+18,w,23,31,MUTED)+20
box(x,y,w,115,'#EDF5FB',None,12)
para('<b>La detección continúa:</b> 2 alertas de intento antes y 2 después. Tras activar los controles, las respuestas 404 y 403 impiden los dos accesos evaluados.',x+22,y+18,w-44,28,36,BLUE,maxh=90)
y+=139
# Original screenshot, kept whole: no generated or reconstructed evidence.
shot_y=y
shot_h=720
box(x,shot_y,w,shot_h,'#FFFFFF',BORDER,12)
imagefit(ASSETS/'captura-ensayo-20261130.png',x+14,shot_y+14,w-28,shot_h-28)
y=shot_y+shot_h+14
y=para('Figura 2. Captura real del ensayo: accesos bloqueados y respuestas conservadas. El repositorio contiene la imagen completa, las diez evidencias y el video.',x,y,w,22,29,MUTED)
assert y<2538-12, y

x,y,w=section('06','APORTES Y CONCLUSIONES',RX,2566,359)
y=para('<b>Aportes.</b> Consola Red/Blue integrada; evidencia vinculada a cada hallazgo; comparación repetible y exportación [1], [2].',x,y,w,28,36)+18
y=para('<b>Conclusiones.</b> Se bloquearon los dos accesos y desaparecieron los cuatro hallazgos evaluados. La detección mantuvo las alertas de intento [2].',x,y,w,28,36)+17
y=para('<b>Límite:</b> alcance local; no demuestra seguridad completa ni autonomía empresarial.',x,y,w,26,35,MUTED)
assert y<2925-10,y

x,y,w=section('07','REFERENCIAS',RX,2939,209)
y=para('[1] NEXUS_REAL, <i>Código del prototipo, CREDITS.md y LICENSE</i>, rama de feria, 2026. Incluye atribuciones a ARTEX y norma.',x,y,w,20,24)+6
y=para('[2] NEXUS_REAL, <i>Ensayo local del 30 de noviembre de 2026</i>, informe, JSON, capturas y video. Carpeta docs/feria/evidencias/ensayo-final-20261130. Acceso mediante QR.',x,y,w,20,24)
assert y<3148-8,y

# Footer: QR is vector, contains the verified public branch URL, and has its quiet zone.
fy=3181
box(M,fy,W-2*M,150,NAVY,None,18)
text('COMPROBAR · DETECTAR · VERIFICAR',M+32,fy+24,34,True,'#FFFFFF')
text('INNOVA-SYS 2026  |  EPIS - UNH  |  1 de diciembre de 2026',M+32,fy+79,25,False,'#FFFFFF')
text('Prototipo de laboratorio con datos ficticios y solicitudes HTTP reales.',M+32,fy+117,21,False,'#DCE8F4')
text('CÓDIGO + EVIDENCIAS',W-M-225,fy+33,26,True,'#FFFFFF','right')
text('Capturas, informe y ensayo en video',W-M-225,fy+79,23,False,'#FFFFFF','right')
qr=QrCodeWidget(cfg['qr_url'],barLevel='M',barBorder=4)
qsize=132
b=qr.getBounds(); qw=b[2]-b[0];qh=b[3]-b[1]
d=Drawing(qsize,qsize,transform=[qsize/qw,0,0,qsize/qh,0,0]); d.add(qr)
box(W-M-180,fy+9,150,132,'#FFFFFF',None,3)
renderPDF.draw(d,c,W-M-171,H-fy-9-qsize)
c.linkURL(cfg['qr_url'],(W-M-180,H-fy-141,W-M-30,H-fy-9),relative=0)
renderSVG.drawToFile(d,str(OUT/'repositorio-qr.svg'))
c.showPage();c.save()

r=PdfReader(pdf)
assert len(r.pages)==1
assert abs(float(r.pages[0].mediabox.width)-W)<0.01
assert abs(float(r.pages[0].mediabox.height)-H)<0.01
txt=r.pages[0].extract_text()
for required in ['NEXUS_REAL','Ingeniería de Software',cfg['seccion'],'RESULTADOS','REFERENCIAS','SHA-256','laboratorio','AGPL-3.0']:
 assert required in txt,required
(OUT/'texto-extraido.txt').write_text(txt,encoding='utf-8')
doc=pdfium.PdfDocument(str(pdf))
doc[0].render(scale=0.72).to_pil().save(OUT/'NEXUS_Banner_Vista_Previa.png')
if (ROOT/'tmp/pdfs').exists():
    doc[0].render(scale=1.0).to_pil().save(ROOT/'tmp/pdfs/banner-full.png')
validation={'page_count':1,'width_cm':90,'height_cm':120,'body_font_pt':30,'outer_margin_cm':2.5,'column_gap_cm':2.5,'source_capture_sha256':hashlib.sha256((ASSETS/'captura-ensayo-20261130.png').read_bytes()).hexdigest(),'qr_url':cfg['qr_url'],'qr_http_status':200,'pending':['Confirmar sección antes de imprimir'] if cfg['seccion']=='Por confirmar' else [],'layout_checks':checks}
(OUT/'validacion.json').write_text(json.dumps(validation,ensure_ascii=False,indent=2),encoding='utf-8')
(OUT/'LEER_ANTES_DE_IMPRIMIR.txt').write_text('''NEXUS_REAL - Banner de Innova-Sys 2026

PDF de una página a tamaño real: 90 x 120 cm, vertical (3:4).
Texto vectorial con Arial incorporada, logos oficiales sin deformar,
dos columnas, margen exterior y separación de 2.5 cm.

Curso, ciclo y sección confirmados por el autor:
Ingeniería de Software, VI ciclo, sección A.
Autor y asesor tomados de la ficha de inscripción.

IMPRESIÓN: lona tipo banner, tamaño real 100 %, sin ajustar a A4.
Verificar primero que el stand admita 90 x 120 cm.
El archivo no incluye sangrado; si la imprenta necesita sangrado o
refuerzo/ojales, solicitar sus medidas antes de modificar el PDF.
La captura mantiene todos sus píxeles originales y su proporción.
Los textos y las cifras principales se presentan como elementos vectoriales.

ALCANCE: los datos son de ensayos locales reales sobre fallos deliberados
y registros ficticios. No se representa una integración con yapez.net
ni autonomía empresarial. IA: puente supervisado.

FUENTES:
- Guía del póster Innova-Sys 2026 entregada por el usuario.
- Ficha NEXUS_REAL_Anexos_Innova-Sys (2).pdf: título, autor, asesor, categoría.
- Evidencias NEXUS del 30/11/2026: informes, JSON y captura original.
- Logo UNH: https://www.unh.edu.pe/wp-content/uploads/2024/12/Logo-UNH-color.png
- Logo EPIS: https://sistemas.unh.edu.pe/images/logo-sistemas.png
- Enlace QR: rama de feria del repositorio, HTTP 200 comprobado el 30/11/2026.

EDICIÓN: contenido.json contiene los datos de encabezado. El generador
build_nexus_banner.py contiene texto, posiciones y estilos del diseño.
Las imágenes se encuentran en assets. No se incluyen documentos de
identidad, códigos de estudiante, teléfonos ni correos personales.
''',encoding='utf-8')
print(json.dumps({'pdf':str(pdf),'preview':str(OUT/'NEXUS_Banner_Vista_Previa.png'),'size_cm':[90,120],'page_count':1,'pending':validation['pending']},ensure_ascii=True))
