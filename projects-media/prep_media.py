# Copies each project's web video, poster and chosen stills into the portfolio as web files.
import os, shutil, subprocess, sys
from PIL import Image
SP, PF = sys.argv[1], sys.argv[2]
P = f'{SP}/projects'
plan = {
    'start-campus': (f'{P}/start-redesign/video-web.mp4', f'{P}/start-redesign/frames/000001.jpg',
                     ['01-home', '02-neuigkeiten', '03-suche', '05-event', '06-programme', '07-entdecken'], f'{P}/start-redesign/shots'),
    'gomedicus': (f'{P}/gomedicus/video-web.mp4', f'{P}/gomedicus/poster.jpg',
                  ['01-landing', '02-booking-live-availability', '03-booking-summary', '04-patient-appointments', '05-admin-dashboard', '06-availability-calendar'], f'{P}/gomedicus/shots'),
    'dsa': (f'{P}/dsa/video-web.mp4', f'{P}/dsa/poster.jpg',
            ['01-course-overview', '02-explore-products', '03-admin-courses', '04-delivery', '05-orders', '06-in-person-events'], f'{P}/dsa/shots'),
    'cartmojo': (f'{P}/cartmojo/video-web.mp4', f'{P}/cartmojo/frames/000001.jpg',
                 ['cartmojo', 'cartmojo4', 'cartmojo5', 'cartmojo1', 'cartmojo2', 'cartmojo3'], f'{P}/cartmojo/shots'),
    'kushki': (f'{P}/kushki/video-web.mp4', f'{P}/kushki/frames/000001.jpg',
               ['01-consulta', '02-buscar-oficina', '03-no-propiedad', '05-compra-masiva', '06-recuperar', '07-preguntas'], f'{P}/kushki/shots'),
    'ideograph': (f'{P}/ideograph/video-web.mp4', f'{P}/ideograph/poster.jpg',
                  ['01-portada', '02-ocho-clases', '03-mesa-de-redaccion-veredicto', '04-noticias', '05-noticia-analisis', '06-mapa-de-calor'], f'{P}/ideograph/shots'),
    'study-guide': (f'{P}/study-guide/video-web.mp4', f'{P}/study-guide/frames/000001.jpg',
                    ['01-inicio', '02-mapa-de-regiones', '03-tema', '04-ejecuta-el-codigo', '05-combate-de-practica', '06-modo-noche'], f'{P}/study-guide/shots'),
}
only = sys.argv[3:] or list(plan)
def webp(src, dst, width, q):
    im = Image.open(src).convert('RGB')
    if im.width != width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    tmp = dst + '.png'
    im.save(tmp)
    subprocess.run(['cwebp', '-quiet', '-q', str(q), '-m', '6', '-sharp_yuv', '-metadata', 'none', tmp, '-o', dst], check=True)
    os.remove(tmp)
for pid in only:
    video, poster, shots, sdir = plan[pid]
    out = f'{PF}/public/projects/{pid}'
    os.makedirs(out, exist_ok=True)
    shutil.copyfile(video, f'{out}/video.mp4')
    webp(poster, f'{out}/poster.webp', 1280, 78)
    for i, s in enumerate(shots, 1):
        src = next(f'{sdir}/{s}{ext}' for ext in ('.png', '.jpg') if os.path.exists(f'{sdir}/{s}{ext}'))
        webp(src, f'{out}/s{i}.webp', 1600, 80)
        webp(src, f'{out}/t{i}.webp', 560, 72)
    size = sum(os.path.getsize(f'{out}/{f}') for f in os.listdir(out)) // 1024
    print(pid, 'ok', size, 'KB total')
