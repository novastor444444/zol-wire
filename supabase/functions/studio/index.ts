import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const origins=(Deno.env.get('ALLOWED_ORIGINS')||'http://localhost:5173,http://localhost:4173,capacitor://localhost,http://localhost').split(',').map(x=>x.trim()).filter(Boolean);
function cors(origin:string|null){const allowed=origin&&origins.includes(origin)?origin:'';return{...(allowed?{'Access-Control-Allow-Origin':allowed,'Vary':'Origin'}:{}),'Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS','Content-Type':'application/json; charset=utf-8'};}
function reply(body:unknown,status:number,h:Record<string,string>){return new Response(JSON.stringify(body),{status,headers:h});}
serve(async(req)=>{
 const origin=req.headers.get('Origin'),h=cors(origin);
 if(req.method==='OPTIONS')return new Response('ok',{headers:h});
 if(req.method!=='POST')return reply({error:'Method not allowed'},405,h);
 if(origin&&!origins.includes(origin))return reply({error:'Origin not allowed'},403,h);
 const auth=req.headers.get('Authorization');
 if(!auth)return reply({error:'يلزم تسجيل الدخول.'},401,h);
 const url=Deno.env.get('SUPABASE_URL'),anon=Deno.env.get('SUPABASE_ANON_KEY'),service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
 if(!url||!anon||!service)return reply({error:'خدمة الاستوديو غير مكتملة الإعداد على الخادم.'},503,h);
 const identity=createClient(url,anon,{global:{headers:{Authorization:auth}}});
 const{data:{user},error}=await identity.auth.getUser();
 if(error||!user)return reply({error:'جلسة الدخول غير صالحة.'},401,h);
 if(user.app_metadata?.role!=='admin')return reply({error:'هذه المساحة مخصصة لحساب الإدارة.'},403,h);
 let body:any;try{body=await req.json()}catch{return reply({error:'صيغة الطلب غير صحيحة.'},400,h)}
 const request=typeof body?.request==='string'?body.request.trim():'';
 if(request.length<5||request.length>12000)return reply({error:'اكتب طلباً بين 5 و12000 حرف.'},400,h);
 const admin=createClient(url,service,{auth:{autoRefreshToken:false,persistSession:false}});
 const{data,error:insertError}=await admin.from('development_requests').insert({user_id:user.id,request_text:request}).select('id,status,created_at').single();
 if(insertError)return reply({error:'تعذر حفظ طلب التطوير. تأكد من تطبيق migration 0003.'},500,h);
 return reply({id:data.id,status:data.status,created_at:data.created_at,message:'تم تسجيل الطلب في قائمة التطوير. لم يُنفذ تعديل الكود تلقائياً بعد.'},201,h);
});
