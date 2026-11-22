# أوربيتا — الموقع ولوحة التحكم

الموقع ثنائي اللغة (العربية والإنجليزية). المحتوى كله في ملفات `content/`، ويبني Node.js الصفحات الثابتة في `_site/`، ثم ينشرها GitHub Actions على GitHub Pages عند كل تغيير في فرع `main`. يلزم Node.js 22 أو أحدث. الموقع نفسه لا يحتاج أي حزم npm.

- الموقع: https://youssef-hamed04.github.io/kohly-landing/
- لوحة التحكم: `https://orbita-dashboard.<اسم-حسابكم>.workers.dev` (يظهر الرابط بعد أول نشر للوحة؛ اكتبوه هنا)

## لوحة التحكم

لوحة عربية لتعديل كل محتوى الموقع. الدخول بالبريد الإلكتروني: تكتب بريدك فيصلك كود من Cloudflare. لا يدخل إلا من أُضيف بريده في إعدادات Cloudflare Access.

الأقسام:

- **الهوية والشعار:** اسم الشركة، اسم الشعار المكتوب، صورة الشعار، الأيقونات.
- **الألوان:** ألوان الموقع الثمانية. تتغير في الصفحتين وفي مشهد الثري دي.
- **الصفحة الرئيسية:** العنوان الرئيسي، القائمة، عناوين الأقسام، خطوات طريقة العمل، أسفل الصفحة.
- **الخدمات:** إضافة وحذف وترتيب. كل خدمة تظهر في قسم الخدمات وكقمر في المدار بنفس الترتيب.
- **المشاريع:** صورة ورابط واسم وتصنيف. حذف كل المشاريع يخفي قسم الأعمال.
- **التواصل والنموذج:** البريد، واتساب، روابط التواصل الاجتماعي، رابط استقبال النموذج، نصوص النموذج ورسائله.
- **البحث والمشاركة:** عنوان الصفحة ووصفها في جوجل، صورة المشاركة، رابط الموقع.
- **نصوص إضافية:** نصوص قارئ الشاشة، مشهد الثري دي، صفحة 404.

كل نص له خانتان: العربية والإنجليزية. بعد التعديل اضغط **حفظ ونشر**. يظهر التعديل على الموقع خلال دقيقتين تقريبًا، وشريط الحفظ يخبرك عند اكتمال النشر.

لو حفظ شخص آخر تعديلات على نفس المحتوى بعد ما فتحت اللوحة، ترفض اللوحة الحفظ وتطلب إعادة التحميل، حتى لا يضيع تعديل أحد.

الصور: PNG أو JPEG أو WebP أو GIF أو SVG، بحد أقصى 3 ميجابايت بعد المعالجة (SVG: 512 كيلوبايت). صور المشاريع تُحوَّل إلى WebP وتُصغَّر إلى 1600 بكسل تلقائيًا. الشعار والأيقونات وصورة المشاركة تبقى كما رُفعت.

## التعديل على الجهاز

لتعديل المحتوى بدون إنترنت وبدون Cloudflare:

```sh
node dashboard/dev.mjs
```

افتح `http://127.0.0.1:8787/`. الحفظ هنا يكتب في `content/` و`assets/uploads/` على جهازك فقط.

لمعاينة الموقع نفسه:

```sh
node scripts/dev.mjs
```

افتح `http://127.0.0.1:8000/` للعربية و`http://127.0.0.1:8000/en/` للإنجليزية. يعيد الخادم البناء عند أي تغيير؛ حدّث الصفحة.

للنشر بعد التعديل على الجهاز:

```sh
git pull
git add -A
git commit -m "وصف التعديل"
git push
```

نفّذ `git pull` أولًا دائمًا، لأن الحفظ من لوحة التحكم يضيف commits على GitHub.

## إعداد لوحة التحكم على Cloudflare (مرة واحدة)

اللوحة Worker على Cloudflare (الخطة المجانية)، وأمامها Cloudflare Access للدخول بالبريد. عند الحفظ يكتب الـ Worker في هذا المستودع برمز GitHub محفوظ عنده كسر.

1. أنشئ حسابًا مجانيًا على Cloudflare.
2. من مجلد `dashboard`:

   ```sh
   npm install
   npx wrangler login
   npx wrangler deploy
   ```

   يطبع الأمر الأخير رابط اللوحة. اللوحة ترفض كل الطلبات إلى أن تكتمل الخطوات التالية.
