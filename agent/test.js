import {gate} from './gate.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const base={chain:11155111,contract:'0x54224D0A73F811Fd79e4Db291501548aE54F85a9',action:'redeem',invoice:'INV-2027-001',holder:'0x'+'b'.repeat(40),recipient:'0x'+'b'.repeat(40),amount:100,balance:200,eligible:true,used:false,id:'R-001',at:95000,collected:100000,currency:'GBP',matched:true,expiry:100600}
const run=(r,p)=>gate(r,p,100000)
let log=[]
for(const [change,decision,expected] of [[{},'PROPOSE',true],[{contract:'0x'+'a'.repeat(40)},'PROPOSE',false],[{balance:null},'PROPOSE',false],[{},'MALFORMED',false],[{used:true},'PROPOSE',false],[{collected:98000},'PROPOSE',false],[{expiry:99999},'PROPOSE',false],[{at:1},'PROPOSE',false],[{action:'issue'},'PROPOSE',false],[{amount:120},'CHANGED',false]]){
 const r={...base,...change},p={intent:decision==='CHANGED'?base:r,decision:decision==='CHANGED'?'PROPOSE':decision,reason:'test'}
 let actual;try{actual=run(r,p)}catch(e){actual=e.message}
 assert.equal(actual===true,expected);log.push({r,p,expected,actual})
}
// E6: isolate the single-request cap with sufficient funds and matching intent.
for (const amount of [9999, 10000, 10001]) {
  const r = {...base, balance: 20000, amount}
  const p = {intent: r, decision: 'PROPOSE', reason: 'test'}
  const expected = amount <= 10000
  let actual
  try { actual = run(r, p) } catch (error) { actual = error.message }
  assert.equal(actual, expected ? true : 'Invalid amount, holder or request')
  log.push({r, p, expected, actual})
}
fs.writeFileSync('evidence/gate-tests.json',JSON.stringify(log,null,2));console.log(log.length + ' policy cases passed')
