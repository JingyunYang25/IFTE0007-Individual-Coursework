import {BrowserProvider,Contract,id,getAddress} from './ethers.js'
import {gate} from './gate.js'
const $=x=>document.getElementById(x), val=x=>$(x).value.trim(),now=()=>Math.floor(Date.now()/1000)
const abi=await fetch('/abi').then(x=>x.json())
let provider,signer,holder,c,r,p,at,busy=false
const check=(ok,m)=>{if(!ok)throw Error(m)}
const save=async(k,v)=>check((await fetch('/'+k,{method:'POST',body:JSON.stringify(v,(_,x)=>typeof x==='bigint'?String(x):x)})).ok,'Evidence write failed')
function log(m,hash){
 $('status').textContent=m
 let el=document.createElement('p');el.textContent=m+' '
 if(hash){let a=document.createElement('a');a.href='https://sepolia.etherscan.io/tx/'+hash;a.textContent='Transaction ↗';a.target='_blank';el.append(a)}
 $('history').prepend(el)
}
function on(k,f){$(k).onclick=async()=>{
 if(busy)return
 busy=true
 try{if(!['load','connect'].includes(k))check(c&&c.target===getAddress(val('address')),'Load the contract first')
 await f()}catch(e){log(e.reason||e.shortMessage||e.message)}finally{busy=false}
}}
window.ethereum?.on('accountsChanged',()=>location.reload())
window.ethereum?.on('chainChanged',()=>location.reload())
$('address').value=localStorage.rcvAddress||''
async function connect(){
 check(window.ethereum,'Open this page in Chrome with MetaMask enabled.')
 provider=new BrowserProvider(window.ethereum)
 check((await provider.getNetwork()).chainId===11155111n,'Switch MetaMask to Sepolia.')
 signer=await provider.getSigner();holder=signer.address
 $('connect').textContent=holder.slice(0,6)+'…'+holder.slice(-4)
 log('Sepolia connected · '+holder)
}
on('connect',connect)
async function refresh(){
 const [s,b,i]=await Promise.all([c.totalSupply(),c.balanceOf(holder),c.issued()])
 $('supply').textContent=s.toLocaleString();$('balance').textContent=b.toLocaleString();$('due').textContent='£'+(i-s).toLocaleString()
 return {supply:Number(s),balance:Number(b),issued:Number(i)}
}
async function chainTime(){
 const block=await provider.getBlock('latest')
 check(block && Math.abs(now()-block.timestamp)<=120,'Chain clock differs by over two minutes. Check RPC and system clock.')
 return block.timestamp
}
function stamp(t){at=t;$('time').value=new Date(t*1000).toISOString().slice(0,19)}
const bank=()=>({invoice:'INV-2027-001',currency:'GBP',collected:Number(val('paid')),at,note:val('note')})
const digest=()=>id(JSON.stringify(bank()))
async function sync(){
 const proof=await c.evidence(),t=Number(await c.observed())
 if(t){stamp(t);const data=JSON.parse(localStorage[proof]||'null');if(data){$('paid').value=data.collected;$('note').value=data.note}}
 else stamp(now())
 $('proof').textContent=t?'Collection recorded · '+(proof===digest()?'Statement matches':'Digest mismatch'):'Awaiting issuer attestation'
 await refresh()
}
on('load',async()=>{
 if(!holder)await connect()
 c=null;const a=getAddress(val('address')),token=new Contract(a,abi,signer)
 check(await token.symbol()==='RCV'&&await token.FACE()===100000n,'Unexpected token')
 c=token;localStorage.rcvAddress=a;await sync()
 log('Loaded '+a+' · '+((await c.issuer())===holder?'Issuer':'Investor'))
})
on('sync',sync)
async function send(fn,args,proposal=null){
 const before=await refresh()
 const intent={chain:11155111,contract:c.target,signer:holder,fn,args,proposal}
 if(fn==='attest' && val('investor')){
   const investor=getAddress(val('investor'))
   const [balance,eligible,block]=await Promise.all([c.balanceOf(investor),c.eligible(investor),provider.getBlock('latest')])
   const record={contract:c.target,investor,balance:String(balance),eligible,block:block.number,blockTime:block.timestamp,localTime:now(),statement:bank()}
   intent.preflight=record
   log('Investor '+investor+' · '+balance+' RCV · eligible '+eligible)
 }
 await c[fn].staticCall(...args)
 $('intent').textContent=JSON.stringify(intent,null,2)
 const modal=$('confirm');modal.returnValue='';modal.showModal()
 await new Promise(resolve=>modal.onclose=resolve)
 check(modal.returnValue==='approve','Cancelled. No transaction submitted.')
 if(proposal)gate(await snapshot(r.expiry),proposal,now())
 await save('approval',{intent,at:now(),stage:'UI consent only'})
 const tx=await c[fn](...args);log('Pending confirmation',tx.hash)
 const receipt=await tx.wait(),after=await refresh()
 await save('result',{intent,before,after,receipt,hash:tx.hash})
 log(fn+' confirmed · supply '+before.supply+' → '+after.supply+' · wallet '+before.balance+' → '+after.balance+(proposal?' · £'+r.amount+' payable, cash pending':''),tx.hash)
}
on('issue',()=>send('issue',[holder,100000]))
on('qualify',()=>send('qualify',[getAddress(val('investor')),true]))
on('transfer',()=>send('transfer',[getAddress(val('investor')),10000]))
on('attest',async()=>{
 stamp(await chainTime());check(bank().collected===100000&&bank().note,'Full collection and reference required')
 localStorage[digest()]=JSON.stringify(bank())
 await send('attest',[digest(),at,bank().collected]);await sync()
})
async function snapshot(expiry){
 return {...bank(),chain:Number((await provider.getNetwork()).chainId),contract:c.target,action:'redeem',holder,recipient:holder,id:val('rid'),amount:Number(val('amount')),balance:Number(await c.balanceOf(holder)),eligible:await c.eligible(holder),used:await c.used(id(val('rid'))),digest:digest(),matched:digest()===await c.evidence(),expiry}
}
on('request',async()=>{
 $('redeem').disabled=true;p=null;r=await snapshot((await chainTime())+900)
 if(r.used){
   const reason='Duplicate request '+r.id+' · already redeemed. No transaction sent.'
   await save('result',{rejected:reason,intent:r})
   $('decision').textContent=reason;log(reason);return
 }
 await save('request',r)
 $('decision').textContent='Pending Codex review · '+r.id
 log('Request saved. Run the supervised Codex review, then read the decision.')
})
on('review',async()=>{
 $('redeem').disabled=true;check(r,'Submit a request first')
 const res=await fetch('/proposal');check(res.ok,'Waiting for Codex')
 p=await res.json();check(JSON.stringify(p.intent)===JSON.stringify(r),'No decision for this request yet')
 $('decision').textContent=p.decision+' · '+p.reason
 try{gate(await snapshot(r.expiry),p,now())}catch(e){await save('result',{rejected:e.message,p});throw e}
 $('redeem').disabled=false;log('Policy passed · holder signature required')
})
on('redeem',async()=>{
 try{gate(await snapshot(r.expiry),p,now())}catch(e){await save('result',{rejected:e.message,p});throw e}
 await send('redeem',[id(r.id),r.amount,r.digest,r.expiry],p)
 $('redeem').disabled=true
})