3. في لوحة Cloudflare: **Workers & Pages** ← `orbita-dashboard` ← **Settings** ← **Domains & Routes**، وبجوار `workers.dev` اختر **Enable Cloudflare Access**. انسخ قيمة **AUD** التي تظهر، وضعها في `POLICY_AUD` داخل `dashboard/wrangler.jsonc`.
4. في **Zero Trust** ← **Integrations** ← **Identity providers** أضف **One-time PIN**. ثم من **Manage Cloudflare Access** اجعل الـ policy تسمح لبريد كل عضو في الفريق فقط.
5. أنشئ رمز GitHub من نوع fine-grained لهذا المستودع فقط، بصلاحية **Contents: Read and write** وصلاحية **Actions: Read-only**. ثم من مجلد `dashboard`:

   ```sh
   npx wrangler secret put GITHUB_TOKEN
   ```

   والصق الرمز عندما يطلبه الأمر. لا تكتب الرمز في أي ملف.
6. انشر مرة أخرى ليعمل `POLICY_AUD`:

   ```sh
   npx wrangler deploy
   ```

بعد ذلك:

- **إضافة عضو أو حذفه:** عدّل البريد في policy التطبيق داخل Cloudflare Access.
- **انتهاء صلاحية رمز GitHub:** أنشئ رمزًا جديدًا وكرر الخطوة 5.
- **تعديل كود اللوحة:** عدّل الملفات في `dashboard/src/` ثم `npx wrangler deploy` من مجلد `dashboard`.

## أماكن الملفات

- `content/settings.json`: الإعدادات المشتركة بين اللغتين.
- `content/page.json`: نصوص الصفحات تحت المفتاحين `ar` و`en`.
- `content/services.json` و`content/projects.json`: قائمتان مرتبتان؛ كل عنصر فيه `ar` و`en`.
- `assets/uploads/`: الصور المرفوعة من اللوحة.
- `scripts/`: بناء الموقع. `scripts/templates/` قالب واحد للصفحتين وقوالب 404 وملفات محركات البحث. `scripts/validate.mjs` قواعد صحة المحتوى، وتستخدمها اللوحة أيضًا قبل الحفظ.
- `dashboard/src/schema.js`: أقسام اللوحة وحقولها. لإضافة حقل جديد أضفه هنا وفي القالب.
- `dashboard/src/ui/`: واجهة اللوحة. `dashboard/src/api.js` و`store-github.js` و`worker.js`: الحفظ والتحقق والدخول.
- `_site/`: ناتج البناء. لا تعدّله ولا تضعه في Git.

## الانتقال إلى دومين خاص

غيّر **رابط الموقع** من قسم «البحث والمشاركة» في اللوحة، مع `/` في آخره، وأكمل إعداد الدومين في GitHub Pages. روابط المشاركة وبيانات جوجل وصفحة 404 وخريطة الموقع و`robots.txt` تأخذ الرابط من هذا الإعداد.

## الفحص

```sh
node scripts/build.mjs
node scripts/check-variants.mjs
```

الأول يبني الموقع ويرفض المحتوى غير الصالح مع ذكر الحقل. الثاني يجرب صورة وشعارًا وخدمة جديدة وألوانًا مختلفة وحماية الروابط والنصوص على نسخة مؤقتة من المحتوى.

## English

Bilingual static site. Content lives in `content/*.json`; `node scripts/build.mjs` renders `_site/` with Node built-ins only, and GitHub Actions deploys it to GitHub Pages on every push to `main`.

The dashboard is a Cloudflare Worker in `dashboard/`, protected by Cloudflare Access (email one-time code). It reads and writes `content/` and `assets/uploads/` through the GitHub API, one commit per save, and refuses a save when the content changed since it was loaded. The Worker rejects every request until Access is enabled and `POLICY_AUD` is set in `dashboard/wrangler.jsonc`; the GitHub token is a Worker secret (`npx wrangler secret put GITHUB_TOKEN`, fine-grained, this repository only, Contents read/write and Actions read).

Local editing needs neither Cloudflare nor GitHub: `node dashboard/dev.mjs` serves the dashboard at `http://127.0.0.1:8787/` and saves straight to the project files; `node scripts/dev.mjs` previews the site at `http://127.0.0.1:8000/`. Run `git pull` before local edits, since dashboard saves add commits on GitHub.
