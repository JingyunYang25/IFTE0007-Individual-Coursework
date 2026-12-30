export function gate(r,p,now){
 const fail=m=>{throw Error(m)}
 if(!r||!p||p.decision!=='PROPOSE'||typeof p.reason!=='string'||!p.reason.trim())fail('No valid proposal')
 if(JSON.stringify(r)!==JSON.stringify(p.intent))fail('Intent changed')
 if(r.contract!=="0x54224D0A73F811Fd79e4Db291501548aE54F85a9"||r.chain!==11155111||r.action!=='redeem'||r.invoice!=='INV-2027-001'||r.holder!==r.recipient||!/^0x[a-fA-F0-9]{40}$/.test(r.holder)||!/^0x[a-fA-F0-9]{40}$/.test(r.contract))fail('Wrong target')
 if(!Number.isSafeInteger(r.amount)||r.amount<1||r.amount>10000||r.amount>r.balance||!Number.isSafeInteger(r.balance)||r.eligible!==true||r.used!==false||!/^R-[0-9]{1,12}$/.test(r.id))fail('Invalid amount, holder or request')
 if(!Number.isSafeInteger(r.at)||r.at>now||now-r.at>86400||r.collected!==100000||r.currency!=='GBP'||r.matched!==true)fail('Collection mismatch or stale')
 if(!Number.isSafeInteger(r.expiry)||r.expiry<now||r.expiry>now+900)fail('Expired or invalid mandate')
 return true
}
