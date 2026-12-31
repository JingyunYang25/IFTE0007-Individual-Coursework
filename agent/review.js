import fs from 'node:fs'

const [action,reason]=process.argv.slice(2),read=f=>JSON.parse(fs.readFileSync('evidence/'+f+'.json'))
const readonly = ['inspect','proposal','result'].includes(action)
const file = action === 'inspect' ? 'request' : action
const sample = process.argv.slice(3).includes('--sample') || (readonly && !fs.existsSync('evidence/request.json'))
if (sample && !readonly) throw Error('Samples are read-only')
if (readonly) {
  if (sample) {
    const {approval, result} = read('sepolia-redemption')
    const request = JSON.parse(fs.readFileSync('samples/R-001.json','utf8'))
    if (JSON.stringify(request) !== JSON.stringify(approval.intent.proposal.intent))
      throw Error('Sample differs from recorded intent')
    console.error('Historical R-001 sample only. No live request, decision or signature.')
    console.log(JSON.stringify({request, proposal:approval.intent.proposal, result}[file],null,2))
  } else {
    if (!fs.existsSync('evidence/'+file+'.json')) throw Error('No live '+file+' yet')
    const item = read(file)
    const intent = file === 'result' ? (item.intent?.proposal?.intent ?? item.p?.intent ?? item.intent) : item.intent
    if (file !== 'request' && JSON.stringify(intent) !== JSON.stringify(read('request')))
      throw Error('No matching '+file+' for this request')
    console.log(JSON.stringify(item,null,2))
  }
} else {
 if (!fs.existsSync('evidence/request.json')) throw Error('Submit a live request in Receiva first')
 const r=read('request')
 if(!['PROPOSE','STOP'].includes(action)||!reason)throw Error('Provide decision and reason')
 const p={intent:r,decision:action,reason}
 if(action==='PROPOSE'){
   try {
     const {checkProposal}=await import('./chain.js')
     p.chainCheck=await checkProposal(r,p)
   } catch (e) {
     p.decision='STOP'
     p.reason='Independent check failed: '+(e.shortMessage||e.message)
     process.exitCode=2
   }
 }
 if(JSON.stringify(r)!==JSON.stringify(read('request')))throw Error('Request changed during review')
 fs.writeFileSync('evidence/proposal-'+Date.now()+'.json',JSON.stringify(p,null,2));fs.writeFileSync('evidence/proposal.json',JSON.stringify(p,null,2));console.log(p)
}
