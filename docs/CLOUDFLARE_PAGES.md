# نشر موقع ZOL WIRE على Cloudflare Pages

## إعداد المشروع
- المستودع: novastor444444/zol-wire
- الفرع الإنتاجي: main
- Framework preset: React (Vite)
- Root directory: /
- Build command: npm run build
- Build output directory: dist
- لا تضف أسرار الخادم إلى متغيرات الواجهة.

## الربط الأولي
1. افتح Cloudflare Dashboard ثم Workers & Pages.
2. اختر Create application ثم Pages ثم Import an existing Git repository.
3. اربط حساب GitHub واختر المستودع novastor444444/zol-wire.
4. أدخل الإعدادات أعلاه ثم Save and Deploy.
5. بعد نجاح النشر انسخ نطاق pages.dev الناتج.

## إعدادات البناء
ملف .env.production في جذر المستودع يحتوي إعدادات Supabase العامة المخصصة للواجهة فقط. لا تضف OPENAI_API_KEY أو SUPABASE_SERVICE_ROLE_KEY أو أي GitHub token إلى إعدادات Vite أو ملفات public.

## بعد ظهور النطاق
أضف أصل الموقع فقط إلى Secret باسم ALLOWED_ORIGINS في Supabase Edge Functions. احتفظ أيضاً بـ capacitor://localhost لتطبيق Android. إذا كان هناك نطاق مخصص، أضفه بعد ربطه فعلياً. لا تستخدم رابط GitHub أو Supabase كنطاق للموقع.

## مسار SPA
ملف public/_redirects يوجه المسارات غير الموجودة إلى index.html حتى تعمل واجهة React على Cloudflare Pages.

## ملاحظة
لا يُعد الموقع منشوراً بمجرد إنشاء هذا الدليل أو نجاح GitHub Actions؛ يجب إكمال ربط Cloudflare من لوحة الحساب والتحقق من رابط pages.dev.
