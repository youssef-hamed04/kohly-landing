// What the dashboard edits and how its forms are laid out. The worker sends this
// to the UI with the content, so both sides share one definition.
//
// Content files (see content/*.json and scripts/validate.mjs):
//   settings  – shared values:            settings[...path][key]
//   page      – texts, one copy per lang: page.ar[...path][key], page.en[...path][key]
//   services, projects – arrays of items: item.ar[key], item.en[key]
//
// Field types: text (one line), textarea, url, email, color (#RRGGBB), image
// (path like /assets/uploads/x.webp), icon (a key of `icons`), strings (list of
// one-line texts), list (list of objects described by `fields`).
// Fields are required unless `optional: true`. In a `page` group and in a
// collection every field is bilingual, except collection fields marked
// `shared: true`, which hold one value stored identically in both languages.

export const icons = [
  { key: 'brand-identity', label: 'هوية بصرية' },
  { key: 'social-media', label: 'سوشيال ميديا' },
  { key: 'ui-ux', label: 'واجهات وتجربة المستخدم' },
  { key: 'web-development', label: 'تطوير الويب' },
  { key: 'mobile-apps', label: 'تطبيقات الموبايل' },
  { key: 'ongoing-support', label: 'دعم مستمر' },
  { key: 'video', label: 'فيديو وحركة' },
  { key: 'marketing', label: 'تسويق' },
  { key: 'search', label: 'محركات البحث' },
  { key: 'cart', label: 'تجارة إلكترونية' },
  { key: 'camera', label: 'تصوير' },
  { key: 'pen', label: 'كتابة محتوى' },
];

const color = (key, label, hint) => ({ key, label, hint, type: 'color' });

