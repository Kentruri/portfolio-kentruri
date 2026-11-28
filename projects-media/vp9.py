# Pipes cast frames at a constant 30 fps into Playwright's ffmpeg to make a VP9 WebM.
import json, subprocess, sys
d, out, crf, width = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4]
ff = sys.argv[5]
t = json.load(open(f'{d}/times.json')); t.sort(key=lambda f: f['t']); t0 = t[0]['t']
end = t[-1]['t'] - t0 + 0.4
n = int(end * 30)
p = subprocess.Popen([ff, '-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', 'pipe:0',
                      '-vf', f'scale={width}:-2:flags=lanczos', '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', crf, '-row-mt', '1', '-deadline', 'good', '-cpu-used', '2', '-pix_fmt', 'yuv420p', out], stdin=subprocess.PIPE)
k = 0
cache = {}
for i in range(n):
    tt = i / 30
    while k + 1 < len(t) and t[k + 1]['t'] - t0 <= tt: k += 1
    name = t[k]['file']
    if name not in cache:
        cache.clear(); cache[name] = open(f'{d}/{name}', 'rb').read()
    p.stdin.write(cache[name])
p.stdin.close(); p.wait()
print('done', n, 'frames')
