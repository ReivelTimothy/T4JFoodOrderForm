/* Shared deterministic domain logic: browser, Node.js, Apps Script. */
var Bluewell = (function () {
  'use strict';
  const BUDGET = 120000;
  const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
  function fail(message, code='INVALID') { const e=new Error(message); e.code=code; throw e; }
  const object = x => x && typeof x==='object' && !Array.isArray(x);
  const money = n => 'Rp'+Number(n).toLocaleString('id-ID');
  const initialSettings = () => ({open:true, disabledMenuIds:['irish-coffee'], defaultBudget:BUDGET});
  function validBudget(n){if(!Number.isSafeInteger(n)||n<1||n>10000000)fail('Alokasi harus berupa bilangan bulat Rp1–Rp10.000.000.');return n;}
  function budgetPlan(payload,roster,orders,current){
    const limit=validBudget(payload.limit),scope=payload.scope;
    if(!['default','pending','all'].includes(scope))fail('Cakupan alokasi tidak valid.');
    const targets=roster.filter(p=>scope==='all'||(scope==='default'?p.limit===current:!own(orders,p.id)));
    const blocked=targets.filter(p=>own(orders,p.id)&&orders[p.id].total>limit).map(p=>({name:p.name,total:orders[p.id].total}));
    const signature=JSON.stringify([current,limit,scope,targets.map(p=>[p.id,p.limit,own(orders,p.id)?orders[p.id].total:null])]);
    return {limit,scope,current,count:targets.length,changed:targets.filter(p=>p.limit!==limit).length,blocked,signature,ids:targets.map(p=>p.id)};
  }
  function available(m,s,limit=BUDGET) { return m.price<=limit && !s.disabledMenuIds.includes(m.id) && m.category!=='Breakfast'; }
  function allowedGroup(g,s) { return g.min_select>0 && g.choices.every(c=>c.price_delta===0); }
  function minPrice(m,s) { return m.price+m.options.reduce((a,g)=>a+(allowedGroup(g,s)?g.choices.map(c=>c.price_delta).sort((x,y)=>x-y).slice(0,g.min_select).reduce((x,y)=>x+y,0):0),0); }
  function normalizeLine(raw,items,s,limit=BUDGET) {
    if(!object(raw)||typeof raw.menuId!=='string') fail('Item tidak valid.');
    const m=items.find(x=>x.id===raw.menuId);
    if(!m||!available(m,s,limit)) fail('Menu tidak tersedia: '+(m?m.name:raw.menuId));
    if(!Number.isSafeInteger(raw.qty)||raw.qty!==1) fail('Setiap kategori hanya boleh satu pilihan.');
    const sel=raw.selections===undefined?{}:raw.selections;
    if(!object(sel)||Object.keys(sel).some(k=>!m.options.some(g=>g.id===k))) fail('Pilihan varian tidak dikenal.');
    let unit=m.price; const selections={}, detail=[];
    for(const g of m.options){
      const v=own(sel,g.id)?sel[g.id]:[];
      if(!Array.isArray(v)||new Set(v).size!==v.length||v.some(x=>typeof x!=='string')) fail('Pilihan tidak valid: '+g.name);
      if(!allowedGroup(g,s)&&v.length) fail('Pilihan tambahan tidak diizinkan: '+g.name);
      if(v.length<g.min_select||v.length>g.max_select) fail(g.name+': pilih '+(g.min_select===g.max_select?g.min_select:g.min_select+'–'+g.max_select)+' pilihan.');
      const choices=g.choices.filter(c=>v.includes(c.id));
      if(choices.length!==v.length) fail('Varian tidak dikenal: '+g.name);
      if(choices.length){ selections[g.id]=choices.map(c=>c.id); detail.push({group:g.name,choices:choices.map(c=>c.name)}); }
      for(const c of choices) unit+=c.price_delta;
    }
    if(raw.note!==undefined && typeof raw.note!=='string') fail('Catatan tidak valid.');
    const note=(raw.note||'').trim(); if(note.length>160) fail('Catatan maksimal 160 karakter.');
    return {menuId:m.id,name:m.name,section:m.section,category:m.category,qty:raw.qty,selections,detail,note,unitPrice:unit,subtotal:unit*raw.qty};
  }
  const SECTIONS=['Makanan','Minuman','Dessert'];
  function normalizeCart(raw,items,s,limit=BUDGET,partial=false) {
    if(!Array.isArray(raw)||raw.length>3||(!partial&&!raw.length)) fail('Pilihan tidak valid.');
    const lines=raw.map(x=>normalizeLine(x,items,s,limit));
    if(new Set(lines.map(l=>l.section)).size!==lines.length)fail('Maksimal satu pilihan per kategori.');
    if(!partial&&!lines.some(l=>l.section==='Makanan'))fail('Pilih makanan utama terlebih dahulu.');
    const total=lines.reduce((a,x)=>a+x.subtotal,0);
    if(total>limit)fail('Kombinasi ini tidak tersedia dalam alokasi konsumsi. Silakan sesuaikan pilihan.','BUDGET');
    return {lines,total};
  }
  function indicator(price,items,s,limit){
    const remaining=limit-price;
    const prices=section=>items.filter(m=>m.section===section&&available(m,s,limit)).map(m=>minPrice(m,s));
    const drink=Math.min(Infinity,...prices('Minuman')),dessert=Math.min(Infinity,...prices('Dessert'));
    return remaining>=drink+dessert?'complete':remaining>=drink&&remaining>=dessert?'either':remaining>=drink?'drink':remaining>=dessert?'dessert':'main';
  }
  function catalogChoices(section,prior,items,s,limit){
    const index=SECTIONS.indexOf(section);if(index<0)fail('Kategori tidak valid.');
    const cart=normalizeCart(prior,items,s,limit,true);
    if(cart.lines.some(l=>SECTIONS.indexOf(l.section)>=index)||index>0&&!cart.lines.some(l=>l.section==='Makanan'))fail('Urutan pilihan tidak valid.');
    const minDessert=Math.min(Infinity,...items.filter(m=>m.section==='Dessert'&&available(m,s,limit)).map(m=>minPrice(m,s)));
    return items.filter(m=>m.section===section&&available(m,s,limit)&&minPrice(m,s)<=limit-cart.total).map(m=>({id:m.id,name:m.name,section:m.section,category:m.category,image:m.image||null,image_type:m.image_type,menu_tags:m.menu_tags||[],options:m.options.map(g=>({id:g.id,name:g.name,min_select:g.min_select,max_select:g.max_select,choices:g.choices.map(c=>({id:c.id,name:c.name,image:c.image||null,menu_tags:c.menu_tags||[]}))})),indicator:index===0?indicator(minPrice(m,s),items,s,limit):index===1?(limit-cart.total-minPrice(m,s)>=minDessert?'drink_dessert':'drink_only'):null}));
  }
  function aggregate(orders){
    const map=new Map(); for(const order of orders) for(const l of order.lines){
      const key=JSON.stringify([l.menuId,l.selections,l.note,l.unitPrice]);
      if(!map.has(key)) map.set(key,{...l,qty:0,subtotal:0});
      const x=map.get(key); x.qty+=l.qty; x.subtotal+=l.subtotal;
    } return [...map.values()].sort((a,b)=>a.section.localeCompare(b.section)||a.name.localeCompare(b.name));
  }
  function validateRoster(roster,defaultBudget=BUDGET){
    if(!Array.isArray(roster)||roster.length>30) fail('Daftar peserta maksimal 30 orang.');
    const ids=new Set(),names=new Set();
    return roster.map(p=>{if(!object(p)||typeof p.id!=='string'||!/^[a-zA-Z0-9_-]{1,32}$/.test(p.id)||typeof p.name!=='string'||!p.name.trim()||p.name.trim().length>80||ids.has(p.id)||names.has(p.name.trim().toLowerCase())) fail('ID dan nama peserta harus unik dan valid.');ids.add(p.id);names.add(p.name.trim().toLowerCase());const limit=p.limit===undefined?defaultBudget:p.limit;if(!Number.isSafeInteger(limit)||limit<1||limit>10000000)fail('Alokasi peserta tidak valid.');return {id:p.id,name:p.name.trim(),limit};});
  }
  function dispatch(action,payload,state,items,roster,now){
    if(!object(payload)) fail('Payload tidak valid.');
    const s={...initialSettings(),...state.settings}; validBudget(s.defaultBudget); const orders=state.orders;
    roster=state.participants===undefined?validateRoster(roster,s.defaultBudget):validateRoster(state.participants,s.defaultBudget);
    const participant=id=>{const p=roster.find(x=>x.id===id);if(!p)fail('Peserta tidak dikenal.');return p;};
    if(action==='public') return {settings:s,participants:roster.map(p=>({id:p.id,name:p.name,ordered:own(orders,p.id)}))};
    if(action==='admin.list') return {settings:s,participants:roster,orders:Object.values(orders),budget:s.defaultBudget,catalog:items};
    if(action==='choices'||action==='admin.choices'){
      const p=participant(payload.participantId);
      if(action==='choices'&&(!s.open||own(orders,p.id)))fail('Pemilihan tidak tersedia. Hubungi panitia.');
      return {items:catalogChoices(payload.section,payload.prior||[],items,s,p.limit),defaultBudget:s.defaultBudget,participantBudget:p.limit};
    }
    if(action==='admin.budget.preview'||action==='admin.budget.apply'){
      const plan=budgetPlan(payload,roster,orders,s.defaultBudget);
      if(action==='admin.budget.preview')return plan;
      if(payload.signature!==plan.signature)fail('Data berubah sejak pratinjau. Silakan cek ulang.');
      if(plan.blocked.length)fail('Alokasi baru lebih rendah dari pesanan: '+plan.blocked.map(x=>x.name).join(', ')+'. Tidak ada perubahan.','BUDGET');
      state.participants=validateRoster(roster.map(p=>plan.ids.includes(p.id)?{...p,limit:plan.limit}:p),plan.limit);
      state.settings={...s,defaultBudget:plan.limit};
      return {settings:state.settings,participants:state.participants,count:plan.count,changed:plan.changed};
    }
    if(action==='admin.participants.limit'){
      const p=participant(payload.participantId);validBudget(payload.limit);if(own(orders,p.id)&&orders[p.id].total>payload.limit)fail('Alokasi baru kurang dari pilihan yang tersimpan.');
      state.participants=validateRoster(roster.map(x=>x.id===p.id?{...x,limit:payload.limit}:x));return {participants:state.participants};
    }
    if(action==='admin.settings'){
      if(typeof payload.open!=='boolean') fail('Pengaturan tidak valid.');
      if(!Array.isArray(payload.disabledMenuIds)||payload.disabledMenuIds.some(id=>!items.some(m=>m.id===id)))fail('Menu tidak valid.');
      state.settings={...s,open:payload.open,disabledMenuIds:[...new Set(payload.disabledMenuIds)]};return {settings:state.settings};
    }
    if(action==='admin.participants.add'){
      if(!Array.isArray(payload.participants)||!payload.participants.length)fail('Masukkan minimal satu nama.');
      state.participants=validateRoster([...roster,...payload.participants],s.defaultBudget);return {participants:state.participants};
    }
    if(action==='admin.participants.rename'){
      const p=participant(payload.participantId);state.participants=validateRoster(roster.map(x=>x.id===p.id?{...p,name:payload.name}:x));
      if(own(orders,p.id))orders[p.id].participantName=state.participants.find(x=>x.id===p.id).name;
      return {participants:state.participants};
    }
    if(action==='admin.participants.remove'){
      const p=participant(payload.participantId);if(own(orders,p.id))fail('Batalkan pesanan peserta sebelum menghapus nama.');
      state.participants=roster.filter(x=>x.id!==p.id);return {participants:state.participants};
    }
    if(action==='admin.delete'){const p=participant(payload.participantId);if(!own(orders,p.id))fail('Pesanan tidak ditemukan.','NOT_FOUND'); delete orders[p.id];return {deleted:true};}
    if(action==='submit'||action==='admin.save'){
      const p=participant(payload.participantId); const existing=own(orders,p.id)?orders[p.id]:null;
      if(action==='submit'){
        if(typeof payload.requestId!=='string'||! /^[a-zA-Z0-9_-]{12,100}$/.test(payload.requestId))fail('Request ID tidak valid.');
        if(existing && existing.requestId===payload.requestId) return {receipt:{participantName:p.name,createdAt:existing.createdAt}};
        if(existing)fail('Nama ini sudah memesan. Hubungi admin.','DUPLICATE');
        if(!s.open)fail('Pemesanan sudah ditutup.','CLOSED');
      }
      if(action==='submit' && Array.isArray(payload.lines) && payload.lines.some(l=>l && l.note))fail('Permintaan khusus harus disampaikan ke panitia.');
      if(typeof payload.transportSelf!=='boolean')fail('Isi pilihan keberangkatan terlebih dahulu.');
      const note=action==='admin.save'?(payload.note||''):'';
      if(typeof note!=='string'||note.length>500)fail('Keterangan maksimal 500 karakter.');
      const cart=normalizeCart(payload.lines,items,s,p.limit);
      const order={participantId:p.id,participantName:p.name,requestId:action==='submit'?payload.requestId:'admin-'+now,createdAt:existing?existing.createdAt:now,updatedAt:now,transportSelf:payload.transportSelf,note,...cart};
      orders[p.id]=order;return action==='submit'?{receipt:{participantName:p.name,createdAt:order.createdAt}}:{order};
    }
    fail('Aksi tidak dikenal.','NOT_FOUND');
  }
  return {BUDGET,money,initialSettings,available,allowedGroup,minPrice,normalizeLine,normalizeCart,indicator,catalogChoices,aggregate,validateRoster,dispatch};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Bluewell;