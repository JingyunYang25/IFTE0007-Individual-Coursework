// Offline verification of saved evidence. No RPC, wallet or model calls.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Interface,id,ZeroAddress,getAddress} from 'ethers'
import {gate} from './agent/gate.js'
const json=f=>JSON.parse(readFileSync(f+'.json'))
const abi=new Interface(json('contracts/ABI'))
const read=name=>json('evidence/sepolia-'+name)
const d=read('deployment'), target=getAddress(d.contract)
const investor=read('qualification').event.holder
const expected=[
 ['issuance','issue',[d.from,100000],'Transfer',[ZeroAddress,d.from,100000n]],
 ['qualification','qualify',[investor,true],'Eligibility',[investor,true]],
 ['transfer','transfer',[investor,10000],'Transfer',[d.from,investor,10000n]]
]
const collection=read('collection').result.intent.preflight.statement
const digest=id(JSON.stringify(collection))
const {approval,result}=read('redemption')
const p=result.intent.proposal,r=p.intent
assert.equal(gate(r,p,approval.at),true)
assert.equal(r.digest,digest)
assert.equal(r.holder,investor)
assert.equal(r.amount,10000)
assert.equal(r.id,'R-001')
expected.push(['collection','attest',[digest,collection.at,100000],'Collection',[digest,BigInt(collection.at)]],
 ['redemption','redeem',[id(r.id),r.amount,digest,r.expiry],'PayableRecorded',[id(r.id),investor,10000n,digest]])
let prev=d.blockNumber
for(const [name,fn,args,event,values] of expected){
 const {result:x,approval:a}=read(name),tx=x.receipt
 assert.deepEqual(x.intent,a.intent)
 assert.equal(x.intent.chain,11155111)
 assert.equal(x.intent.contract,target)
 assert.equal(x.intent.fn,fn)
 assert.deepEqual(x.intent.args,args)
 assert.equal(tx.from,fn==='redeem'?investor:d.from)
 assert.equal(x.intent.signer,tx.from)
 assert.equal(tx.status,1)
 assert.equal(x.hash,tx.hash)
 assert.ok(tx.blockNumber>prev)
 prev=tx.blockNumber
 const logs=tx.logs.filter(l=>l.address===target).map(l=>abi.parseLog(l))
 assert.deepEqual([...logs.find(l=>l.name===event).args],values)
 if(fn==='redeem')assert.deepEqual([...logs.find(l=>l.name==='Transfer').args],[investor,ZeroAddress,10000n])
 console.log('PASS',fn,tx.blockNumber,x.hash)
}
assert.deepEqual(result.before,{supply:100000,balance:10000,issued:100000})
assert.deepEqual(result.after,{supply:90000,balance:0,issued:100000})
const dup=read('replay-rejection')
assert.equal(dup.intent.id,r.id)
assert.equal(dup.intent.used,true)
assert.equal(dup.intent.balance,0)
assert.match(dup.rejected,/Duplicate/)
const denied=json('evidence/R-9001-rejection')
assert.equal(denied.p.decision,'STOP')
assert.ok(denied.p.intent.amount>denied.p.intent.balance)
console.log('PASS R-9001 stopped and R-001 duplicate blocked before signing')
assert.equal(collection.collected,result.after.supply+r.amount)
console.log('Simulated GBP 100000 = 90000 outstanding face + 10000 unpaid payable. No bank payout evidenced.')
