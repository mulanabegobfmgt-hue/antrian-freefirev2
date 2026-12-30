import HTML from './antrian.html';
// Ubah harga dan paket di sini (urut dari termahal)
const PAKET=[[30000,'NO ANTRI OPTES'],[25000,'NO ANTRI HV'],[15000,'OPTES GUILD BRUTAL'],[10000,'BY 1 HV']];
const json=(x,status=200)=>new Response(JSON.stringify(x),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});

export default{
  async fetch(req,env){
    const u=new URL(req.url);
    if(u.pathname==='/'&&req.method==='GET')return new Response(HTML,{headers:{'Content-Type':'text/html; charset=utf-8'}});
    const key=env.KEY||'';
    const hook=u.pathname==='/hook/'+key,api=u.pathname==='/api'&&u.searchParams.get('key')===key;
    if(key.length<12||(!hook&&!api))return json({},404);
    return env.ANTRIAN.get(env.ANTRIAN.idFromName('utama')).fetch(req);
  }
};

export class Antrian{
  constructor(ctx){this.ctx=ctx}
  async fetch(req){
    const u=new URL(req.url);
    let d=null;
    if(req.method==='POST'){try{d=await req.json()}catch(e){return json({},400)}}
    const s=await this.ctx.storage.get('s')||{now:null,q:[],rev:0,seen:[]};
    if(!d)return json({now:s.now,q:s.q,rev:s.rev});
    if(u.pathname.startsWith('/hook/')){
      console.log('Donasi masuk:',JSON.stringify(d));
      const jumlah=Number(d.amount_raw||d.amount||d.price||0),id=String(d.id||'');
      const p=PAKET.find(x=>jumlah>=x[0]);
      if(!p||(id&&s.seen.includes(id)&&!String(d.message).includes('test notifikasi')))return json({hasil:!p?'ditolak: nominal '+jumlah+' di bawah minimum':'ditolak: donasi ini sudah pernah masuk'});
      const item={n:String(d.donator_name||d.supporter||d.supporter_name||d.name||'Anonim').slice(0,30),
        id:(String(d.message||d.supporter_message||'').match(/\d{8,12}/)||[''])[0],p:p[1]};
      let i=item.p.startsWith('NO ANTRI')?s.q.findIndex(x=>!x.p.startsWith('NO ANTRI')):-1;
      s.q.splice(i<0?s.q.length:i,0,item);
      if(id)s.seen=[...s.seen,id].slice(-500);
    }else{
      if(d.rev!==s.rev)return json({},409);
      s.now=d.now;s.q=d.q;
    }
    s.rev++;
    await this.ctx.storage.put('s',s);
    return json(u.pathname.startsWith('/hook/')?{hasil:'masuk antrian',jumlah_antrian:s.q.length}:{});
  }
}
