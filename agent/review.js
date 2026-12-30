import fs from 'node:fs'
import {gate} from './gate.js'
const [action,reason]=process.argv.slice(2),read=f=>JSON.parse(fs.readFileSync('evidence/'+f+'.json'))
const r=read('request')
if(action==='inspect') console.log(JSON.stringify(r,null,2))
else if(action==='result')console.log(read('result'))
else {
 if(!['PROPOSE','STOP'].includes(action)||!reason)throw Error('Provide decision and reason')
 const p={intent:r,decision:action,reason}
 if(action==='PROPOSE')gate(r,p,Math.floor(Date.now()/1000))
 fs.writeFileSync('evidence/proposal-'+Date.now()+'.json',JSON.stringify(p,null,2));fs.writeFileSync('evidence/proposal.json',JSON.stringify(p,null,2));console.log(p)
}
