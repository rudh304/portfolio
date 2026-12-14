# صور الأعمال

ضعي الصور الأصلية في هذا المجلد بالأسماء التالية بالضبط، ثم شغّلي:

```bash
npm run images
```

السكربت ينشئ نسخ WebP بعرضين (960 و1920) في `public/work/webp/`، ويحتفظ بالأصل كما هو، ويحذف الـ metadata.

> **الخصوصية:** لا تضعي أبدًا صفحات الغلاف أو صفحات ضبط النسخ، ولا أي صورة فيها أسماء الزميلات أو أرقامهن الجامعية.

## الصور

| الملف | المقاس المقترح | الحالة |
|---|---|---|
| `ai-journey-01-overview.png` | 2870×1645 (16:9 تقريبًا) | ✅ موجودة |
| `ai-journey-02-timeline.png` | 2870×1645 | ✅ موجودة |
| `ai-journey-03-countries.png` | 2870×1645 | ✅ موجودة |
| `ai-journey-04-organizations.png` | 2870×1645 | ✅ موجودة |
| `ai-journey-05-domains.png` | 2870×1645 | ✅ موجودة |
| `ai-journey-06-model-size.png` | 2870×1645 | ✅ موجودة |
| `ai-journey-07-compute.png` | 2870×1645 | ✅ موجودة |
| `ai-journey-08-open-closed.png` | 2870×1645 | ✅ موجودة |
| `ai-journey-09-insights.png` | 2870×1645 | ✅ موجودة |
| `taif-rose-01-performance.jpg` | 1456×818 أو أكبر (16:9) | ✅ موجودة |
| `taif-rose-02-farms.jpg` | 1456×818 أو أكبر (16:9) | ✅ موجودة |
| `rasin-risk-01-register.png` | 1400 عرضًا أو أكبر | ✅ موجودة |
| `rasin-risk-02-heatmap.png` | 1400 عرضًا أو أكبر | ✅ موجودة |
| `rasin-risk-03-summary.png` | 1300 عرضًا أو أكبر | ✅ موجودة |
| `jarir-01-requirements.png` … `jarir-08-employee-ui.png` | 1076×1521 (صفحات A4) | ✅ موجودة (8 صفحات) |
| `under-the-light.png` | 1440×900 | ✅ التُقطت تلقائيًا (`npm run screenshots`) |
| `bi-order.png` | 1440×900 | ✅ التُقطت تلقائيًا |
| `rasin-night.png` | 1440×900 | ✅ التُقطت تلقائيًا |
| `bosla.png` | 1440×900 | ✅ التُقطت تلقائيًا |
| `sanadak.png` | 1440×900 (16:10) | ⏳ اختيارية: غلاف لسندك (مثلًا واجهة من تصميمك) |

بعد إضافة صورة اختيارية: شغّلي `npm run images`، ثم في `src/data/projects.ts` أضيفي `true` كوسيط ثالث، مثل: `pending("sanadak", {...}, true)`. إلى ذلك الحين يظهر مكانها عنصر نائب يحمل اسم الملف.
