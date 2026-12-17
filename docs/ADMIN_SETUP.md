# إعداد الإدارة

1. أنشئ مشروع Supabase خاصاً بك.
2. انسخ URL و anon key إلى إعدادات بيئة البناء باسم VITE_SUPABASE_URL وVITE_SUPABASE_ANON_KEY.
3. طبّق migrations الموجودة في supabase/migrations بالترتيب.
4. لا تضع service_role key داخل تطبيق الويب أو Android.
5. انشر Edge Function assistant وأضف مفتاح مزود الذكاء الاصطناعي كـ Secret في Supabase فقط.