export const sections = [
  {
    id: 'identity',
    title: 'الهوية والشعار',
    groups: [
      {
        title: 'اسم الشركة',
        file: 'page',
        fields: [
          { key: 'brand_name', label: 'اسم الشركة', type: 'text', hint: 'اكتبه هنا مرة واحدة. أي نص في اللوحة فيه {الاسم} (أو {name} في الإنجليزي) يظهر فيه اسم الشركة تلقائيًا، وكذلك الشعار المكتوب لو تركته فارغًا.' },
        ],
      },
      {
        title: 'الشعار',
        file: 'settings',
        fields: [
          { key: 'wordmark', label: 'اسم الشعار المكتوب', type: 'text', optional: true, hint: 'اختياري. يظهر نصًا مكان صورة الشعار إذا لم توجد صورة. لو تركته فارغًا يظهر اسم الشركة بالإنجليزي.' },
          { key: 'logo_image', label: 'صورة الشعار', type: 'image', optional: true, hint: 'اختياري. ارفع الشعار الكامل بلون أبيض وخلفية شفافة (SVG أو PNG أو WebP)، لأن خلفية الموقع داكنة. يظهر بارتفاع 44 بكسل أعلى الصفحة و56 بكسل في آخرها.' },
        ],
      },
      {
        title: 'الأيقونات',
        file: 'settings',
        fields: [
          { key: 'favicon', label: 'أيقونة المتصفح', type: 'image', optional: true, hint: 'تظهر في تبويب المتصفح. يفضّل SVG أو PNG مربع.' },
          { key: 'app_icon', label: 'أيقونة الموبايل', type: 'image', optional: true, hint: 'تظهر عند حفظ الموقع على الشاشة الرئيسية للآيفون. صورة مربعة 180×180 أو أكبر.' },
          { key: 'organization_icon', label: 'شعار جوجل', type: 'image', optional: true, hint: 'صورة مربعة يستخدمها جوجل لشعار الشركة في نتائج البحث. 512×512 أو أكبر.' },
        ],
      },
    ],
  },
  {
    id: 'colors',
    title: 'الألوان',
    groups: [
      {
        title: 'ألوان الموقع',
        file: 'settings',
        path: ['colors'],
        hint: 'تتغير الألوان في الصفحتين ومشهد الثري دي. تأكد أن النص يظل واضحًا على الخلفيات.',
        fields: [
          color('ink', 'الخلفية الأساسية', 'خلفية الصفحة ولون شريط المتصفح على الموبايل.'),
          color('navy_900', 'النيلي الداكن', 'خلفية قسمي طريقة العمل والأعمال.'),
          color('navy_800', 'لون البطاقات', 'البطاقات ونموذج التواصل وطبقات الثري دي.'),
          color('navy_600', 'بنفسجي العلامة', 'الخطوط الفاصلة وأحد ألوان العلامة.'),
          color('line_strong', 'لون الحدود', 'حدود الحقول والأزرار الثانوية.'),
          color('cobalt', 'البنفسجي الأساسي', 'الأيقونات والروابط في الأقسام الفاتحة.'),
          color('sky', 'اللافندر الفاتح', 'الأزرار الرئيسية واللمسات الفاتحة والمدار.'),
          color('paper', 'الخلفية الفاتحة', 'خلفية قسم الخدمات.'),
        ],
      },
    ],
  },
  {
    id: 'home',
    title: 'الصفحة الرئيسية',
    groups: [
      {
        title: 'أول الصفحة',
        file: 'page',
        path: ['hero'],
        fields: [
          { key: 'lines', label: 'العنوان الرئيسي', type: 'strings', min: 1, addLabel: 'إضافة سطر', hint: 'كل سطر يظهر في سطر منفصل.' },
          { key: 'lead', label: 'النص التعريفي', type: 'textarea' },
          { key: 'primary', label: 'الزر الرئيسي', type: 'text' },
          { key: 'secondary', label: 'الزر الثانوي', type: 'text' },
        ],
      },
      {
        title: 'القائمة العلوية',
        file: 'page',
        path: ['navigation'],
        fields: [
          { key: 'services', label: 'رابط الخدمات', type: 'text' },
          { key: 'process', label: 'رابط طريقة العمل', type: 'text' },
          { key: 'work', label: 'رابط الأعمال', type: 'text' },
          { key: 'language', label: 'رابط اللغة الأخرى', type: 'text' },
          { key: 'cta', label: 'زر بدء المشروع', type: 'text' },
          { key: 'menu', label: 'زر القائمة على الموبايل', type: 'text' },
        ],
      },
      {
        title: 'قسم الخدمات',
        file: 'page',
        path: ['services'],
        hint: 'الخدمات نفسها تُعدّل من قسم «الخدمات».',
        fields: [
          { key: 'title', label: 'العنوان', type: 'text' },
          { key: 'intro', label: 'النص التمهيدي', type: 'textarea' },
        ],
      },
      {
        title: 'طريقة العمل',
        file: 'page',
        path: ['process'],
        fields: [
          { key: 'title', label: 'العنوان', type: 'text' },
          { key: 'intro', label: 'النص التمهيدي', type: 'textarea' },
          {
            key: 'steps',
            label: 'الخطوات',
            type: 'list',
            min: 1,
            addLabel: 'إضافة خطوة',
            itemLabel: 'title',
            hint: 'تُرقّم الخطوات تلقائيًا بالترتيب.',
            fields: [
              { key: 'title', label: 'اسم الخطوة', type: 'text' },
              { key: 'text', label: 'الشرح', type: 'textarea' },
            ],
          },
        ],
      },
      {
        title: 'قسم الأعمال',
        file: 'page',
        path: ['work'],
        hint: 'المشاريع نفسها تُعدّل من قسم «المشاريع».',
        fields: [
          { key: 'title', label: 'العنوان', type: 'text' },
          { key: 'intro', label: 'النص التمهيدي', type: 'textarea' },
          { key: 'placeholder', label: 'نص مكان الصورة', type: 'text', hint: 'يظهر داخل بطاقة المشروع الذي ليس له صورة.' },
        ],
      },
      {
        title: 'أسفل الصفحة',
        file: 'page',
        path: ['footer'],
        fields: [
          { key: 'tagline', label: 'النبذة', type: 'textarea' },
          { key: 'copyright', label: 'نص حقوق النشر', type: 'text', hint: 'يظهر بعد السنة واسم الشركة.' },
        ],
      },
    ],
  },
  {
    id: 'services',
    title: 'الخدمات',
    collection: 'services',
    itemLabel: 'title',
    addLabel: 'إضافة خدمة',
    hint: 'كل خدمة تظهر في قسم الخدمات وكقمر في المدار، بنفس الترتيب.',
    fields: [
      { key: 'title', label: 'اسم الخدمة', type: 'text' },
      { key: 'icon', label: 'الأيقونة', type: 'icon', shared: true },
      { key: 'description', label: 'الوصف', type: 'textarea' },
      { key: 'tags', label: 'الوسوم', type: 'strings', min: 1, addLabel: 'إضافة وسم' },
      { key: 'form_label', label: 'الاسم في نموذج التواصل', type: 'text', optional: true, hint: 'اختياري. اتركه فارغًا لو لا تريد هذه الخدمة ضمن اختيارات النموذج.' },
      { key: 'id', label: 'رابط الخدمة', type: 'text', shared: true, pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$', patternMessage: 'استخدم حروفًا إنجليزية صغيرة وأرقامًا وشرطات فقط، مثل web-design.', hint: 'اسم قصير بالإنجليزية يصبح رابط الخدمة في الصفحة، مثل web-design. لا يتكرر.' },
    ],
  },
  {
    id: 'projects',
    title: 'المشاريع',
    collection: 'projects',
    itemLabel: 'title',
    addLabel: 'إضافة مشروع',
    hint: 'لو حذفت كل المشاريع يختفي قسم الأعمال من الصفحة.',
    fields: [
      { key: 'title', label: 'اسم المشروع', type: 'text' },
      { key: 'category', label: 'التصنيف', type: 'text', hint: 'مثل: هوية بصرية، تطبيق موبايل.' },
      { key: 'image', label: 'صورة المشروع', type: 'image', shared: true, optional: true, hint: 'تظهر بنسبة 4:3. الصور الكبيرة تُصغّر تلقائيًا قبل الرفع.' },
      { key: 'image_alt', label: 'وصف الصورة', type: 'text', optional: true, hint: 'مطلوب لو أضفت صورة: جملة قصيرة تصف محتواها لمن لا يرى الصورة.' },
      { key: 'link', label: 'رابط المشروع', type: 'url', shared: true, optional: true, hint: 'اختياري. يبدأ بـ https://' },
    ],
  },
  {
    id: 'contact',
    title: 'التواصل والنموذج',
    groups: [
      {
        title: 'بيانات التواصل',
        file: 'settings',
        path: ['contact'],
        fields: [
          { key: 'email', label: 'البريد الإلكتروني', type: 'email', hint: 'يظهر في الصفحة وتصل عليه رسائل النموذج لو لم يكن له رابط استقبال.' },
          { key: 'whatsapp_number', label: 'رقم واتساب للرابط', type: 'text', pattern: '^[0-9]+$', patternMessage: 'أرقام فقط بدون + أو مسافات، مثل 201001234567.', hint: 'بالصيغة الدولية بدون + أو مسافات، مثل 201001234567.' },
          { key: 'whatsapp_display', label: 'رقم واتساب كما يظهر', type: 'text', hint: 'مثل +20 100 123 4567.' },
        ],
      },
      {
        title: 'روابط التواصل الاجتماعي',
        file: 'settings',
        fields: [
          {
            key: 'social',
            label: 'الروابط',
            type: 'list',
            addLabel: 'إضافة رابط',
            itemLabel: 'label',
            hint: 'تظهر أسفل الصفحة ويستخدمها جوجل للتعرف على حساباتكم.',
            fields: [
              { key: 'label', label: 'اسم المنصة', type: 'text', hint: 'مثل Behance أو Instagram.' },
              { key: 'url', label: 'الرابط', type: 'url' },
            ],
          },
        ],
      },
      {
        title: 'استقبال رسائل النموذج',
        file: 'settings',
        fields: [
          { key: 'form_endpoint', label: 'رابط استقبال النموذج', type: 'url', optional: true, hint: 'رابط من خدمة مثل Formspree. لو تركته فارغًا يفتح النموذج تطبيق البريد عند الزائر.' },
        ],
      },
      {
        title: 'نصوص قسم التواصل',
        file: 'page',
        path: ['contact'],
        fields: [
          { key: 'title', label: 'العنوان', type: 'text' },
          { key: 'intro', label: 'النص التمهيدي', type: 'textarea' },
          { key: 'email_label', label: 'كلمة «البريد الإلكتروني»', type: 'text' },
          { key: 'whatsapp_label', label: 'كلمة «واتساب»', type: 'text' },
          { key: 'location_label', label: 'كلمة «المكان»', type: 'text' },
          { key: 'location', label: 'المكان', type: 'text' },
        ],
      },
      {
        title: 'حقول النموذج',
        file: 'page',
        path: ['form'],
        fields: [
          { key: 'name_label', label: 'حقل الاسم', type: 'text' },
          { key: 'name_error', label: 'خطأ الاسم', type: 'text' },
          { key: 'email_label', label: 'حقل البريد', type: 'text' },
          { key: 'email_hint', label: 'مثال البريد', type: 'text' },
          { key: 'email_error', label: 'خطأ البريد', type: 'text' },
          { key: 'phone_label', label: 'حقل الهاتف', type: 'text' },
          { key: 'legend', label: 'سؤال اختيار الخدمة', type: 'text' },
          { key: 'not_sure', label: 'خيار «لست متأكدًا»', type: 'text' },
          { key: 'message_label', label: 'حقل تفاصيل المشروع', type: 'text' },
          { key: 'message_hint', label: 'تلميح التفاصيل', type: 'text' },
          { key: 'message_error', label: 'خطأ التفاصيل', type: 'text' },
          { key: 'submit', label: 'زر الإرسال', type: 'text' },
        ],
      },
      {
        title: 'رسائل بعد الإرسال',
        file: 'page',
        path: ['messages'],
        fields: [
          { key: 'success', label: 'تم الإرسال', type: 'text' },
          { key: 'failure', label: 'تعذّر الإرسال', type: 'text', hint: 'يُضاف البريد الإلكتروني بعد هذا النص، فاترك مسافة في آخره.' },
          { key: 'mail', label: 'فتح تطبيق البريد', type: 'text' },
          { key: 'subject', label: 'عنوان رسالة البريد', type: 'text', hint: 'يُضاف اسم الزائر بعد هذا النص، فاترك مسافة في آخره.' },
          { key: 'fields', label: 'أسماء الحقول في رسالة البريد', type: 'strings', min: 5, max: 5, hint: 'خمسة أسماء بالترتيب: الاسم، البريد، الهاتف، الخدمات، التفاصيل.' },
        ],
      },
    ],
  },
  {
    id: 'seo',
    title: 'البحث والمشاركة',
    groups: [
      {
        title: 'جوجل ومعاينة الروابط',
        file: 'page',
        path: ['seo'],
        hint: 'اكتب {الاسم} (أو {name} في الإنجليزي) في أي نص ليظهر مكانه اسم الشركة.',
        fields: [
          { key: 'title', label: 'عنوان الصفحة', type: 'text', hint: 'يظهر في تبويب المتصفح ونتائج جوجل.' },
          { key: 'description', label: 'وصف الصفحة', type: 'textarea', hint: 'يظهر تحت العنوان في نتائج جوجل. جملة أو جملتان.' },
          { key: 'share_image', label: 'صورة المشاركة', type: 'image', hint: 'تظهر عند إرسال رابط الموقع على واتساب أو لينكدإن. المقاس 1200×630.' },
          { key: 'share_alt', label: 'وصف صورة المشاركة', type: 'text' },
          { key: 'organization_description', label: 'وصف الشركة لجوجل', type: 'textarea' },
        ],
      },
      {
        title: 'رابط الموقع',
        file: 'settings',
        fields: [
          { key: 'site_url', label: 'رابط الموقع', type: 'url', hint: 'غيّره فقط عند نقل الموقع إلى دومين خاص. يجب أن ينتهي بـ /' },
        ],
      },
    ],
  },
  {
    id: 'more',
    title: 'نصوص إضافية',
    groups: [
      {
        title: 'قارئ الشاشة',
        file: 'page',
        path: ['navigation'],
        hint: 'نصوص لا تظهر غالبًا، يقرؤها قارئ الشاشة لمن لا يرى.',
        fields: [
          { key: 'skip', label: 'رابط تخطي المحتوى', type: 'text' },
          { key: 'label', label: 'اسم القائمة', type: 'text' },
        ],
      },
      {
        title: 'مشهد الثري دي',
        file: 'page',
        path: ['hero'],
        fields: [
          { key: 'visual_label', label: 'وصف المشهد لقارئ الشاشة', type: 'text' },
          { key: 'layer_2', label: 'اسم الطبقة العليا', type: 'text' },
          { key: 'layer_1', label: 'اسم الطبقة الوسطى', type: 'text' },
          { key: 'layer_0', label: 'اسم الطبقة السفلى', type: 'text' },
          { key: 'moons_label', label: 'اسم قائمة الأقمار لقارئ الشاشة', type: 'text' },
          { key: 'pause', label: 'زر إيقاف الحركة', type: 'text' },
          { key: 'play', label: 'زر تشغيل الحركة', type: 'text' },
        ],
      },
      {
        title: 'حقل مكافحة الرسائل الآلية',
        file: 'page',
        path: ['form'],
        fields: [
          { key: 'honeypot', label: 'اسم الحقل المخفي', type: 'text', hint: 'حقل مخفي يملؤه المرسلون الآليون فقط. لا يحتاج تعديلًا غالبًا.' },
        ],
      },
      {
        title: 'صفحة غير موجودة (404)',
        file: 'page',
        path: ['not_found'],
        fields: [
          { key: 'title', label: 'عنوان التبويب', type: 'text' },
          { key: 'heading', label: 'العنوان الظاهر', type: 'text' },
          { key: 'text', label: 'النص', type: 'textarea' },
          { key: 'home', label: 'زر الرجوع للرئيسية', type: 'text' },
        ],
      },
    ],
  },
];
