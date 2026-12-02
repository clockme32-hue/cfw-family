(function(){
var $=function(i){return document.getElementById(i)};
var ACC=[['#8b5cf6','#c026d3'],['#3b82f6','#06b6d4'],['#22c55e','#14b8a6'],['#ec4899','#f43f5e'],['#f59e0b','#ef4444']];
var S={theme:'auto',acc:'0',size:'1'},db=null,me=null,myId=null,isOwner=false,isAdmin=false,canWrite=false,open=true;
var subs={},decs={},LBL={pending:'قيد المراجعة',accepted:'مقبول',rejected:'مرفوض'};
var existing=null,myDec=null,sending=false,roles={},ownerId=null,myRole=null,userNS=null,started=false,memberIds=[];
function codeOf(id){var h=2166136261,A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',s='',i;for(i=0;i<id.length;i++){h^=id.charCodeAt(i);h=Math.imul(h,16777619)>>>0}for(i=0;i<6;i++){s+=A[h%32];h=Math.imul(h^(h>>>13),1540483477)>>>0}return 'CFW-'+s}
function valid(by){return !!by&&(by===ownerId||(roles[by]&&roles[by].role==='admin'))}
function stOf(id){var d=decs[id],s=subs[id]||{};return d&&(d.at||0)>=(s.at||0)&&valid(d.by)?d.status:'pending'}
function blockMsg(){
  if(existing){
    var dd=myDec&&(myDec.at||0)>=(existing.at||0)?myDec:null;
    if(dd&&dd.status==='accepted')return 'تم قبول طلبك بالفعل 🎉';
    if(dd&&dd.status==='rejected'){return Date.now()-(dd.at||0)<14*864e5?'تم رفض طلبك، ويمكنك التقديم مجددًا بعد أسبوعين من تاريخ القرار.':''}
    return 'لديك طلب مسجل بالفعل، يرجى انتظار قرار الإدارة.';
  }
  try{if(Date.now()-(+localStorage.getItem('cfwLast')||0)<864e5)return 'أرسلت طلبًا قبل قليل، يرجى الانتظار 24 ساعة قبل المحاولة مرة أخرى.'}catch(x){}
  return '';
}
function refreshForm(){var m=blockMsg(),lm=$('lockMsg');lm.textContent=m;lm.style.display=m?'block':'none';$('f').style.display=open&&!m&&!pending?'grid':'none'}
function sync(){if(existing){var dd=myDec&&(myDec.at||0)>=(existing.at||0)?myDec.status:'pending';showStatus(dd)}refreshForm()}
try{var sv=JSON.parse(localStorage.getItem('cfw')||'{}');for(var k in sv)S[k]=sv[k]}catch(e){}
function save(){try{localStorage.setItem('cfw',JSON.stringify(S))}catch(e){}}
function mark(id,v){[].forEach.call($(id).children,function(b){b.classList.toggle('on',b.dataset.v===String(v))})}
function apply(){
  var r=document.documentElement;
  if(S.theme==='auto')r.removeAttribute('data-theme');else r.setAttribute('data-theme',S.theme);
  var a=ACC[+S.acc]||ACC[0];r.style.setProperty('--accent',a[0]);r.style.setProperty('--accent2',a[1]);
  r.style.fontSize=S.size==='2'?'18px':'16px';
  mark('oTheme',S.theme);mark('oAcc',S.acc);mark('oSize',S.size);
}
ACC.forEach(function(a,i){var b=document.createElement('button');b.className='sw';b.dataset.v=i;b.style.background='linear-gradient(135deg,'+a[0]+','+a[1]+')';b.setAttribute('aria-label','لون '+(i+1));$('oAcc').appendChild(b)});
['oTheme','oAcc','oSize'].forEach(function(id){$(id).addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;S[id==='oTheme'?'theme':id==='oAcc'?'acc':'size']=b.dataset.v;save();apply()})});
$('bSet').onclick=function(){$('ov').classList.add('on')};
$('closeSet').onclick=function(){$('ov').classList.remove('on')};
$('ov').onclick=function(e){if(e.target===$('ov'))$('ov').classList.remove('on')};
apply();

/* ---- form ---- */
var f=$('f'),err=$('err'),res=$('result'),out=$('out'),pending=null;
f.addEventListener('submit',function(e){
  e.preventDefault();
  if(sending)return;
  if(!pending){var bm=blockMsg();if(bm){err.textContent=bm;return}}
  var plats=[].slice.call(document.querySelectorAll('input[name=plat]:checked')).map(function(x){return x.value});
  if(!$('name').value.trim()||!$('disc').value.trim()||!$('link').value.trim()||!$('fol').value||!$('why').value.trim()){err.textContent='يرجى تعبئة جميع الحقول المطلوبة.';return}
  if(!plats.length){err.textContent='اختر منصة بث واحدة على الأقل.';return}
  if(!$('rules').checked){err.textContent='يجب الموافقة على القوانين.';return}
  err.textContent='';
  pending={name:$('name').value.trim(),discord:$('disc').value.trim(),platforms:plats.join('، '),link:$('link').value.trim(),followers:+$('fol').value,viewers:$('view').value?+$('view').value:null,freq:$('freq').value,type:$('type').value,why:$('why').value.trim(),at:Date.now()};
  out.textContent=txt(pending);
  try{localStorage.setItem('cfwLast',String(Date.now()))}catch(x){}
  f.style.display='none';res.style.display='block';
  $('rt').textContent='✅ طلبك جاهز';$('rp').textContent='انسخ الطلب وأرسله لفريق الإدارة (تذكرة أو رسالة خاصة).';
  if(db&&myId&&canWrite&&open){
    sending=true;
    db.doc('submissions/'+myId).set(pending).then(function(){
      $('rt').textContent='✅ تم إرسال طلبك';$('rp').textContent='وصل طلبك للإدارة، وستظهر حالته هنا. يمكنك أيضًا نسخ نسخة منه.';existing=pending;myDec=null;sending=false;showStatus('pending');
    }).catch(function(){sending=false});
  }
  res.scrollIntoView();
});
function txt(a){return '📋 طلب رتبة ستريمر\nالاسم: '+a.name+'\nالديسكورد: '+a.discord+'\nالمنصات: '+a.platforms+'\nالرابط: '+a.link+'\nالمتابعين: '+a.followers+'\nمتوسط المشاهدين: '+(a.viewers==null?'غير محدد':a.viewers)+'\nأيام البث أسبوعيًا: '+a.freq+'\nنوع المحتوى: '+a.type+'\nسبب الطلب: '+a.why}
$('edit').onclick=function(){res.style.display='none';f.style.display='grid'};
$('copy').onclick=function(){
  var b=$('copy');
  function ok(){b.textContent='تم النسخ ✓';setTimeout(function(){b.textContent='نسخ الطلب'},2000)}
  function fb(){try{var r=document.createRange();r.selectNodeContents(out);var s=getSelection();s.removeAllRanges();s.addRange(r);document.execCommand('copy');ok()}catch(y){}}
  try{navigator.clipboard.writeText(out.textContent).then(ok,fb)}catch(x){fb()}
};
function showStatus(s){var t=$('stTag');t.textContent=LBL[s]||s;t.className='st '+s;$('status').style.display='block'}
function setOpen(v){open=v!==false;$('closed').style.display=open?'none':'block';refreshForm();$('openTxt').textContent=open?'مفتوح ✅':'مغلق ⛔';
  $('bQuick').textContent=open?'🔓 التقديم مفتوح — اضغط للإغلاق':'🔒 التقديم مغلق — اضغط للفتح';
  $('heroBtn').textContent=open?'قدّم الآن':'التقديم مغلق حاليًا'}
/* وضع الاستضافة العادية: القيمة تُقرأ من ملف config.js */
var DEFAULT_OPEN=window.CFW_OPEN!==false;
function toggleOpen(){if(!db||!myId)return;db.doc('settings/site').set({open:!open,ownerId:myId}).catch(function(){alert('تعذر الحفظ')})}
$('bQuick').onclick=toggleOpen;

/* ---- admin ---- */
function stats(){var a=Object.keys(subs),p=0,ac=0,r=0;a.forEach(function(id){var s=stOf(id);if(s==='accepted')ac++;else if(s==='rejected')r++;else p++});
  $('nAll').textContent=a.length;$('nP').textContent=p;$('nA').textContent=ac;$('nR').textContent=r}
function render(){
  stats();var L=$('list'),flt=$('flt').value;L.textContent='';
  var ids=Object.keys(subs).sort(function(a,b){return (subs[b].at||0)-(subs[a].at||0)}).filter(function(id){return flt==='all'||stOf(id)===flt});
  if(!ids.length){var p=document.createElement('p');p.style.color='var(--muted)';p.textContent='لا توجد طلبات.';L.appendChild(p);return}
  ids.forEach(function(id){
    var a=subs[id],st=stOf(id),c=document.createElement('div');c.className='card app';
    var h=document.createElement('div');h.className='h';
    var n=document.createElement('b');n.textContent=a.name+'  •  '+a.discord;
    var t=document.createElement('span');t.className='st '+st;t.textContent=LBL[st];
    h.appendChild(n);h.appendChild(t);c.appendChild(h);
    var pre=document.createElement('pre');pre.textContent=txt(a);c.appendChild(pre);
    var ac=document.createElement('div');ac.className='acts';
    function mk(l,cls,fn){var b=document.createElement('button');b.className='btn sm '+cls;b.textContent=l;b.onclick=fn;ac.appendChild(b)}
    if(myRole!=='reviewer'){
    mk('قبول','ok',function(){decide(id,'accepted')});
    mk('رفض','no',function(){decide(id,'rejected')});
    mk('قيد المراجعة','alt',function(){decide(id,'pending')});}
    if(a.link&&/^https:\/\//.test(a.link)){var l=document.createElement('a');l.className='btn sm alt';l.href=a.link;l.target='_blank';l.rel='noopener';l.textContent='فتح القناة';ac.appendChild(l)}
    if(isOwner)mk('حذف','alt',function(){if(confirm('حذف هذا الطلب نهائيًا؟')){db.doc('submissions/'+id).delete();db.doc('decisions/'+id).delete()}});
    c.appendChild(ac);L.appendChild(c);
  });
}
function decide(id,s){db.doc('decisions/'+id).set({status:s,at:Date.now(),by:myId}).catch(function(){alert('تعذر الحفظ')})}
$('flt').onchange=render;
$('toggleOpen').onclick=toggleOpen;
function applyRole(){
  myRole=isOwner?'owner':(myId&&roles[myId]?roles[myId].role:null);
  var st=!!myRole;
  $('bAdmin').style.display=st?'':'none';
  $('bQuick').style.display=isOwner?'':'none';
  if(!st){if($('admin').style.display==='block'){$('admin').style.display='none';$('pub').style.display='block'}return}
  $('roleTag').textContent={owner:'المالك',admin:'مشرف',reviewer:'مراجع'}[myRole]||'';
  $('ownerBar').style.display=isOwner?'block':'none';$('grant').style.display=isOwner?'block':'none';
  startStaff();render();renderRoles();
}
function startStaff(){
  if(started)return;started=true;
  db.collection('submissions').onSnapshot(function(s){subs={};s.docs.forEach(function(d){subs[d.id]=d.data()});render()},function(){});
  db.collection('decisions').onSnapshot(function(s){decs={};s.docs.forEach(function(d){decs[d.id]=d.data()});render()},function(){});
  if(isOwner)db.collection('members').onSnapshot(function(s){memberIds=s.docs.map(function(d){return d.id})},function(){});
}
async function renderRoles(){
  var L=$('rl');if(!L||!isOwner)return;L.textContent='';
  var ids=Object.keys(roles);if(!ids.length)return;
  var ps={};try{ps=await userNS.profiles(ids)}catch(e){}
  ids.forEach(function(id){
    var r=document.createElement('div');r.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px';
    var t=document.createElement('span');t.textContent=((ps[id]&&ps[id].name)||'مستخدم')+' • '+codeOf(id)+' • '+(roles[id].role==='admin'?'مشرف':'مراجع');
    var b=document.createElement('button');b.className='btn sm no';b.type='button';b.textContent='سحب';b.onclick=function(){db.doc('roles/'+id).delete()};
    r.appendChild(t);r.appendChild(b);L.appendChild(r);
  });
}
$('gbtn').onclick=async function(){
  var g=$('gerr'),code=$('gcode').value.trim().toUpperCase();g.style.color='';g.textContent='';
  if(!code){g.textContent='أدخل المعرّف.';return}
  var all={};memberIds.concat(Object.keys(subs),Object.keys(roles)).forEach(function(i){all[i]=1});
  var hit=Object.keys(all).filter(function(i){return codeOf(i)===code})[0];
  if(!hit){g.textContent='لم يُعثر على هذا المعرّف. اطلب من الشخص فتح الصفحة بحسابه ثم أعد المحاولة.';return}
  if(hit===myId){g.textContent='هذا معرّفك أنت (المالك).';return}
  try{await db.doc('roles/'+hit).set({role:$('grole').value,at:Date.now()});$('gcode').value='';g.style.color='var(--ok)';g.textContent='تم منح الصلاحية ✅'}catch(e){g.textContent='تعذر الحفظ.'}
};
$('bAdmin').onclick=function(){$('pub').style.display='none';$('admin').style.display='block'};
$('bBack').onclick=function(){$('admin').style.display='none';$('pub').style.display='block'};

/* ---- init ---- */
(async function(){
  try{db=await claude.use('db')}catch(e){}
  var u=null;try{u=await claude.use('user')}catch(e){}
  if(u){try{isOwner=!!(await u.isOwner());isAdmin=isOwner||!!(await u.canEdit());myId=await u.id();canWrite=!!(await u.can('data.write'))}catch(e){}}
  var bi=$('bId');bi.style.display='';bi.textContent=myId?'🆔 '+codeOf(myId):'🆔 غير متاح';bi.title=myId?'اضغط لنسخ معرّفك وأرسله للمالك':'سجّل دخولك بحساب Claude ليظهر معرّفك';
  bi.onclick=function(){if(!myId)return;var c=codeOf(myId);function ok(){bi.textContent='✓ تم النسخ';setTimeout(function(){bi.textContent='🆔 '+c},1500)}try{navigator.clipboard.writeText(c).then(ok,function(){})}catch(x){}};
  if(!db){setOpen(DEFAULT_OPEN);return}
  userNS=u;
  if(myId&&canWrite)db.doc('members/'+myId).set({at:Date.now()}).catch(function(){});
  var sref=db.doc('settings/site');
  sref.onSnapshot(function(d){var v=d.exists?d.data():{};ownerId=v.ownerId||null;setOpen(v.open);if(isOwner&&myId&&ownerId!==myId)sref.set({open:v.open!==false,ownerId:myId}).catch(function(){});render()},function(){});
  db.collection('roles').onSnapshot(function(s){roles={};s.docs.forEach(function(d){roles[d.id]=d.data()});applyRole()},function(){});
  applyRole();
  if(myId){
    db.doc('decisions/'+myId).get().then(function(d){if(d.exists)myDec=d.data();sync()}).catch(function(){});
    db.doc('submissions/'+myId).get().then(function(d){if(d.exists)existing=d.data();sync()}).catch(function(){});
  }
})();
})();
