# أوربيتا — إدارة محتوى الموقع

الموقع ثنائي اللغة (العربية والإنجليزية). تُدار النصوص والإعدادات من Sveltia CMS، ثم يبني Node.js الصفحات الثابتة في `_site/`. يلزم Node.js 22 أو أحدث، ولا توجد حزم npm لتثبيتها.

## الدخول إلى لوحة التحكم

افتح `/admin/` داخل الموقع: [لوحة أوربيتا](https://youssef-hamed04.github.io/kohly-landing/admin/).

1. يجب أن يكون لحسابك على GitHub حق الكتابة في مستودع `youssef-hamed04/kohly-landing`.
2. أنشئ **Fine-grained personal access token** من إعدادات GitHub ← Developer settings ← Personal access tokens.
3. في Repository access اختر **Only select repositories** وحدد هذا المستودع فقط. في Repository permissions امنح **Contents: Read and write**. تُضاف Metadata للقراءة تلقائيًا؛ لا تحتاج صلاحية Pull requests لهذا الإعداد.
4. اضغط **Sign In with Token** في اللوحة وأدخل الرمز. لا تضع الرمز في ملفات المشروع ولا تشاركه مع الفريق؛ لكل شخص رمزه الخاص.

بعد الحفظ من لوحة الموقع، تُحفظ التغييرات في فرع `main` ويُنشر الموقع تلقائيًا خلال نحو دقيقتين عبر GitHub Actions (الملف `.github/workflows/deploy.yml`). إذا لم تظهر التغييرات، راجع نتيجة التشغيل في تبويب Actions في المستودع.

## ما الذي تعدله الأقسام؟

- **إعدادات الموقع:** رابط الموقع الأساسي، اسم الشعار وصورته، أيقونات المتصفح والتطبيق والمؤسسة، الألوان، البريد وواتساب، روابط الشبكات الاجتماعية ورابط استقبال النموذج. هذه إعدادات مشتركة بين اللغتين. بدون صورة شعار يظهر الرمز الحالي واسم الشعار النصي. اترك رابط النموذج فارغًا لفتح تطبيق بريد الزائر؛ أو أدخل رابط خدمة مثل Formspree.
- **نصوص الصفحات:** اختر العربية أو الإنجليزية وعدّل مجموعات القائمة، المقدمة، عناوين الأقسام، خطوات العمل، التواصل، حقول النموذج ورسائله، التذييل، بيانات البحث والمشاركة وصفحة 404. قوائم أسطر العنوان والخطوات قابلة للإضافة والترتيب.
- **الخدمات:** أضف خدمة أو احذفها أو اسحبها لتغيير ترتيبها. لكل خدمة معرّف رابط فريد وأيقونة مشتركان بين اللغتين، وعنوان ووصف ووسوم واسم مختصر للنموذج مترجمة. تتبع الخدمات المدارية ترتيب صفوف الخدمات تلقائيًا.
- **المشاريع:** أضف الصور والروابط الاختيارية والعنوان والتصنيف والوصف البديل باللغتين. بدون صورة يظهر النص المؤقت. حذف كل المشاريع يخفي قسم الأعمال وروابطه.

اكتب رقم واتساب الدولي بأرقام فقط، مثل `201000000000`، ثم اكتب صيغة العرض بشكل مستقل. معرّفات الخدمات تستخدم حروفًا إنجليزية صغيرة وأرقامًا وشرطات، ويجب ألا تتكرر أو تطابق معرّفات أقسام الصفحة.

## التعديل محليًا

من مجلد المشروع شغّل:

```sh
node scripts/dev.mjs
```

افتح `http://127.0.0.1:8000/admin/` في **Chrome أو Edge**، واختر **Work with Local Repository** ثم اختر مجلد المشروع نفسه. لا تحتاج رمز GitHub في الوضع المحلي. احفظ التغييرات؛ يعيد الخادم البناء تلقائيًا، ثم حدّث صفحة المعاينة:

- العربية: `http://127.0.0.1:8000/`
- الإنجليزية: `http://127.0.0.1:8000/en/`

الحفظ المحلي يغيّر ملفات جهازك فقط؛ النشر يتطلب مراجعة هذه الملفات ودفعها إلى المستودع. أعد تشغيل الأمر إذا عدّلت `scripts/dev.mjs` نفسه. تحتاج لوحة التحكم اتصالًا بالإنترنت لتحميل Sveltia من CDN.

## أماكن الملفات وتغيير النطاق

- `content/settings.json`: الإعدادات المشتركة.
- `content/page.json`: نصوص الصفحات تحت المفتاحين `ar` و`en`.
- `content/services.json` و`content/projects.json`: مصفوفتان مرتبتان؛ كل عنصر يحتوي `ar` و`en`. الحقول المشتركة تُنسخ بين اللغتين تلقائيًا في اللوحة.
- `assets/uploads/`: الملفات المرفوعة؛ تُخزّن مراجعها بصيغة `/assets/uploads/...`. تُحوّل الصور النقطية المدعومة إلى WebP وتُصغّر إلى حد أقصى 1600×1600 مع حفظ النسبة؛ الصور المتحركة مستثناة من التحويل.
- `scripts/templates/`: قالب واحد مشترك للصفحتين وقوالب 404 وملفات محركات البحث.
- `admin/config.yml`: تعريف لوحة التحكم والحقول.
- `_site/`: ناتج مولّد، لا تعدّله ولا تضعه في Git. يتضمن `.nojekyll` ويُعاد إنشاؤه عند كل بناء.

عند الانتقال إلى نطاق خاص، غيّر **رابط الموقع الأساسي** في الإعدادات، مع الشرطة المائلة النهائية `/`. حدّث أيضًا `site_url` و`display_url` في `admin/config.yml`، وأكمل إعداد النطاق وDNS في GitHub Pages. تُشتق روابط المشاركة وJSON-LD و404 وخريطة الموقع وrobots من إعداد رابط الموقع. يعمل `robots.txt` لمحركات البحث عند جذر النطاق فقط.

للبناء والتحقق:

```sh
node scripts/build.mjs
node scripts/check-variants.mjs
node --check assets/js/main.js
node --check assets/js/hero3d.js
node --check scripts/build.mjs
node --check scripts/dev.mjs
```

فحص الحالات الإضافية (`check-variants`) يجرب صورة وشعارًا وخدمة جديدة وألوانًا مختلفة وحماية الروابط والنصوص على نسخة مؤقتة من المحتوى، ثم يعيد بناء المحتوى الأصلي. رسائل فشل البناء تحدد الملف أو الحقل الذي يحتاج تصحيحًا.

## English

Use the site's `/admin/` dashboard and **Sign In with Token**. Create a fine-grained GitHub token limited to `youssef-hamed04/kohly-landing`, with **Contents: Read and write**. Online saves publish in a couple of minutes through the GitHub Actions workflow in `.github/workflows/deploy.yml`.

Run `node scripts/dev.mjs` with Node.js ≥22. In Chrome or Edge, open `http://127.0.0.1:8000/admin/`, choose **Work with Local Repository**, and select this project folder. Local saves rebuild automatically; refresh the preview. Local edits must be reviewed and pushed to publish.

Settings, bilingual page copy, services and projects live in `content/`; uploads live in `assets/uploads/`. `node scripts/build.mjs` generates `_site/` using only Node built-ins. Deploy `_site/`, not the repository root. For a custom domain, update the Site URL setting and `admin/config.yml`'s `site_url`/`display_url`, alongside GitHub Pages domain/DNS settings. `node scripts/check-variants.mjs` exercises uploads, a new service, colors and escaping on temporary content, then restores the seed output.
