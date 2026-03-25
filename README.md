# 🧾 فاتورة ذكية — تطبيق موبايل

## المتطلبات
- Node.js 18+ (حمّله من nodejs.org)
- موبايل Android + تطبيق Expo Go من Play Store

---

## خطوات التشغيل الفوري (Expo Go)

### 1️⃣ ثبّت الـ dependencies
```bash
npm install
```

### 2️⃣ شغّل التطبيق
```bash
npx expo start
```

### 3️⃣ امسح الـ QR Code
افتح تطبيق **Expo Go** على موبايلك وامسح الكود اللي هيظهر في الـ terminal

---

## بناء APK (للتوزيع)

### الطريقة الأولى: EAS Build (الأسهل)
```bash
npm install -g eas-cli
eas login
eas build --platform android --profile preview
```

### الطريقة الثانية: Android Studio
```bash
npx expo prebuild --platform android
# افتح مجلد android/ في Android Studio
# Build > Generate Signed APK
```

---

## مميزات التطبيق
- 📸 تصوير الفاتورة أو اختيارها من الجاليري
- 🤖 تحليل الفاتورة بـ Gemini Vision AI
- 🔍 مطابقة الأصناف مع قاعدة بيانات Supabase
- 💰 حساب الإجمالي مع خيار الخصم
- 📄 تصدير ومشاركة الفاتورة
- 📦 عرض كل الأصناف والأسعار مع بحث وتصفية

---

## البيانات المضمنة في الكود
- Supabase URL + Key ✅
- Gemini API Key ✅

لتغيير أي منهم، عدّل ملف: `lib/config.ts`
