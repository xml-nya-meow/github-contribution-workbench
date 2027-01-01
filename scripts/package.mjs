import {readFileSync,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'

const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
if (git('status','--porcelain')) throw Error('Package a clean checkout')
const {version}=JSON.parse(readFileSync('extension/manifest.json','utf8'))
if (version!==JSON.parse(readFileSync('package.json','utf8')).version) throw Error('Version mismatch')
mkdirSync('dist',{recursive:true})
const output='dist/github-contribution-workbench-'+version+'.zip'
git('archive','--format=zip','-o',output,'HEAD')
console.log(output,git('rev-parse','HEAD'))
console.log('SHA-256',createHash('sha256').update(readFileSync(output)).digest('hex'))
