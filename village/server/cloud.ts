// Only import this file from the Edge Function entry point. Invitations go in
// the first WebSocket frame. Nothing in the browser can submit a replacement save.
import { timingSafeEqual } from 'node:crypto'
import { Buffer } from 'node:buffer'
import { createClient, type RealtimeChannel, type SupabaseClient } from 'npm:@supabase/supabase-js@2'
import { session } from './session.js'

const origins = new Set([
  'https://whatupwilly.github.io',
  'http://localhost:8371',
  'http://127.0.0.1:8371'
])
const url = Deno.env.get('SUPABASE_URL') || ''
const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''
const jules = Deno.env.get('VILLAGE_JULES') || ''
const nora = Deno.env.get('VILLAGE_NORA') || ''
const secret = Deno.env.get('VILLAGE_TOPIC') || ''
const token = /^[0-9a-f]{48}$/
const configured = /^https:\/\/[a-z0-9]{20}\.supabase\.co\/?$/.test(url) && service.length > 0 &&
  token.test(jules) && token.test(nora) && /^[0-9a-f]{48,64}$/.test(secret) &&
  new Set([jules, nora, secret]).size === 3
const encoder = new TextEncoder()

function authenticate(value: unknown) {
  if (!configured || typeof value !== 'string' || !token.test(value)) return null
  const bytes = encoder.encode(value)
  const isJules = timingSafeEqual(bytes, encoder.encode(jules))
  const isNora = timingSafeEqual(bytes, encoder.encode(nora))
  return isJules ? 'jules' : isNora ? 'nora' : null
}

// One random deployment secret, separate from both invitations. Even if the
// project has permissive Realtime policies for another app, observers cannot
// read or manufacture game packets. Never put this key in the topic name.
async function relayKeys() {
  const hash = (purpose: string) => crypto.subtle.digest('SHA-256', encoder.encode(purpose + secret))
  const topic = 'sv-' + Buffer.from(await hash('village/topic/')).toString('hex')
  const key = await crypto.subtle.importKey('raw', await hash('village/messages/'),
    'AES-GCM', false, ['encrypt', 'decrypt'])
  return { topic, key }
}
async function seal(key: CryptoKey, event: unknown) {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const bytes = encoder.encode(JSON.stringify([Date.now(), event]))
  const body = await crypto.subtle.encrypt({name: 'AES-GCM', iv}, key, bytes)
  return { iv: Buffer.from(iv).toString('base64'), body: Buffer.from(body).toString('base64') }
}
async function unseal(key: CryptoKey, payload: {iv: string, body: string}) {
  if (typeof payload?.body !== 'string' || payload.body.length > 245760 ||
      typeof payload.iv !== 'string' || payload.iv.length !== 16) return null
  const iv = new Uint8Array(Buffer.from(payload.iv, 'base64'))
  if (iv.byteLength !== 12) return null
  const bytes = new Uint8Array(Buffer.from(payload.body, 'base64'))
  const plain = await crypto.subtle.decrypt({name: 'AES-GCM', iv}, key, bytes)
  const [when, event] = JSON.parse(new TextDecoder().decode(plain))
  return Math.abs(Date.now() - when) < 30000 ? event : null
}

function attach(socket: WebSocket) {
  // Separate clients allow two sockets in the same isolate to subscribe to
  // the same topic independently. Allocate only after checking an invitation.
  let client: SupabaseClient
  let channel: RealtimeChannel
  let key: CryptoKey
  let incoming = Promise.resolve()
  let outgoing = Promise.resolve()
  let joined = false
  let released = false

  function close(code: number) {
    if (socket.readyState === WebSocket.OPEN) socket.close(code)
  }
  function release() {
    if (released) return
    released = true
    // session.end() queues the departure before calling release().
    void outgoing.then(() => client.removeChannel(channel)).catch(() => {})
  }
  async function subscribe(tell: (message: unknown) => void) {
    client = createClient(url, service, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
    })
    const keys = await relayKeys()
    key = keys.key
    await client.realtime.setAuth(service)
    channel = client.channel(keys.topic, {
      config: { private: true, broadcast: { self: false, ack: false } }
    })
    channel.on('broadcast', { event: 'v1' }, ({payload}) => {
      incoming = incoming.then(async () => {
        const data = await unseal(key, payload)
        if (data && !released) tell(data)
      }).catch(() => {}) // Ignore unverifiable messages. No sensitive logging.
    })
    try {
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(reject, 9000)
        channel.subscribe(status => {
          clearTimeout(timer)
          if (released) return
          if (status === 'SUBSCRIBED') {
            joined = true
            resolve()
          } else {
            joined = false
            reject()
            close(4010) // Reconnect and reload authoritative state.
          }
        })
      })
      return release
    } catch {
      release()
      throw Error('Relay unavailable')
    }
  }

  const connection = session({
    authenticate, subscribe, close,
    send(raw: string) {
      if (socket.bufferedAmount > 524288) return close(4010)
      if (socket.readyState === WebSocket.OPEN) socket.send(raw)
    },
    publish(event: unknown) {
      if (!joined || released) return
      outgoing = outgoing.then(async () => {
        const payload = await seal(key, event)
        const result = await channel.send({type: 'broadcast', event: 'v1', payload})
        if (result !== 'ok') close(4010)
      }).catch(() => close(4010))
    },
    async read() {
      const { data, error } = await client.rpc('sister_village_read')
      if (error || (data !== null && !Number.isSafeInteger(data?.version))) throw Error('Read failed')
      return data
    },
    async write(expected: number, next: unknown) {
      const { data, error } = await client.rpc('sister_village_cas', {
        expected_version: expected, next_save: next
      })
      if (error || typeof data !== 'boolean') throw Error('Save failed')
      return data
    }
  })
  socket.onmessage = e => { void connection.message(e.data) }
  socket.onerror = () => close(4010)
  socket.onclose = () => connection.end()
}

Deno.serve((request: Request) => {
  if (!configured) return new Response(null, {status: 503})
  if (!origins.has(request.headers.get('origin') || '')) return new Response(null, {status: 403})
  if (request.method !== 'GET' || request.headers.get('upgrade')?.toLowerCase() !== 'websocket') {
    return new Response(null, {status: 400})
  }
  try {
    const {socket, response} = Deno.upgradeWebSocket(request)
    attach(socket)
    return response
  } catch {
    return new Response(null, {status: 400})
  }
})
