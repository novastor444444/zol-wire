import {useMemo,useState} from 'react';
import {supabase} from './lib';
import {X,Upload,Trash2,Users,Shield,Settings,Check} from 'lucide-react';

type Vehicle={id:string;make:string;model:string;generation:string;year_start:number;year_end:number|null};
type AdminUser={id:string;email:string;created_at:string;last_sign_in_at:string|null;confirmed:boolean;role:'admin'|'user';full_name:string};
type Diagram={id:string;title:string;make:string;model:string;year:number;system_name:string;diagram_path:string};
type Props={vehicles:Vehicle[];systems:string[];onClose:()=>void};
const field:any={width:'100%',boxSizing:'border-box',padding:'12px',borderRadius:10,border:'1px solid #31545b',background:'#0d343a',color:'#efffff',font:'inherit'};
const card:any={display:'flex',alignItems:'center',justifyContent:'space-between',gap:10,flexWrap:'wrap',padding:12,border:'1px solid #28515a',borderRadius:12,background:'#0d3036'};
const btn:any={padding:'10px 13px',borderRadius:10,border:'1px solid #397078',background:'#10434a',color:'#eaffff',font:'inherit',display:'inline-flex',alignItems:'center',gap:7};
export default function AdminPanel({vehicles,systems,onClose}:Props){
 const [tab,setTab]=useState<'add'|'delete'|'users'>('add'),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const [make,setMake]=useState(''),[vehicleId,setVehicleId]=useState(''),[system,setSystem]=useState(''),[file,setFile]=useState<File|null>(null);
 const [diagrams,setDiagrams]=useState<Diagram[]>([]),[users,setUsers]=useState<AdminUser[]>([]),[edit,setEdit]=useState<AdminUser|null>(null),[email,setEmail]=useState(''),[name,setName]=useState('');
 const makes=useMemo(()=>Array.from(new Set(vehicles.map(v=>v.make))).sort((a,b)=>a.localeCompare(b)),[vehicles]);
 const choices=useMemo(()=>vehicles.filter(v=>v.make===make).sort((a,b)=>a.model.localeCompare(b.model)||a.year_start-b.year_start),[vehicles,make]);
 const selectedVehicle=vehicles.find(v=>v.id===vehicleId);
 async function call(body:any){if(!supabase)throw new Error('قاعدة البيانات غير متاحة');const {data:{session},error:sessionError}=await supabase.auth.getSession();if(sessionError)throw new Error('تعذر قراءة جلسة الدخول: '+sessionError.message);if(!session?.access_token)throw new Error('انتهت جلسة الدخول. سجّل الخروج ثم الدخول.');const {data,error}=await supabase.functions.invoke('admin-control',{body,headers:{Authorization:'Bearer '+session.access_token}});if(error){const context=(error as any).context;let detail='';try{detail=context instanceof Response?await context.clone().text():''}catch{}throw new Error('تعذر تنفيذ طلب الإدارة: '+(detail||error.message||'خطأ اتصال'));}if(data?.error)throw new Error(data.error);return data}
 async function load(){setBusy(true);setMessage('');try{if(tab==='users'){const d=await call({action:'list_users'});setUsers(d.users||[])}if(tab==='delete'){const {data,error}=await supabase!.from('vehicle_diagrams').select('id,title,make,model,year,system_name,diagram_path').order('make').order('model').order('year');if(error)throw error;setDiagrams(data||[])}}catch(e:any){setMessage(e.message||'تعذر التحميل')}finally{setBusy(false)}}
 async function add(){
  if(!selectedVehicle||!system||!file){setMessage('اختر الماركة والسيارة والنظام وملف PDF.');return}
  if(file.type!=='application/pdf'&&!file.name.toLowerCase().endsWith('.pdf')){setMessage('الملف يجب أن يكون بصيغة PDF.');return}
  if(file.size>25*1024*1024){setMessage('الحد الأقصى لحجم الملف 25 ميغابايت حسب سعة مخزن ملفات الموقع.');return}
  if(!confirm('هل تؤكد أن لديك الحق أو الإذن بنشر ملف PDF هذا للمستخدمين؟'))return;
  setBusy(true);setMessage('جارٍ رفع المخطط...');
  const safe=(x:string)=>x.normalize('NFKD').replace(/[^a-zA-Z0-9-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60)||'item';
  const path='admin/'+safe(selectedVehicle.make)+'/'+safe(selectedVehicle.model)+'/'+safe(selectedVehicle.generation)+'/'+Date.now()+'-'+safe(file.name.replace(/\.pdf$/i,''))+'.pdf';
  const title=selectedVehicle.make+' '+selectedVehicle.model+' '+selectedVehicle.generation+' — '+system;
  try{
   const {error:up}=await supabase!.storage.from('vehicle-diagrams').upload(path,file,{contentType:'application/pdf'});
   if(up)throw up;
   const row={title,make:selectedVehicle.make,model:selectedVehicle.model,year:selectedVehicle.year_start,engine:null,market:null,system_name:system,component_name:null,description:'تمت إضافته من لوحة الإدارة وربطه بالجيل المحدد.',diagram_path:path,source_title:'مخطط أصلي من تصميم المدير',source_reference:'تصميم يدوي أصلي بواسطة مدير المنصة، وأكد المدير مراجعته والتحقق من صحة التوصيلات.',rights_status:'original',review_status:'approved',confidence:'verified',connector_code:'غير محدد'};
   const {error}=await supabase!.from('vehicle_diagrams').insert(row);
   if(error){await supabase!.storage.from('vehicle-diagrams').remove([path]);throw error}
   setMessage('تم رفع المخطط وربطه بالسيارة والنظام المختارين. أصبح متاحاً للمستخدمين.');
   setMake('');setVehicleId('');setSystem('');setFile(null);
   const input=document.getElementById('admin-pdf-file') as HTMLInputElement|null;if(input)input.value='';
  }catch(e:any){setMessage(e.message||'تعذر رفع المخطط')}finally{setBusy(false)}
 }
 async function remove(d:Diagram){if(!confirm('حذف ملف PDF وسجله نهائياً؟'))return;setBusy(true);try{const r=await call({action:'delete_diagram',diagram_id:d.id});setMessage(r.message);setDiagrams(p=>p.filter(x=>x.id!==d.id))}catch(e:any){setMessage(e.message||'تعذر الحذف')}finally{setBusy(false)}}
 async function role(u:AdminUser){const next=u.role==='admin'?'user':'admin';if(!confirm(next==='admin'?'ترقية المستخدم إلى مسؤول؟':'إزالة صلاحية المسؤول؟'))return;setBusy(true);try{const r=await call({action:'set_role',user_id:u.id,role:next});setMessage(r.message);await load()}catch(e:any){setMessage(e.message||'تعذر تغيير الصلاحية')}finally{setBusy(false)}}
 async function delUser(u:AdminUser){if(!confirm('حذف حساب المستخدم نهائياً؟'))return;setBusy(true);try{const r=await call({action:'delete_user',user_id:u.id});setMessage(r.message);setUsers(p=>p.filter(x=>x.id!==u.id))}catch(e:any){setMessage(e.message||'تعذر حذف الحساب')}finally{setBusy(false)}}
 async function saveUser(){if(!edit)return;setBusy(true);try{const r=await call({action:'update_user',user_id:edit.id,email,full_name:name});setMessage('تم تحديث بيانات الحساب.');setEdit(null);await load()}catch(e:any){setMessage(e.message||'تعذر تعديل الحساب')}finally{setBusy(false)}}
 return <div style={{position:'fixed',inset:0,zIndex:9999,overflowY:'auto',background:'rgba(0,8,12,.9)',padding:12,direction:'rtl'}}><section style={{maxWidth:900,margin:'18px auto',padding:18,borderRadius:20,border:'1px solid #28515a',background:'#09272d',color:'#e8f4f3'}}>
 <header style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12}}><div><small style={{color:'#63d6c5'}}>ZOL WIRE · PRIVATE</small><h2 style={{margin:'5px 0'}}>لوحة الإدارة</h2><small>مساحة محمية للمسؤولين</small></div><button style={btn} onClick={onClose}><X size={17}/> إغلاق</button></header>
 <nav style={{display:'flex',gap:8,flexWrap:'wrap',margin:'18px 0'}}><button style={btn} onClick={()=>setTab('add')}><Upload size={16}/> إضافة مخططات</button><button style={btn} onClick={()=>setTab('delete')}><Trash2 size={16}/> حذف مخططات</button><button style={btn} onClick={()=>setTab('users')}><Users size={16}/> إدارة المستخدمين</button></nav>
 {message&&<p style={{padding:12,borderRadius:10,background:'#16434a'}}>{message}</p>}
 {tab==='add'&&<div style={{display:'grid',gap:10}}><h3>إضافة مخطط PDF</h3>
 <label>1. ماركة المركبة</label><select style={field} value={make} onChange={e=>{setMake(e.target.value);setVehicleId('');setSystem('')}}><option value=''>اختر الماركة</option>{makes.map(x=><option key={x} value={x}>{x}</option>)}</select>
 <label>2. اسم السيارة والموديل</label><select style={field} value={vehicleId} disabled={!make} onChange={e=>{setVehicleId(e.target.value);setSystem('')}}><option value=''>اختر السيارة والموديل</option>{choices.map(v=><option key={v.id} value={v.id}>{v.model} · {v.generation} ({v.year_start}–{v.year_end||'الآن'})</option>)}</select>
 <label>3. النظام الكهربائي</label><select style={field} value={system} disabled={!vehicleId} onChange={e=>setSystem(e.target.value)}><option value=''>اختر النظام</option>{systems.map(x=><option key={x} value={x}>{x}</option>)}</select>
 <label>4. ملف PDF</label><input id='admin-pdf-file' style={field} type='file' accept='application/pdf,.pdf' onChange={e=>setFile(e.target.files?.[0]||null)}/>
 <button style={{...btn,justifyContent:'center'}} disabled={busy||!make||!vehicleId||!system||!file} onClick={add}><Check size={17}/> موافق — رفع المخطط</button>
 <small style={{opacity:.75}}>اختر من البيانات المسجلة فقط. سيتم ربط الملف بالجيل والنظام المختارين مباشرة.</small></div>}
 {tab==='delete'&&<div style={{display:'grid',gap:10}}><h3>حذف مخطط PDF</h3><button style={btn} onClick={load}>تحديث القائمة</button>{busy&&'جارٍ التحميل...'}{diagrams.map(d=><div key={d.id} style={card}><div><b>{d.make} {d.model} · {d.year}</b><p>{d.system_name}</p><small>{d.title}</small></div><button style={btn} disabled={busy} onClick={()=>remove(d)}><Trash2 size={16}/> حذف PDF</button></div>)}</div>}
 {tab==='users'&&<div style={{display:'grid',gap:10}}><h3>إدارة المستخدمين</h3><button style={btn} onClick={load}>تحديث المستخدمين</button>{busy&&'جارٍ التحميل...'}{users.map(u=><div key={u.id} style={card}><div style={{flex:1,minWidth:180}}><b>{u.full_name||u.email}</b><p>{u.email}</p><small>{u.role==='admin'?'مسؤول':'مستخدم'} · {u.confirmed?'البريد مؤكد':'غير مؤكد'}</small></div><div style={{display:'flex',gap:6,flexWrap:'wrap'}}><button style={btn} onClick={()=>{setEdit(u);setEmail(u.email);setName(u.full_name)}}><Settings size={15}/> تعديل</button><button style={btn} disabled={busy} onClick={()=>role(u)}><Shield size={15}/>{u.role==='admin'?'إزالة المسؤول':'ترقية لمسؤول'}</button><button style={btn} disabled={busy} onClick={()=>delUser(u)}><Trash2 size={15}/> حذف</button></div></div>)}
 {edit&&<div style={{...card,display:'grid',gap:8}}><b>تعديل بيانات الحساب</b><label>البريد الإلكتروني</label><input style={field} value={email} onChange={e=>setEmail(e.target.value)}/><label>الاسم</label><input style={field} value={name} onChange={e=>setName(e.target.value)}/><div style={{display:'flex',gap:8}}><button style={btn} disabled={busy} onClick={saveUser}><Check size={16}/> حفظ</button><button style={btn} onClick={()=>setEdit(null)}>إلغاء</button></div><small>تغيير البريد قد يتطلب تأكيداً وفق إعدادات المصادقة.</small></div>}</div>}
 </section></div>;
}
