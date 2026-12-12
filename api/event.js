const {handle}=require('../lib/service');
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
 if(req.method!=='POST')return res.status(405).json({ok:false,error:'POST only'});
 let body=req.body;try{if(typeof body==='string')body=JSON.parse(body);if(JSON.stringify(body||{}).length>64000)return res.status(413).json({ok:false,error:'Payload terlalu besar'});}catch{return res.status(400).json({ok:false,error:'JSON tidak valid'});}
 const r=await handle(body,req.headers.authorization);return res.status(r.status).json(r.body);
};
