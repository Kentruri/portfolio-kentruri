// Placeholder data for the START Campus recordings: every API answer passes through the anonymizer
// (names, emails, photos and what members wrote become placeholders), every picture that is not one of
// the app's own static files becomes a neutral gradient, and realtime and tracking hosts are blocked.
const fs = require('fs')
const path = require('path')
const { createAnonymizer } = require('./anonymize-base.js')
const PLACEHOLDERS = [0, 1, 2, 3].map((i) => fs.readFileSync(path.join(__dirname, `placeholder-${i}.png`)))
const pick = (u) => PLACEHOLDERS[[...u].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % PLACEHOLDERS.length]
const BLOCK = /pusher|sockjs|hotjar|google-analytics|googletagmanager|clarity\.ms|sentry|segment|mixpanel|intercom/i

async function installAnon(ctx, { appOrigin, keepIds = [] }) {
  const state = { anon: createAnonymizer({ keepIds }), apiOrigins: new Set(), log: [] }
  await ctx.route('**/*', async (route) => {
    const req = route.request()
    let url
    try { url = new URL(req.url()) } catch { return route.continue() }
    if (url.protocol === 'data:' || url.protocol === 'blob:') return route.continue()
    const type = req.resourceType()
    if (BLOCK.test(url.hostname)) return route.abort()
    if (type === 'image' || type === 'media') {
      if (url.origin === appOrigin) return route.continue()
      return route.fulfill({ status: 200, contentType: 'image/png', body: pick(req.url()) })
    }
    if ((type === 'fetch' || type === 'xhr') && url.origin !== appOrigin) {
      state.apiOrigins.add(url.origin)
      let res
      try { res = await route.fetch() } catch (e) { return route.abort() }
      const headers = { ...res.headers() }
      delete headers['content-length']; delete headers['content-encoding']
      const ct = headers['content-type'] || ''
      if (!ct.includes('json')) {
        // a picture or file fetched by script is replaced too
        if (/^(image|video|audio)\//.test(ct)) return route.fulfill({ status: 200, contentType: 'image/png', body: pick(req.url()), headers: { 'access-control-allow-origin': headers['access-control-allow-origin'] || '*' } })
        return route.fulfill({ response: res, headers })
      }
      let json
      try { json = await res.json() } catch { return route.fulfill({ response: res, headers }) }
      const out = state.anon.anonymize(json, { status: res.status() })
      state.log.push(req.method() + ' ' + url.pathname)
      return route.fulfill({ response: res, headers, body: JSON.stringify(out) })
    }
    return route.continue()
  })
  return state
}

module.exports = { installAnon, createAnonymizer }
