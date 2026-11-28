import { HERO_HEAD as HH, HERO_LAYERS as LB, HERO_RIG as R, HERO_WINK } from '../data/heroRig'

/*
  The hero avatar drawn by the GPU, all of it in one WebGL canvas, so every part
  moves with the same breath and sway and is sampled the same sharp way:
  - the body and the waving arm are flat pictures, each moved by a 2D transform,
  - the head is real 3D: the front picture of his head laid on a mesh shaped by
    a depth relief (avatar/tools/build_hero.py: rounded skull, nose forward,
    ears at the sides, a neck fixed at the collar), turned toward the cursor
    every frame with perspective, so the nose swings past the cheek and the far
    side folds away like a real head. Nothing is pre-rendered, so the turn is
    continuous. Behind it sits the back of the skull, which only shows at the
    edge of a turn, so the head keeps its full shape. The closed-eyes picture
    rides the same mesh, so a blink or a wink happens at any angle.
  The pictures are twice the size they are shown at on big screens and keep
  mipmaps, read a little on the sharp side, so edges stay crisp at any size.
*/

export type HeadPose = {
  yaw: number // radians, + turns toward the right of the screen
  pitch: number // radians, + looks up
  roll: number // radians
  dx: number // layer pixels
  dy: number
  blink: number // 0..1 both eyes
  wink: number // 0..1 left eye
}

/** a 2D transform in layer pixels, as canvas setTransform takes it: x' = a x + c y + e, y' = b x + d y + f */
export type Affine = [number, number, number, number, number, number]
export type AvatarFrame = { body: Affine; arm: Affine; head: Affine; pose: HeadPose }
export type AvatarImages = { body: HTMLImageElement; arm: HTMLImageElement; headC: HTMLImageElement; eyesC: HTMLImageElement; headB: HTMLImageElement; depth: HTMLImageElement }
export type AvatarGL = { render: (f: AvatarFrame) => void; resize: (w: number, h: number) => void; destroy: () => void }

const VERT = `
attribute vec2 aPos;
attribute float aZ;
attribute float aW;
uniform vec2 uSize;
uniform vec4 uBox;
uniform vec2 uPivot;
uniform vec3 uRot;
uniform vec2 uOff;
uniform float uF;
uniform mat3 uM;
varying vec2 vUv;
void main() {
  vUv = (aPos - uBox.xy) / uBox.zw;
  vec3 p = vec3(aPos - uPivot, aZ);
  float yw = uRot.x * aW, pt = uRot.y * aW, rl = uRot.z * aW;
  float cy = cos(yw), sy = sin(yw), cp = cos(pt), sp = sin(pt), cr = cos(rl), sr = sin(rl);
  p = vec3(cy * p.x + sy * p.z, p.y, -sy * p.x + cy * p.z);
  p = vec3(p.x, cp * p.y - sp * p.z, sp * p.y + cp * p.z);
  p = vec3(cr * p.x - sr * p.y, sr * p.x + cr * p.y, p.z);
  // perspective, measured against the resting pose so the front view is the picture itself
  float k = (uF - aZ) / (uF - p.z);
  vec2 s = (uM * vec3(uPivot + p.xy * k + uOff * aW, 1.0)).xy;
  gl_Position = vec4(s.x / uSize.x * 2.0 - 1.0, 1.0 - s.y / uSize.y * 2.0, -p.z / 4000.0, 1.0);
}`

const FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform sampler2D uEyes;
uniform vec4 uBox;
uniform float uCut;
uniform float uBlink;
uniform float uWinkAmt;
uniform vec4 uWink;
void main() {
  // a little sharper than the mipmaps alone: the pictures are made for this size
  vec4 c = texture2D(uTex, vUv, -0.5);
  if (c.a <= uCut) discard;
  if (uBlink + uWinkAmt > 0.001) {
    vec4 e = texture2D(uEyes, vUv, -0.5);
    vec2 d = (uBox.xy + vUv * uBox.zw - uWink.xy) / uWink.zw;
    float amt = max(uBlink, uWinkAmt * (1.0 - smoothstep(0.9, 1.25, length(d))));
    // premultiplied: the closed eyes painted over the open ones, the head's own alpha kept
    c.rgb = c.rgb * (1.0 - e.a * amt) + e.rgb * amt;
  }
  gl_FragColor = c;
}`

type Box = { x: number; y: number; w: number; h: number }
type Layer = { tex: WebGLTexture; box: Box; bufs: WebGLBuffer[]; ib: WebGLBuffer; count: number; mesh: boolean; blinks: boolean }

function shader(gl: WebGLRenderingContext, type: number, src: string) {
  const sh = gl.createShader(type)!
  gl.shaderSource(sh, src)
  gl.compileShader(sh)
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? 'shader')
  return sh
}

/** reads the relief: the front on the left half, the back of the skull on the right;
    depth in R and G (16 bit), how much each point turns in B */
function reliefSampler(depth: HTMLImageElement) {
  const dc = document.createElement('canvas')
  dc.width = depth.naturalWidth
  dc.height = depth.naturalHeight
  const dctx = dc.getContext('2d', { willReadFrequently: true })!
  dctx.drawImage(depth, 0, 0)
  const px = dctx.getImageData(0, 0, dc.width, dc.height).data
  const hw = dc.width / 2
  return (u: number, v: number, half: 0 | 1) => {
    const x = half * hw + Math.min(hw - 1.001, Math.max(0, u * (hw - 1)))
    const y = Math.min(dc.height - 1.001, Math.max(0, v * (dc.height - 1)))
    const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0
    const at = (xx: number, yy: number) => {
      const i = (yy * dc.width + xx) * 4
      return [(px[i] * 256 + px[i + 1]) / 65535, px[i + 2] / 255]
    }
    const a = at(x0, y0), b = at(x0 + 1, y0), c = at(x0, y0 + 1), d = at(x0 + 1, y0 + 1)
    const mix = (k: number) => (a[k] * (1 - fx) + b[k] * fx) * (1 - fy) + (c[k] * (1 - fx) + d[k] * fx) * fy
    return [mix(0), mix(1)]
  }
}

export function createAvatarGL(canvas: HTMLCanvasElement, imgs: AvatarImages): AvatarGL | null {
  const opts: WebGLContextAttributes = { alpha: true, premultipliedAlpha: true, antialias: true, depth: true }
  const gl2 = canvas.getContext('webgl2', opts)
  const gl = (gl2 ?? canvas.getContext('webgl', opts)) as WebGLRenderingContext | null
  if (!gl) return null
  let prog: WebGLProgram
  try {
    prog = gl.createProgram()!
    gl.attachShader(prog, shader(gl, gl.VERTEX_SHADER, VERT))
    gl.attachShader(prog, shader(gl, gl.FRAGMENT_SHADER, FRAG))
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? 'link')
  } catch (e) {
    console.warn('[avatar] WebGL unavailable, drawing it flat', e)
    return null
  }
  gl.useProgram(prog)
  const loc = { pos: gl.getAttribLocation(prog, 'aPos'), z: gl.getAttribLocation(prog, 'aZ'), w: gl.getAttribLocation(prog, 'aW') }

  const texture = (img: HTMLImageElement) => {
    // WebGL 1 can only mipmap power-of-two pictures: those get resampled to one first
    let src: TexImageSource = img
    if (!gl2) {
      const pot = (n: number) => 2 ** Math.ceil(Math.log2(n))
      const c = document.createElement('canvas')
      c.width = pot(img.naturalWidth)
      c.height = pot(img.naturalHeight)
      const x = c.getContext('2d')!
      x.imageSmoothingQuality = 'high'
      x.drawImage(img, 0, 0, c.width, c.height)
      src = c
    }
    const t = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    return t
  }
  const buffer = (data: Float32Array | Uint16Array, target: number) => {
    const b = gl.createBuffer()!
    gl.bindBuffer(target, b)
    gl.bufferData(target, data, gl.STATIC_DRAW)
    return b
  }
  const layer = (img: HTMLImageElement, box: Box, pos: Float32Array, zs: Float32Array, ws: Float32Array, idx: Uint16Array, mesh: boolean, blinks = false): Layer => ({
    tex: texture(img),
    box,
    bufs: [buffer(pos, gl.ARRAY_BUFFER), buffer(zs, gl.ARRAY_BUFFER), buffer(ws, gl.ARRAY_BUFFER)],
    ib: buffer(idx, gl.ELEMENT_ARRAY_BUFFER),
    count: idx.length,
    mesh,
    blinks,
  })
  const quad = (img: HTMLImageElement, b: Box) =>
    layer(img, b, new Float32Array([b.x, b.y, b.x + b.w, b.y, b.x, b.y + b.h, b.x + b.w, b.y + b.h]), new Float32Array(4), new Float32Array(4), new Uint16Array([0, 2, 1, 1, 2, 3]), false)

  // the head: a grid over its box, raised by the relief
  const relief = reliefSampler(imgs.depth)
  const GX = 84
  const GY = 116
  const grid = () => {
    const idx = new Uint16Array((GX - 1) * (GY - 1) * 6)
    let n = 0
    for (let j = 0; j < GY - 1; j++) {
      for (let i = 0; i < GX - 1; i++) {
        const a = j * GX + i, b = a + 1, c = a + GX, d = c + 1
        idx.set([a, c, b, b, c, d], n)
        n += 6
      }
    }
    return idx
  }
  const pos = new Float32Array(GX * GY * 2)
  const front = new Float32Array(GX * GY)
  const back = new Float32Array(GX * GY)
  const ws = new Float32Array(GX * GY)
  for (let j = 0; j < GY; j++) {
    for (let i = 0; i < GX; i++) {
      const u = i / (GX - 1)
      const v = j / (GY - 1)
      const k = j * GX + i
      pos[k * 2] = HH.x + u * HH.w
      pos[k * 2 + 1] = HH.y + v * HH.h
      const [z, w] = relief(u, v, 0)
      front[k] = z * HH.depth
      ws[k] = w
      // the back of the skull: the far half of the same dome, behind the face
      back[k] = -relief(u, v, 1)[0] * HH.backDepth
    }
  }
  const idx = grid()
  const headBox = { x: HH.x, y: HH.y, w: HH.w, h: HH.h }
  const layers = [
    quad(imgs.body, LB.body),
    quad(imgs.arm, LB.arm),
    layer(imgs.headB, headBox, pos, back, ws, idx, true),
    layer(imgs.headC, headBox, pos, front, ws, idx, true, true),
  ]
  const eyes = texture(imgs.eyesC)

  const u = (name: string) => gl.getUniformLocation(prog, name)
  const U = { box: u('uBox'), rot: u('uRot'), off: u('uOff'), m: u('uM'), cut: u('uCut'), blink: u('uBlink'), wink: u('uWinkAmt') }
  gl.uniform1i(u('uTex'), 0)
  gl.uniform1i(u('uEyes'), 1)
  gl.uniform2f(u('uSize'), R.width, R.height)
  gl.uniform2f(u('uPivot'), HH.pivot.x, HH.pivot.y)
  gl.uniform1f(u('uF'), 2600)
  gl.uniform4f(u('uWink'), HERO_WINK.c.x, HERO_WINK.c.y, HERO_WINK.c.rx + 4, HERO_WINK.c.ry + 4)
  gl.depthFunc(gl.LEQUAL)
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  gl.activeTexture(gl.TEXTURE1)
  gl.bindTexture(gl.TEXTURE_2D, eyes)

  let lost = false
  const onLost = (e: Event) => { e.preventDefault(); lost = true }
  canvas.addEventListener('webglcontextlost', onLost)

  return {
    render(f) {
      if (lost) return
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.clearColor(0, 0, 0, 0)
      gl.clearDepth(1)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      const p = f.pose
      for (const L of layers) {
        const m = L === layers[0] ? f.body : L === layers[1] ? f.arm : f.head
        gl.uniformMatrix3fv(U.m, false, [m[0], m[1], 0, m[2], m[3], 0, m[4], m[5], 1])
        gl.uniform4f(U.box, L.box.x, L.box.y, L.box.w, L.box.h)
        gl.uniform3f(U.rot, p.yaw, p.pitch, p.roll)
        gl.uniform2f(U.off, p.dx, p.dy)
        // the head writes depth so its own folds hide each other; its see-through rim does not
        gl.uniform1f(U.cut, L.mesh ? 0.02 : 0)
        gl.uniform1f(U.blink, L.blinks ? p.blink : 0)
        gl.uniform1f(U.wink, L.blinks ? p.wink : 0)
        if (L.mesh) gl.enable(gl.DEPTH_TEST)
        else gl.disable(gl.DEPTH_TEST)
        gl.depthMask(L.mesh)
        gl.activeTexture(gl.TEXTURE0)
        gl.bindTexture(gl.TEXTURE_2D, L.tex)
        const attr = (b: WebGLBuffer, l: number, size: number) => {
          gl.bindBuffer(gl.ARRAY_BUFFER, b)
          gl.enableVertexAttribArray(l)
          gl.vertexAttribPointer(l, size, gl.FLOAT, false, 0, 0)
        }
        attr(L.bufs[0], loc.pos, 2)
        attr(L.bufs[1], loc.z, 1)
        attr(L.bufs[2], loc.w, 1)
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, L.ib)
        gl.drawElements(gl.TRIANGLES, L.count, gl.UNSIGNED_SHORT, 0)
      }
    },
    resize(w, h) {
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
    },
    destroy() {
      canvas.removeEventListener('webglcontextlost', onLost)
      for (const L of layers) {
        L.bufs.forEach((b) => gl.deleteBuffer(b))
        gl.deleteBuffer(L.ib)
        gl.deleteTexture(L.tex)
      }
      gl.deleteTexture(eyes)
      gl.deleteProgram(prog)
    },
  }
}
