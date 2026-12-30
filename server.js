const http=require('http'),fs=require('fs'),path=require('path');
// Ubah harga dan paket di sini (urut dari termahal)
const PAKET=[[30000,'NO ANTRI OPTES'],[25000,'NO ANTRI HV'],[15000,'OPTES GUILD BRUTAL'],[10000,'BY 1 HV']];
const f=n=>path.join(__dirname,n);
const KEY=process.env.KEY;
if(!KEY||KEY.length<12){console.error('Isi variabel KEY minimal 12 karakter');process.exit(1)}
let s={now:null,q:[],rev:0,seen:[]};
try{s=JSON.parse(fs.readFileSync(f('data.json')))}catch(e){}
const save=()=>{s.rev++;fs.writeFileSync(f('data.json'),JSON.stringify(s))};
function donasi(d){
  const nama=String(d.donator_name||d.supporter||d.supporter_name||d.name||'Anonim').slice(0,30);
  const jumlah=Number(d.amount_raw||d.amount||d.price||0);
  const pesan=String(d.message||d.supporter_message||'');
  const id=String(d.id||'');
  const p=PAKET.find(x=>jumlah>=x[0]);
  if(!p||(id&&s.seen.includes(id)))return;
  const item={n:nama,id:(pesan.match(/\d{8,12}/)||[''])[0],p:p[1]};
  if(item.p.startsWith('NO ANTRI')){let i=s.q.findIndex(x=>!x.p.startsWith('NO ANTRI'));s.q.splice(i<0?s.q.length:i,0,item)}
  else s.q.push(item);
  if(id)s.seen=[...s.seen,id].slice(-500);
  save();
}
http.createServer((req,res)=>{
  const u=new URL(req.url,'http://x'),kirim=(c,t,type='application/json')=>{res.writeHead(c,{'Content-Type':type});res.end(t)};
  if(req.method==='GET'&&u.pathname==='/')return kirim(200,fs.readFileSync(f('antrian.html')),'text/html; charset=utf-8');
  const hook=u.pathname===`/hook/${KEY}`,api=u.pathname==='/api'&&u.searchParams.get('key')===KEY;
  if(!hook&&!api)return kirim(404,'{}');
  if(req.method==='GET')return kirim(200,JSON.stringify({now:s.now,q:s.q,rev:s.rev}));
  let b='';req.on('data',c=>{b+=c;if(b.length>1e5)req.destroy()});
  req.on('end',()=>{try{
    const d=JSON.parse(b);
    if(hook){console.log('Donasi masuk:',b);donasi(d)}
    else{if(d.rev!==s.rev)return kirim(409,'{}');s.now=d.now;s.q=d.q;save()}
    kirim(200,'{}');
  }catch(e){kirim(400,'{}')}});
}).listen(process.env.PORT||3000,'0.0.0.0',()=>console.log('Server jalan'));
