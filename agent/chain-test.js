import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {compare,checkProposal} from './chain.js'
const load=f=>JSON.parse(readFileSync(f))
const r=load('samples/R-001.json'), p={decision:'PROPOSE',intent:r,reason:'fixture'}
const pre=load('evidence/chain-before.json'), post=load('evidence/chain-current.json')
const time=()=>pre.state.timestamp
assert.equal(pre.state.block,12443953)
assert.deepEqual(compare(r,pre.state),[])
assert.deepEqual(compare(r,post.state),post.issues)
assert.ok(post.state.used && post.state.balance==='0')
assert.equal(await checkProposal(r,p,async()=>pre.state,time),pre.state)
const changes=[{chain:1},{contract:r.holder},{holder:r.contract},{id:'R-002'},{balance:'9999'},{eligible:false},{used:true},{observed:'0'},{digest:'0x00'},{timestamp:r.expiry+1}]
for(const change of changes)await assert.rejects(checkProposal(r,p,async()=>({...pre.state,...change}),time))
assert.ok(compare({...r,note:'Changed note'},pre.state).includes('statement digest'))
await assert.rejects(checkProposal(r,p,async()=>{throw Error('RPC offline')},time),/RPC offline/)
let tick=0
await assert.rejects(checkProposal(r,p,async()=>pre.state,()=>tick++?r.expiry+1:time()),/Expired/)
console.log('PASS historical match, current rejection, 10 state changes, altered note, RPC outage and expiry during review')
