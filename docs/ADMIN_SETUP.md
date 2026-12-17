# إعداد الإدارة والاستوديو

## متطلبات Supabase
1. أنشئ مشروع Supabase.
2. أضف `VITE_SUPABASE_URL` و`VITE_SUPABASE_ANON_KEY` إلى إعدادات بناء الواجهة.
3. طبّق ملفات migrations بالترتيب، بما فيها `0003_development_studio.sql`.
4. انشر Edge Functions: `assistant` و`studio`.
5. أضف Secrets التالية إلى إعدادات Edge Functions فقط:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (لا يوضع في تطبيق الهاتف أو الواجهة مطلقاً)
   - `ALLOWED_ORIGINS` بقائمة نطاقات الموقع وأصل Capacitor عند الحاجة.
6. لإتاحة تبويب الاستوديو لحساب المدير، عيّن الدور من SQL Editor في Supabase بعد استبدال البريد ببريد حساب المدير:
   `update auth.users set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb where email = 'ADMIN_EMAIL';`
   سجّل الخروج ثم الدخول مجدداً لتحديث بيانات الجلسة.

## حدود المرحلة الحالية
- واجهة الاستوديو تقبل طلبات المدير وتخزنها عبر Edge Function بعد التحقق من `app_metadata.role=admin`.
- جدول الطلبات غير متاح مباشرة لمستخدمي التطبيق عبر RLS.
- هذه المرحلة تسجل الطلب فقط؛ لا يوجد بعد ربط GitHub OAuth/App أو تنفيذ تلقائي لتعديلات المستودع أو قائمة مراجعة/اعتماد داخل التطبيق.
- المرحلة التالية: ربط GitHub App بصلاحيات محدودة، إنشاء فرع لكل طلب، عرض diff، تشغيل الاختبارات، ثم موافقة المدير قبل الدمج.
- لا تضع أي service role key أو GitHub token أو مفتاح ذكاء اصطناعي داخل تطبيق Android أو ملفات الواجهة.
