# حالة البناء

- المصدر React + TypeScript + Vite.
- تطبيق Android عبر Capacitor 7.
- GitHub Actions يبني APK تجريبياً عند كل push إلى main أو يدوياً.
- لم يتم تأكيد نجاح البناء حتى يكتمل Workflow وتُراجع نتيجة artifact.
- يتطلب تسجيل الدخول إعداد مشروع Supabase ومتغيري VITE_SUPABASE_URL وVITE_SUPABASE_ANON_KEY وقت البناء.
