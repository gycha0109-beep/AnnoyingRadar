// Only local, read-only public projection fixture. Run separately from Next; never use as production API.
import http from 'node:http';import fs from 'node:fs';import assert from 'node:assert/strict';
const snap=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));const port=55483;
assert.ok(Array.isArray(snap.problems)&&Array.isArray(snap.evidence));
assert.ok(snap.problems.every(p=>p.status==='published'));
assert.ok(snap.evidence.every(e=>snap.problems.some(p=>p.id===e.public_problem_id)));
const route={
 '/rest/v1/ar_public_problem_feed':snap.problems,
 '/rest/v1/ar_public_problem_evidence_feed':snap.evidence,
};
function json(res,status,data){res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Review-Fixture':'read-only'});res.end(JSON.stringify(data))}
http.createServer((req,res)=>{const u=new URL(req.url,'http://127.0.0.1:'+port);try{
 if(req.method!=='GET'&&req.method!=='HEAD')return json(res,403,{message:'Read-only local fixture'});
 if(u.pathname==='/auth/v1/user')return json(res,401,{message:'Anonymous review'});
 let rows=route[u.pathname];if(!rows)return json(res,404,{message:'Not in public snapshot'});
 for(const [k,v] of u.searchParams){
  if(['select','order','limit','offset'].includes(k))continue;
  if(!['id','public_problem_id','search_text','category'].includes(k))return json(res,400,{message:'Unsupported public filter'});
  if(v.startsWith('eq.'))rows=rows.filter(x=>String(x[k])===v.slice(3));
  else if(v.startsWith('ilike.')){const q=v.slice(6).replace(/^%|%$/g,'').toLowerCase();rows=rows.filter(x=>String(x[k]||'').toLowerCase().includes(q))}
  else return json(res,400,{message:'Unsupported filter'});
 }
 const l=Number(u.searchParams.get('limit')||100);rows=rows.slice(0,Math.min(100,l));
 const select=u.searchParams.get('select');if(select&&select!=='*'){const keys=select.split(',').map(s=>s.trim());rows=rows.map(x=>Object.fromEntries(keys.map(k=>[k,x[k]])))}
 if((req.headers.accept||'').includes('application/vnd.pgrst.object+json'))return rows.length===1?json(res,200,rows[0]):json(res,406,{message:'No rows',code:'PGRST116'});
 return json(res,200,rows);
}catch{return json(res,400,{message:'Invalid local review request'})}}).listen(port,'127.0.0.1',()=>console.log('Local public snapshot API on 127.0.0.1:'+port));
