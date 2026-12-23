# بناء تطبيق Android المستقل (محكمة الظلال)

تم تجهيز المشروع عبر **Capacitor** ليعمل كتطبيق Android رسمي ومستقل تماماً (**جميع ملفات اللعبة والصور والصوتيات مدمجة داخل ملف الـ APK** ولا يفتح موقع ويب أو شريط متصفح).

## الطريقة الأسهل (من الهاتف بدون كمبيوتر عبر GitHub)

1. ارفع المشروع إلى مستودع **GitHub** (اطلب في المحادثة إظهار زر **GitHub** إن أردت).
2. بعد رفع المشروع، افتح مستودعك في GitHub ثم انتقل إلى تبويب **Actions**.
3. اختر **Build Standalone Android APK** (يعمل تلقائياً أو بالضغط على **Run workflow**).
4. بعد دقيقتين، اضغط على آخر تشغيل ناجح وحمّل ملف **`mahkamat-alzilal-standalone-apk`** — ستحصل على ملف **APK** جاهز للتثبيت المباشر على هاتفك!

## الطريقة الثانية (عبر Android Studio على الكمبيوتر)

```bash
npm install
npm run android:init
npm run android:open
```

ثم من داخل Android Studio:
- اختر **Build → Build Bundle(s) / APK(s) → Build APK(s)** لتوليد ملف APK.
- أو **Build → Generate Signed Bundle / APK** لتوليد نسخة رسمية موقّعة لرفعها على متجر Google Play أو Uptodown.

## معلومات التطبيق

- **اسم التطبيق:** محكمة الظلال
- **معرّف الحزمة (`appId`):** `studio.ai.mahkamat_alzilal_game.twa`
- **وضع التشغيل:** تطبيق مستقل مدمج بالكامل (`dist/`) بدون فتح رابط موقع خارجي.
- **ملاحظة حول تسجيل الدخول بحساب Google داخل APK مستقل:** يعمل تسجيل الدخول بحساب Google مباشرةً على نسخة الويب ونسخة TWA، بينما يتطلب التطبيق المستقل الموقّع إضافة إضافة Firebase الأصلية (`@capacitor-firebase/authentication`) وإضافة بصمة `SHA-1` الخاصة بمفتاح التوقيع في إعدادات Firebase Console.
