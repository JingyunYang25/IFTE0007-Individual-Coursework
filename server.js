import http from 'node:http'
import fs from 'node:fs'
const host='127.0.0.1:4173'
const files={'/':'index.html','/app.js':'app.js','/ethers.js':'node_modules/ethers/dist/ethers.min.js','/abi':'contracts/ABI.json','/proposal':'evidence/proposal.json','/gate.js':'agent/gate.js','/contract':'contracts/ReceivaToken.sol'}
http.createServer(async(q,s)=>{
 s.setHeader('Cache-Control','no-store')
 try{
 if(q.headers.host!==host)throw Error()
 if(q.method==='POST'&&q.headers.origin==='http://'+host&&['/request','/result','/approval'].includes(q.url)){
 let data='';for await(const b of q){data+=b;if(data.length>50000)throw Error()}
 const path='evidence'+q.url
 const value=JSON.stringify(JSON.parse(data),null,2)
 fs.writeFileSync(path+'-'+Date.now()+'.json',value)
 fs.writeFileSync(path+'.json',value);return s.end('ok')
 }
 if(q.method!=='GET'||!Object.hasOwn(files,q.url))throw Error()
 s.setHeader('Content-Type',q.url==='/'?'text/html;charset=utf-8':q.url.endsWith('.js')?'text/javascript':'text/plain')
 s.end(fs.readFileSync(files[q.url]))
 }catch{s.writeHead(404);s.end()}
}).listen(4173,'127.0.0.1',()=>console.log('http://'+host))
