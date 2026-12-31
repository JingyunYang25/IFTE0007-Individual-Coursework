import { Contract, JsonRpcProvider, id, getAddress } from 'ethers'
import { readFileSync } from 'node:fs'
import { gate } from './gate.js'

const target = '0x54224D0A73F811Fd79e4Db291501548aE54F85a9'
const abi = JSON.parse(readFileSync(new URL('../contracts/ABI.json', import.meta.url)))
export function compare(r, state) {
  const {invoice,currency,collected,at,note} = r
  const digest = id(JSON.stringify({invoice,currency,collected,at,note}))
  const issues = []
  if (state.chain !== 11155111 || r.chain !== state.chain || r.contract !== target || state.contract !== target) issues.push('network or contract')
  if (r.holder !== state.holder || r.id !== state.id) issues.push('holder or request')
  if (state.balance !== String(r.balance)) issues.push('balance')
  if (!state.eligible || r.eligible !== state.eligible) issues.push('eligibility')
  if (state.used || r.used !== state.used) issues.push('request already used or inconsistent')
  if (state.observed !== String(at)) issues.push('observation time')
  if (typeof note !== 'string' || !note.trim() || digest !== r.digest || digest !== state.digest) issues.push('statement digest')
  try { gate(r,{intent:r,decision:'PROPOSE',reason:'structural check only'},state.timestamp) }
  catch(e) { issues.push(e.message) }
  return issues
}
export async function query(r,blockTag='latest') {
  if (r.chain !== 11155111 || r.contract !== target || !/^0x[0-9a-fA-F]{40}$/.test(r.holder) || !/^R-[0-9]{1,12}$/.test(r.id)) throw Error('Invalid request target')
  const holder=getAddress(r.holder)
  const provider=new JsonRpcProvider('https://ethereum-sepolia-rpc.publicnode.com',11155111,{staticNetwork:true,cacheTimeout:-1})
  try {
    const chain=Number(await provider.send('eth_chainId',[]))
    if(chain!==11155111) throw Error('Not Sepolia')
    const b=await provider.getBlock(blockTag)
    if(!b || (blockTag==='latest' && Math.abs(Date.now()/1000-b.timestamp)>120)) throw Error('Missing or stale block')
    const c=new Contract(target,abi,provider), opts={blockTag:b.number}
    const [balance,eligible,used,observed,digest]=await Promise.all([
      c.balanceOf(holder,opts),c.eligible(holder,opts),c.used(id(r.id),opts),c.observed(opts),c.evidence(opts)])
    if ((await provider.getBlock(b.number))?.hash!==b.hash) throw Error('Block changed during review')
    return {chain,contract:target,block:b.number,hash:b.hash,timestamp:b.timestamp,holder,id:r.id,
      balance:String(balance),eligible,used,observed:String(observed),digest}
  } finally {provider.destroy()}
}

export async function checkProposal(r,p,read=query,clock=()=>Math.floor(Date.now()/1000)) {
  gate(r,p,clock())
  const state=await read(r)
  const issues=compare(r,state)
  if(issues.length) throw Error(issues.join(', '))
  gate(r,p,clock())
  return state
}
