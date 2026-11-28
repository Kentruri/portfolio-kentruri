// Records a Playwright page as sharp JPEG frames through the DevTools screencast,
// with each frame's timestamp, so tools/frames2mp4 can turn them into a smooth
// constant-rate H.264 video (frames only arrive when the page repaints; the
// encoder holds the last one through still moments).
//
//   const { startCast, chromiumPath } = require('<scratchpad>/node-tools/cast.cjs')
//   const cast = await startCast(page, '/path/to/frames')   // after page creation
//   ... drive the page ...
//   await cast.stop()                                        // writes times.json
//
// Then: <scratchpad>/tools/frames2mp4 /path/to/frames out.mp4 [fps=30] [bitsPerSecond=5000000]
const fs = require('fs')
const path = require('path')

const HOME = process.env.HOME
// headless shell (fast, no window); full Chromium as an alternative
const chromiumPath = HOME + '/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell'

async function startCast(page, dir, { quality = 92 } = {}) {
  fs.rmSync(dir, { recursive: true, force: true })
  fs.mkdirSync(dir, { recursive: true })
  const cdp = await page.context().newCDPSession(page)
  const frames = []
  let n = 0
  let stopped = false
  cdp.on('Page.screencastFrame', async (f) => {
    if (stopped) return
    const name = String(++n).padStart(6, '0') + '.jpg'
    fs.writeFileSync(path.join(dir, name), Buffer.from(f.data, 'base64'))
    frames.push({ file: name, t: f.metadata.timestamp })
    try { await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }) } catch {}
  })
  const vp = page.viewportSize()
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality, everyNthFrame: 1, maxWidth: vp ? vp.width : undefined, maxHeight: vp ? vp.height : undefined })
  return {
    frames,
    async stop() {
      stopped = true
      try { await cdp.send('Page.stopScreencast') } catch {}
      fs.writeFileSync(path.join(dir, 'times.json'), JSON.stringify(frames))
      return frames.length
    },
  }
}

// A visible cursor for recordings (headless screencasts have none): an arrow that
// follows the mouse and a soft red ripple on each click. Call once per context,
// before opening pages.
async function installCursor(ctx) {
  await ctx.addInitScript(() => {
    const make = () => {
      if (document.getElementById('__kc')) return
      const c = document.createElement('div')
      c.id = '__kc'
      c.style.cssText = 'position:fixed;left:0;top:0;width:24px;height:24px;z-index:2147483647;pointer-events:none;transform:translate(-100px,-100px)'
      c.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24"><path d="M5 2.5l14.5 9.2-6.6 1.5-3.4 6.6z" fill="#14161a" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>'
      const r = document.createElement('div')
      r.id = '__kr'
      r.style.cssText = 'position:fixed;left:0;top:0;width:36px;height:36px;margin:-18px 0 0 -18px;border-radius:50%;z-index:2147483646;pointer-events:none;background:rgba(220,38,38,.25);opacity:0'
      document.documentElement.append(r, c)
      addEventListener('mousemove', (e) => { c.style.transform = `translate(${e.clientX - 5}px, ${e.clientY - 2}px)` }, true)
      addEventListener('mousedown', (e) => {
        r.style.left = e.clientX + 'px'
        r.style.top = e.clientY + 'px'
        r.animate([{ opacity: 1, transform: 'scale(.35)' }, { opacity: 0, transform: 'scale(1.5)' }], { duration: 480, easing: 'cubic-bezier(.2,.7,.3,1)' })
      }, true)
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', make)
    else make()
  })
}

const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2)
const mouse = { x: 720, y: 450 }

// moves the mouse along an eased path, like a hand would
async function glide(page, x, y, ms = 650) {
  const n = Math.max(8, Math.round(ms / 16))
  const x0 = mouse.x, y0 = mouse.y
  for (let i = 1; i <= n; i++) {
    const k = ease(i / n)
    await page.mouse.move(x0 + (x - x0) * k, y0 + (y - y0) * k)
    await page.waitForTimeout(16)
  }
  mouse.x = x; mouse.y = y
}

// glides to an element's centre (scrolling it into view smoothly first if needed) and clicks it
async function clickEl(page, locator, { ms = 650, pause = 180 } = {}) {
  await locator.waitFor({ state: 'visible', timeout: 15000 })
  let box = await locator.boundingBox()
  const vh = page.viewportSize().height
  if (!box || box.y < 0 || box.y + box.height > vh) {
    const y = await page.evaluate(() => scrollY)
    await scrollToY(page, y + (box ? box.y - vh * 0.45 : 0))
    box = await locator.boundingBox()
  }
  await glide(page, box.x + box.width / 2, box.y + box.height / 2, ms)
  await page.waitForTimeout(pause)
  await page.mouse.down(); await page.waitForTimeout(70); await page.mouse.up()
}

// eased scroll of the window (or of a scroll container given as a CSS selector)
async function scrollToY(page, y, ms = 900, selector = null) {
  await page.evaluate(({ y, ms, selector }) => new Promise((done) => {
    const el = selector ? document.querySelector(selector) : null
    const get = () => (el ? el.scrollTop : scrollY)
    const set = (v) => (el ? (el.scrollTop = v) : scrollTo(0, v))
    const y0 = get(), t0 = performance.now()
    const e = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2)
    const tick = (now) => {
      const u = Math.min(1, (now - t0) / ms)
      set(y0 + (y - y0) * e(u))
      u < 1 ? requestAnimationFrame(tick) : done()
    }
    requestAnimationFrame(tick)
  }), { y: Math.max(0, y), ms, selector })
}

// types like a person
async function typeIn(page, text, delay = 70) { await page.keyboard.type(text, { delay }) }

module.exports = { startCast, chromiumPath, installCursor, glide, clickEl, scrollToY, typeIn, mouse }
