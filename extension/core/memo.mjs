import {restore} from './transcript.mjs'

const pin=value=>typeof value==='string' && /^[a-f0-9]{40}$/.test(value)
function identity({target,scope,profile,project,work}) {
  if (profile.verified!==true || profile.complete!==true || !pin(profile.rev) ||
      !project.branch || (profile.ownerRev!=null && !pin(profile.ownerRev))) return
  const {kind,repo,number}=target
  if (kind==='pull' && (!work?.base?.ref || work.base.sha!==profile.rev)) return
  if (kind==='issue' && (work?.number!==number || work.kind!=='issue')) return
  return JSON.stringify([repo,scope,project.branch,profile.rev,profile.ownerRev,kind,
    kind==='pull'?[number,work.base.ref]:null])
}

// Private to a single open panel or batch. Only static readings enter this
// map. The full source digest also covers omitted passages and introductions.
export function policyMemo() {
  const rows=new Map()
  function remember(snapshot,record) {
    const key=identity(snapshot)
    if (!key || !record?.saved?.findings?.length) return false
    const address=JSON.stringify([key,record.mode,record.initial])
    rows.delete(address)
    if (rows.size>=8) rows.delete(rows.keys().next().value)
    rows.set(address,{key,record:structuredClone(record),from:snapshot.target.number})
    return true
  }
  function find(snapshot,reader) {
    const key=identity(snapshot)
    if (!key) return
    // Even a matching SHA cannot stand in for matching delivered passages.
    // Partly rejected answers stay on the original page.
    for (const row of [...rows.values()].reverse()) {
      if (row.key!==key || row.record.rejected && row.from!==snapshot.target.number) continue
      if (reader && (row.record.mode!==reader.mode || row.record.initial!==reader.start.snapshot)) continue
      return structuredClone({record:row.record,from:row.from})
    }
  }
  async function reuse(snapshot,reader) {
    const row=find(snapshot,reader)
    if (row) return {...await restore(reader,row.record),from:row.from,rejected:row.record.rejected}
  }
  return {remember,preferred:snapshot=>find(snapshot)?.record.mode,match:find,reuse}
}
