import solc from 'solc'
import fs from 'node:fs'
import ganache from 'ganache'
import {BrowserProvider,ContractFactory,id} from 'ethers'
import assert from 'node:assert/strict'
const source=fs.readFileSync('contracts/ReceivaToken.sol','utf8')
const out=JSON.parse(solc.compile(JSON.stringify({language:'Solidity',sources:{'ReceivaToken.sol':{content:source}},settings:{evmVersion:'shanghai',optimizer:{enabled:true,runs:200},outputSelection:{'*':{'*':['abi','evm.bytecode.object']}}}}),{import:p=>({contents:fs.readFileSync('node_modules/'+p.replace('contracts@5.4.0','contracts'),'utf8')})}))
if(!out.contracts)throw Error(JSON.stringify(out.errors))
const {abi,evm}=out.contracts['ReceivaToken.sol'].ReceivaToken
fs.writeFileSync('contracts/ABI.json',JSON.stringify(abi,null,2))
const chain=ganache.provider({logging:{quiet:true},chain:{chainId:1337}})
const p=new BrowserProvider(chain,undefined,{cacheTimeout:-1});p.pollingInterval=60
const a=await p.getSigner(),b=await p.getSigner(1)
const c=await new ContractFactory(abi,evm.bytecode.object,a).deploy(0)
await c.waitForDeployment()
let log=[],h=c.connect(b),req=id('R1'),proof=id('mock'),t=(await p.getBlock('latest')).timestamp
const state=async()=>[await c.totalSupply(),await c.balanceOf(a),await c.balanceOf(b),await c.used(req),await c.observed()].map(String)
async function ok(name,f){let before=await state(),receipt=await(await f()).wait();assert.equal(receipt.status,1);log.push({name,before,receipt,after:await state()})}
async function no(name,f,expected){let before=await state(),actual;try{await f()}catch(e){actual=e.reason}
assert.equal(actual,expected,name);let after=await state();assert.deepEqual(after,before);log.push({name,before,expected,actual,after})}
await no('nonissuer',()=>h.issue.staticCall(b,1),'issuer only')
await ok('issue',()=>c.issue(a,100000))
await no('cap +1',()=>c.issue.staticCall(a,1),'issue closed or cap')
await no('unqualified',()=>c.transfer.staticCall(b,10000),'ineligible')
await ok('qualify',()=>c.qualify(b,true))
await ok('transfer',()=>c.transfer(b,10000))
await no('GBP 98000',()=>c.attest.staticCall(proof,t,98000),'shortfall')
await no('old',()=>c.attest.staticCall(proof,t-86401,100000),'invalid time')
await ok('collection',()=>c.attest(proof,t,100000))
const call=(n,d=proof,x=t+600)=>h.redeem.staticCall(req,n,d,x)
await no('10001',()=>call(10001),'limit')
await no('changed proof',()=>call(1,id('other')),'evidence')
await no('expired',()=>call(1,proof,t-1),'expiry')
await ok('redeem',()=>h.redeem(req,10000,proof,t+600))
await no('replay',()=>call(10000),'duplicate or empty')
assert.equal(await c.totalSupply(),90000n);assert.equal(await c.balanceOf(b),0n)
fs.writeFileSync('evidence/local.json',JSON.stringify({chain:1337,contract:c.target,deployment:await c.deploymentTransaction().wait(),log},null,2))
console.log(log.length,'local cases passed');await chain.disconnect()
