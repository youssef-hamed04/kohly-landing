# مدار — الموقع ولوحة التحكم

الموقع ثنائي اللغة (العربية والإنجليزية). المحتوى كله في ملفات `content/`، ويبني Node.js الصفحات الثابتة في `_site/`، ثم ينشرها GitHub Actions على Cloudflare Pages (مشروع `madar-digital`) عند كل تغيير في فرع `main`. يلزم Node.js 22 أو أحدث. الموقع نفسه لا يحتاج أي حزم npm.

- الموقع: https://madar-digital.pages.dev/
- لوحة التحكم: https://orbita-dashboard.orbita-dashboard.workers.dev

## لوحة التحكم

لوحة عربية لتعديل كل محتوى الموقع. الدخول بالبريد الإلكتروني وكلمة المرور، ويبقى الدخول محفوظًا في المتصفح 7 أيام. لا يدخل إلا من أُضيف بالأمر `node users.mjs add` (انظر أسفل). بعد 5 محاولات خاطئة في الدقيقة يتوقف الدخول دقيقة.

الأقسام:

- **الهوية والشعار:** اسم الشركة، اسم الشعار المكتوب، صورة الشعار، الأيقونات.
- **الألوان:** ألوان الموقع الثمانية. تتغير في الصفحتين وفي مشهد الثري دي.
- **الصفحة الرئيسية:** العنوان الرئيسي، القائمة، عناوين الأقسام، خطوات طريقة العمل، أسفل الصفحة.
- **الخدمات:** إضافة وحذف وترتيب. كل خدمة تظهر في قسم الخدمات وكقمر في المدار بنفس الترتيب.
- **المشاريع:** صورة ورابط واسم وتصنيف. حذف كل المشاريع يخفي قسم الأعمال.
- **التواصل والنموذج:** البريد، واتساب، روابط التواصل الاجتماعي، رابط استقبال النموذج، نصوص النموذج ورسائله.
- **البحث والمشاركة:** عنوان الصفحة ووصفها في جوجل، صورة المشاركة، رابط الموقع.
- **نصوص إضافية:** نصوص قارئ الشاشة، مشهد الثري دي، صفحة 404.

كل نص له خانتان: العربية والإنجليزية. اسم الشركة يُكتب مرة واحدة في «الهوية والشعار»؛ في أي نص اكتب `{الاسم}` (أو `{name}` في الإنجليزي) ليظهر مكانه اسم الشركة تلقائيًا. بعد التعديل اضغط **حفظ ونشر**. يظهر التعديل على الموقع خلال دقيقتين تقريبًا، وشريط الحفظ يخبرك عند اكتمال النشر.

لو حفظ شخص آخر تعديلات على نفس المحتوى بعد ما فتحت اللوحة، ترفض اللوحة الحفظ وتطلب إعادة التحميل، حتى لا يضيع تعديل أحد.

الصور: PNG أو JPEG أو WebP أو GIF أو SVG، بحد أقصى 3 ميجابايت بعد المعالجة (SVG: 512 كيلوبايت). صور المشاريع تُحوَّل إلى WebP وتُصغَّر إلى 1600 بكسل تلقائيًا. الشعار والأيقونات وصورة المشاركة تبقى كما رُفعت.

## الهوية البصرية

ملفات هوية مدار في `assets/brand/`: الشعار بالأبيض (`logo-white`) للخلفيات الداكنة وبالكحلي (`logo-navy`) للفاتحة، وأيقونة المتصفح (`favicon`)، ونقشة الرمز (`pattern`) التي تظهر خلف أول الصفحة وقسم التواصل.

- **الألوان:** كحلي مدار `#150D4E`، النيلي الداكن `#181163`، بنفسجي مدار `#401B86`، اللافندر الفاتح `#E8E4F8`، والأبيض. التدرج من الكحلي إلى البنفسجي.
- **الخط:** IBM Plex Sans Arabic بوزنين فقط: 500 للنصوص و700 للعناوين.

الألوان والشعار يُعدَّلان من اللوحة. لوحة التحكم وصفحة الدخول تعرضان الشعار من `assets/brand/` نفسه: أي ملف مكتوب في `dashboard/src/ui/` بالشكل `brand:اسم-الملف` يُضمَّن داخل اللوحة عند `npx wrangler deploy`. صورتا المشاركة `assets/img/og-ar.png` و`og-en.png` بمقاس 1200×630.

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

اللوحة Worker على Cloudflare (الخطة المجانية). عند الحفظ يكتب في هذا المستودع برمز GitHub محفوظ على Cloudflare كسر. كلمات المرور لا تُحفظ في أي مكان؛ يُحفظ منها بصمة (PBKDF2) فقط.

كل الأوامر التالية من مجلد `dashboard`:

```sh
cd dashboard
npm install
npx wrangler login
```

