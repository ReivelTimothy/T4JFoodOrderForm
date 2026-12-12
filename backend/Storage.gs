// Paste this and generated Catalog.gs / Core.gs into a standalone Apps Script.
function doPost(e) {
  var lock;
  try {
    var p=JSON.parse(e.postData.contents);
    var props=PropertiesService.getScriptProperties();
    var secret=props.getProperty('GAS_SECRET');
    if(!secret||p.secret!==secret)return reply_({ok:false,code:'UNAUTHORIZED',error:'Unauthorized'});
    lock=LockService.getScriptLock();
    if(!lock.tryLock(15000))return reply_({ok:false,code:'BUSY',error:'Server sibuk, coba lagi.'});
    var all=props.getProperties();
    var state={settings:all.SETTINGS?JSON.parse(all.SETTINGS):Bluewell.initialSettings(),orders:Object.create(null),participants:all.PARTICIPANT_ROSTER?JSON.parse(all.PARTICIPANT_ROSTER):PARTICIPANTS};
    Object.keys(all).filter(k=>k.indexOf('ORDER_')===0).forEach(k=>{state.orders[k.slice(6)]=JSON.parse(all[k]);});
    var data=Bluewell.dispatch(p.action,p.payload||{},state,MENU_ITEMS,PARTICIPANTS,new Date().toISOString());
    if(p.action.indexOf('admin.participants.')===0){
      var updates={PARTICIPANT_ROSTER:JSON.stringify(state.participants)};
      if(p.action==='admin.participants.rename' && state.orders[p.payload.participantId])updates['ORDER_'+p.payload.participantId]=JSON.stringify(state.orders[p.payload.participantId]);
      props.setProperties(updates);
    }
    if(p.action==='admin.settings')props.setProperty('SETTINGS',JSON.stringify(state.settings));
    if(p.action==='submit'||p.action==='admin.save'){
      var id=p.payload.participantId;
      var value=JSON.stringify(state.orders[id]);
      if(Utilities.newBlob(value).getBytes().length>8500)return reply_({ok:false,code:'INVALID',error:'Pesanan terlalu besar untuk penyimpanan.'});
      props.setProperty('ORDER_'+id,value);
    }
    if(p.action==='admin.delete')props.deleteProperty('ORDER_'+p.payload.participantId);
    return reply_({ok:true,data:data});
  } catch(err) {
    var known=['INVALID','BUDGET','DUPLICATE','CLOSED','NOT_FOUND'].indexOf(err.code)>=0;
    return reply_({ok:false,code:known?err.code:'INTERNAL',error:known?err.message:'Backend gagal menyimpan atau membaca data.'});
  } finally {if(lock&&lock.hasLock())lock.releaseLock();}
}
function reply_(data){return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);}
