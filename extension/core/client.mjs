const api = 'https://api.github.com/'
const raw = 'https://raw.githubusercontent.com/'
const capacity = 80
export function publicClient({fetcher=fetch,cache=new Map(),signal}={}) {
  const metrics = {api:0,search:0,raw:0,reused:0,remaining:{}}
  const pending = new Map()
  async function read(path, {file=false,immutable=false,optional=false}={}) {
    signal?.throwIfAborted()
    const url = (file ? raw : api)+path
    const kind = file ? 'raw' : path.startsWith('search/') ? 'search' : 'api'
    if (immutable && cache.has(url)) {
      metrics.reused++
      return cache.get(url)
    }
    if (pending.has(url)) return pending.get(url)
    async function send() {
      if (metrics.remaining[kind]===0) throw new Error('GitHub '+kind+' 额度已用完')
      metrics[kind]++
      const timeout = AbortSignal.timeout(15000)
      const response = await fetcher(url, {
        method:'GET', credentials:'omit', redirect:'error', cache:'no-store',
        referrerPolicy:'no-referrer', signal:signal ? AbortSignal.any([signal,timeout]) : timeout,
        headers:file ? {} : {Accept:'application/vnd.github+json'}
      })
      if (response.headers.has('x-ratelimit-remaining')) {
        const n = Number(response.headers.get('x-ratelimit-remaining'))
        metrics.remaining[kind] = Math.min(metrics.remaining[kind] ?? Infinity,n)
      }
      if (response.status===404 && optional) return null
      if (response.status===403 || response.status===429) {
        const reset = Number(response.headers.get('x-ratelimit-reset'))
        throw new Error('GitHub 拒绝访问或限流 '+response.status+(reset ? ' · 额度重置 '+new Date(reset*1000).toLocaleTimeString() : ''))
      }
      if (!response.ok) throw new Error(response.status===404 ? '404 · 未找到公开数据' : 'GitHub HTTP '+response.status)
      const limit = file ? 256*1024 : 4*1024*1024
      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let bytes=0, body=''
      while (true) {
        const chunk = await reader.read()
        if (chunk.done) break
        bytes+=chunk.value.length
        if (bytes>limit) {
          await reader.cancel()
          throw new Error('超过单次读取上限')
        }
        body+=decoder.decode(chunk.value,{stream:true})
      }
      body+=decoder.decode()
      const value = file ? body : JSON.parse(body)
      if (immutable) {
        if (cache.size>=capacity) cache.delete(cache.keys().next().value)
        cache.set(url,value)
      }
      return value
    }
    pending.set(url,send())
    try { return await pending.get(url) } finally { pending.delete(url) }
  }
  const gaps=[]
  async function check(name, fn, fallback=null) {
    try { return await fn() }
    catch (error) {
      signal?.throwIfAborted()
      gaps.push(name+' · '+(error.name==='TimeoutError' ? '请求超时' : error.message))
      return fallback
    }
  }
  return {read,check,metrics,gaps}
}
