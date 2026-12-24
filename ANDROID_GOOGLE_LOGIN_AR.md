# تفعيل تسجيل الدخول الحقيقي بحساب Google داخل تطبيق APK

تم تثبيت وربط إضافة **`@capacitor-firebase/authentication`** الأصلية داخل التطبيق ومسار البناء في **GitHub Actions**.

## ما تحتاجه لتعمل ميزة Google داخل الـ APK نفسه:

1. **ارفع التحديث الحالي إلى GitHub** ودع البناء الجديد يكتمل (ستجد في صفحة ملخص البناء داخل **Actions** بصمة **`SHA1`** جاهزة للنسخ!).
2. افتح **Firebase Console** ← مشروع **`charming-yardage-kv85f`** ← **Project Settings** ← **Add app** ← اختر أيقونة **Android**:
   - **Android package name:** `studio.ai.mahkamat_alzilal_game.twa`
   - **Debug signing certificate SHA-1:** الصق بصمة **`SHA1`** التي ظهرت لك في GitHub Actions.
3. حمّل ملف **`google-services.json`** الذي يعطيه لك Firebase.
4. افتح مستودعك في GitHub (`alattatahmad-max/mahkamat-alzilal-apk`) ← اضغط **Add file** ← **Upload files** وارفع الملف داخل المسار:
   `android-config/google-services.json`
   *(أو أضف محتواه كسرّ `GOOGLE_SERVICES_JSON` في إعدادات المستودع)*.
5. سيبدأ بناء **APK جديد تلقائياً** يفعّل نافذة اختيار حساب Google الأصلية داخل التطبيق!

## ملاحظة مهمة حول ثبات بصمة SHA-1:
لأن خوادم GitHub Actions تنشئ مفتاح debug جديداً في كل بناء، يُفضّل لاحقاً حفظ مفتاح توقيع ثابت داخل أسرار GitHub (`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`) حتى لا تتغيّر بصمة `SHA-1` عند التحديثات القادمة.
