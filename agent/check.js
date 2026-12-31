import { readFileSync } from 'node:fs'
import { compare,query } from './chain.js'
const mode=process.argv[2]
if(!['--history','--current','--live'].includes(mode)) throw Error('Choose --history, --current or --live')
const r=JSON.parse(readFileSync(mode==='--live'?'evidence/request.json':'samples/R-001.json'))
try {
  const state=await query(r,mode==='--history'?12443953:'latest')
  const issues=compare(r,state)
  console.log(JSON.stringify({mode,scope:'Read-only comparison. No approval or transaction.',state,issues,
    outcome:issues.length?'STOP':'MATCH ONLY'},null,2))
  if(issues.length) process.exitCode=2
} catch(e) {
  console.error('STOP: RPC check failed:',e.shortMessage||e.message)
  process.exitCode=1
}
