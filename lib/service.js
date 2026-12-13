const fs=require('node:fs'), path=require('node:path'), crypto=require('node:crypto');
const core=require('../public/js/core');
const items=require('../data/menu.json').items;
const roster=core.validateRoster(require('../config/participants.json'));
const actions=new Set(['public','choices','admin.choices','admin.participants.limit','admin.budget.preview','admin.budget.apply','submit','admin.list','admin.settings','admin.delete','admin.save','admin.participants.add','admin.participants.rename','admin.participants.remove']);
const file=process.env.LOCAL_STATE_FILE?path.resolve(process.env.LOCAL_STATE_FILE):path.join(__dirname,'../.local/state.json');
function safeEqual(a,b){const h=v=>crypto.createHash('sha256').update(String(v)).digest();return crypto.timingSafeEqual(h(a),h(b));}
function localDispatch(action,payload){
  let state={settings:core.initialSettings(),orders:Object.create(null),participants:roster};
  if(fs.existsSync(file)){state=JSON.parse(fs.readFileSync(file,'utf8'));state.orders=Object.assign(Object.create(null),state.orders);}
  const result=core.dispatch(action,payload,state,items,roster,new Date().toISOString());
  if(!['public','choices','admin.choices','admin.list','admin.budget.preview'].includes(action)){fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file+'.tmp',JSON.stringify(state,null,2),{mode:0o600});fs.renameSync(file+'.tmp',file);}
  return result;
}
async function handle(body,authorization,{local=false}={}){
  try{
    if(!body||typeof body!=='object'||!actions.has(body.action))return {status:400,body:{ok:false,error:'Aksi tidak valid.'}};
    const {action}=body;const payload=body.payload||{};
    if(action.startsWith('admin.')){
      const user=process.env.ADMIN_USERNAME;const pass=process.env.ADMIN_PASSWORD;
      if(!user||!pass||!safeEqual(authorization||'', 'Basic '+Buffer.from(user+':'+pass,'utf8').toString('base64')))return {status:401,body:{ok:false,error:'Username atau password admin salah, atau konfigurasi belum lengkap.'}};
    }
    if(process.env.GAS_URL||process.env.GAS_SECRET){
      if(!process.env.GAS_URL||!process.env.GAS_SECRET)throw new Error('Konfigurasi GAS belum lengkap.');
      const response=await fetch(process.env.GAS_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({secret:process.env.GAS_SECRET,action,payload}),redirect:'follow',signal:AbortSignal.timeout(25000)});
      if(!response.ok)throw new Error('GAS HTTP '+response.status);const data=await response.json();
      return {status:data.ok?200:({DUPLICATE:409,CLOSED:409,NOT_FOUND:404,UNAUTHORIZED:403,BUSY:503,INTERNAL:502}[data.code]||400),body:data};
    }
    if(!local)throw new Error('Deployment membutuhkan GAS_URL dan GAS_SECRET.');
    return {status:200,body:{ok:true,data:localDispatch(action,payload)}};
  }catch(e){const known=e.code&&['INVALID','BUDGET','DUPLICATE','CLOSED','NOT_FOUND'].includes(e.code);if(!known)console.error(e.message);return {status:known?({DUPLICATE:409,CLOSED:409,NOT_FOUND:404}[e.code]||400):503,body:{ok:false,error:known?e.message:'Backend tidak tersedia. Cek konfigurasi atau coba lagi.',code:known?e.code:'UNAVAILABLE'}};}
}
module.exports={handle};
