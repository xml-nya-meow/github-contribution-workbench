import {execFile} from 'node:child_process'
import {mkdtemp,writeFile,unlink,rmdir} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {schema} from '../extension/core/semantic.mjs'

export function decode(log) {
  let final,usage,unsafe=false
  for (const line of log.split(/\r?\n/)) {
    if (!line.trim()) continue
    const event=JSON.parse(line)
    if (event.type==='turn.failed' || event.type==='error') throw Error('Codex turn failed')
    if (event.type==='item.started' || event.type==='item.completed') {
      const {type,text,phase}=event.item
      if (!['reasoning','agent_message'].includes(type)) unsafe=true
      if (event.type==='item.completed' && type==='agent_message' && (!phase || phase==='final_answer')) final=text
    }
    if (event.type==='turn.completed') {
      if (usage) throw Error('Unexpected second turn')
      usage=event.usage
    }
  }
  if (unsafe) throw Error('Unexpected Codex event or tool request')
  if (!final || !usage) throw Error('Incomplete Codex result')
  const tokens={}
  for (const k of ['input_tokens','cached_input_tokens','output_tokens','reasoning_output_tokens']) {
    const n=usage[k]
    if (!Number.isSafeInteger(n) || n<0) throw Error('Missing token accounting')
    tokens[k]=n
  }
  if (tokens.cached_input_tokens>tokens.input_tokens) throw Error('Invalid token accounting')
  return {result:JSON.parse(final),tokens}
}

export function options(model) {
  if (model && !/^[\w.-]{1,80}$/.test(model)) throw Error('Invalid model identifier')
  return ['exec','--ignore-user-config','--ephemeral','--skip-git-repo-check','--no-read-memories',
    '--no-subagents','--web-search','disabled','--sandbox','read-only',
    ...['shell_tool','apps','plugins','computer_use','hooks'].flatMap(f=>['--disable',f]),
    '--effort','low',...(model?['--model',model]:[]),'--json','--output-schema','schema.json','-']
}

// Only the static schema is written to disk. Source material goes to stdin.
// CLI authentication belongs to Codex. Never print its logs or environment.
export async function askCodex(prompt,{model,signal,timeout=120000,format=schema}={}) {
  const args=options(model)
  const cwd=await mkdtemp(join(tmpdir(),'contribution-read-'))
  const path=join(cwd,'schema.json')
  try {
    await writeFile(path,JSON.stringify(format),{flag:'wx'})
    const log=await new Promise((resolve,reject)=>{
      const child=execFile('codex',args,{cwd,signal,timeout,windowsHide:true,maxBuffer:2**20,encoding:'utf8'},
        (error,stdout)=>{
          if (error) {
            const reason=error.code==='ENOENT'?'Install Codex CLI on PATH':
              error.killed || signal?.aborted?'Codex cancelled or timed out':
              'Codex failed. Check CLI support, model availability, login and quota.'
            reject(Error(reason))
          } else resolve(stdout)
        })
      child.stdin.on('error',()=>{})
      child.stdin.end(prompt)
    })
    try {return decode(log)}
    catch (e) {throw Error(e instanceof SyntaxError?'Invalid Codex JSON':e.message)}
  } finally {
    await unlink(path).catch(()=>{})
    await rmdir(cwd).catch(()=>{})
  }
}