1. **نشر اللوحة:** `npx wrangler deploy`. يطبع الأمر رابط اللوحة. حتى تضيف أول مستخدم تعرض اللوحة رسالة «not set up yet» فقط.
2. **إضافة مستخدم:** `node users.mjs add الإيميل` ثم اكتب كلمة المرور مرتين (12 حرفًا على الأقل؛ لا تظهر وأنت تكتبها). أول مرة ينشئ الأمر أيضًا مفتاح الجلسات.
3. **رمز GitHub:** أنشئ رمز fine-grained لهذا المستودع فقط، بصلاحية **Contents: Read and write** وصلاحية **Actions: Read-only**، ثم:

   ```sh
   npx wrangler secret put GITHUB_TOKEN
   ```

   والصق الرمز عندما يطلبه الأمر. لا تكتب الرمز في أي ملف.

بعد ذلك:

- **إضافة عضو أو تغيير كلمة مروره:** `node users.mjs add الإيميل`.
- **حذف عضو:** `node users.mjs remove الإيميل`. يخرج من اللوحة فورًا.
- **قائمة الأعضاء:** `node users.mjs list`.
- **انتهاء صلاحية رمز GitHub:** أنشئ رمزًا جديدًا وكرر الخطوة 3.
- **تعديل كود اللوحة:** عدّل الملفات في `dashboard/src/` ثم `npx wrangler deploy`.

الأمر `users.mjs` يحفظ قائمة الأعضاء (البصمات فقط) في `dashboard/.users.json` على جهازك، ولا يُرفع على Git. لو ضاع الملف، أضف كل الأعضاء من جديد.

## نشر الموقع على Cloudflare Pages (مرة واحدة)

1. **رمز Cloudflare:** من Cloudflare افتح My Profile → API Tokens → Create Token → Create Custom Token. اختر الصلاحية Account → Cloudflare Pages → Edit، لهذا الحساب فقط، ثم انسخ الرمز.
2. **أسرار المستودع:** من المستودع على GitHub افتح Settings → Secrets and variables → Actions → New repository secret. أضف `CLOUDFLARE_API_TOKEN` وضع فيه الرمز، ثم أضف `CLOUDFLARE_ACCOUNT_ID` وضع فيه Account ID الذي يظهر بالأمر `npx wrangler whoami` من مجلد `dashboard`، أو في الصفحة الرئيسية للحساب في لوحة Cloudflare.

لا تكتب الرمز في أي ملف. بدون هذين السرّين تفشل كل عملية نشر برسالة تذكر اسميهما.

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

غيّر **رابط الموقع** من قسم «البحث والمشاركة» في اللوحة، مع `/` في آخره، وأكمل إعداد الدومين من مشروع `madar-digital` في Cloudflare Pages (Custom domains). روابط المشاركة وبيانات جوجل وصفحة 404 وخريطة الموقع و`robots.txt` تأخذ الرابط من هذا الإعداد.

## الفحص

```sh
node scripts/build.mjs
node scripts/check-variants.mjs
```

الأول يبني الموقع ويرفض المحتوى غير الصالح مع ذكر الحقل. الثاني يجرب صورة وشعارًا وخدمة جديدة وألوانًا مختلفة وحماية الروابط والنصوص على نسخة مؤقتة من المحتوى.

## English

Bilingual static site. Content lives in `content/*.json`; `node scripts/build.mjs` renders `_site/` with Node built-ins only, and GitHub Actions deploys `_site/` to the Cloudflare Pages project `madar-digital` with `wrangler pages deploy` on every push to `main`. It needs the `CLOUDFLARE_API_TOKEN` (Cloudflare Pages: Edit) and `CLOUDFLARE_ACCOUNT_ID` repository secrets.

The dashboard is a Cloudflare Worker in `dashboard/` with its own email and password sign-in (PBKDF2-SHA256 hashes in the `USERS` secret, HMAC-signed `__Host-` session cookies, 5 attempts a minute per IP and per email). Manage users with `node users.mjs add|remove|list <email>`. It reads and writes `content/` and `assets/uploads/` through the GitHub API, one commit per save, and refuses a save when the content changed since it was loaded. It shows only a setup notice until the first user is added; the GitHub token is a Worker secret (`npx wrangler secret put GITHUB_TOKEN`, fine-grained, this repository only, Contents read/write and Actions read).

Madar brand files (logo, icon, symbol pattern) live in `assets/brand/`. The dashboard embeds any file its UI references as `brand:<file>` when it is bundled, so it always shows the site's logo.

Local editing needs neither Cloudflare nor GitHub: `node dashboard/dev.mjs` serves the dashboard at `http://127.0.0.1:8787/` and saves straight to the project files; `node scripts/dev.mjs` previews the site at `http://127.0.0.1:8000/`. Run `git pull` before local edits, since dashboard saves add commits on GitHub.
