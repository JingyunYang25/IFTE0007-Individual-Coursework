// Offline checks, including a counterfactual proposal. No signing or broadcast.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {id} from 'ethers'
import {gate} from './agent/gate.js'
const load=file=>JSON.parse(readFileSync(file,'utf8'))
const r=load('deployment-receipt.json').result,d=load('evidence/sepolia-deployment.json')
assert.equal(r.status,'0x1')
assert.equal(r.to,null)
assert.equal(r.contractAddress.toLowerCase(),d.contract.toLowerCase())
assert.equal(r.from.toLowerCase(),d.from.toLowerCase())
assert.equal(r.transactionHash,d.transactionHash)
assert.equal(Number(r.blockNumber),d.blockNumber)
console.log('PASS creation receipt matches deployment summary at block',d.blockNumber)
const review=load('semantic-review.json'), intent=JSON.parse(review.inspect.stdout)
const {invoice,currency,collected,at,note}=intent
assert.equal(id(JSON.stringify({invoice,currency,collected,at,note})),intent.digest)
assert.equal(intent.id,'R-9002')
const time=intent.expiry-900
const control={intent,decision:'PROPOSE',reason:'Counterfactual control only'}
assert.equal(gate(intent,control,time),true)
console.log('PASS hypothetical PROPOSE clears structural checks at',time)
assert.deepEqual(review.proposal.intent,intent)
assert.equal(review.proposal.decision,'STOP')
assert.throws(()=>gate(intent,review.proposal,time),/No valid proposal/)
console.log('PASS recorded STOP blocks signing path for',intent.id)
