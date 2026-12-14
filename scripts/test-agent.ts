import { ask, SUGGESTIONS } from "../src/agent";
const qs = [
 ...SUGGESTIONS.ar, ...SUGGESTIONS.en,
 "ليش رغد مناسبة لتدريب تعاوني؟","هل عندها خبرة في باور بي اي؟","تعرف بايثون؟","وش سوت في الورد الطائفي؟","كيف اتواصل معها","متى تقدر تبدأ التدريب؟",
 "وش معدلها","عندها شغل في الأمن السيبراني؟","هل تعرف تبرمج مواقع؟","كم راتبها المتوقع؟","السلام عليكم","تعرف تكتب محتوى؟","هل تصمم؟",
 "هل تجيد التقديم والإلقاء؟","وش هواياتها","Does she know SQL?","Where does she live?","Can she write content?","Is she a designer?","Take me to contact",
 "عطني نبذة عنها","وش مشاريعها","هل تعرف BPMN","ودني لقسم المهارات","وش قصة الشعار؟","What does her logo mean?","افتح النقاط الذهبية",
];
let fallbacks = 0;
for (const q of qs){const r=ask(q); if(!r.confident) fallbacks++; console.log(`\nQ: ${q}\n[${r.intent}${r.confident?'':' ✗'}] ${r.text.split('\n').slice(0,2).join(' / ').slice(0,170)}\n   cards=${r.projectIds.join(',')} actions=${JSON.stringify(r.actions)}`);}
console.log(`\n${qs.length} questions, ${fallbacks} honest fallbacks`);
