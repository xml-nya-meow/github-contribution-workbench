import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {distribute} from './grading.mjs'

// Preflight *all* existing files before requesting another review. An
// invalid response must be reported, never regenerated as a missing one.
export async function pendingReviews(folder,items) {
  const pending=[]
  for (const {i,packet} of items) {
    let raw
    try {
      raw=await readFile(resolve(folder,i+'.json'),'utf8')
    } catch (err) {
      if (err.code!=='ENOENT') throw err
      pending.push(i)
      continue
    }
    distribute(packet,JSON.parse(raw))
  }
  return pending
}
