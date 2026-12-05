'use strict';

const { Telegraf } = require('telegraf');

/* ====================== الإعدادات ====================== */

// التوكن الاحتياطي (fallback). اتركه فارغًا إذا كان المستودع عامًا،
// وإذا كان المستودع خاصًا فقط يمكنك وضع التوكن هنا.
const FALLBACK_TOKEN = '';

const BOT_TOKEN = process.env.BOT_TOKEN || 9214235574:AAHW4HI1S4uJ9DJENDBkQXwX0YCAzWtuvq0;
const ADMIN_ID = Number(process.env.ADMIN_ID || 5748925491);
const COOLDOWN_MS = 20 * 60 * 1000; // 20 دقيقة
const RUN_MS = Number(process.env.RUN_MINUTES || 350) * 60 * 1000;

if (!BOT_TOKEN) {
  console.error('BOT_TOKEN غير موجود. أضفه في GitHub Secrets باسم BOT_TOKEN.');
  process.exit(1);
}

const bot = new Telegraf(BOT_TOKEN);

/* ====================== تطبيع النص العربي ====================== */

function normalize(input = '') {
  return String(input)
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '') // التشكيل والتطويل
    .replace(/[أإآٱ]/g, 'ا') // توحيد الهمزات
    .replace(/ى/g, 'ي') // الألف المقصورة
    .replace(/ة/g, 'ه') // التاء المربوطة
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[^\u0621-\u064Aa-z0-9\s]/g, ' ') // إزالة الرموز
    .replace(/([\u0621-\u064Aa-z])\1+/g, '$1') // تقليل تكرار الحروف
    .replace(/\s+/g, ' ')
    .trim();
}

/* ====================== الكلمات المفتاحية والردود ====================== */

const RULES = [
  {
    name: 'urgent',
    keys: [
      'ضروري', 'ضروره', 'مستعجل', 'عاجل', 'طارئ', 'طاريء', 'الحقني', 'الحقوني',
      'بسرعه', 'ارجوك', 'ارجوكم', 'محتاج ضروري', 'في موضوع مهم', 'موضوع مهم',
      'امر مهم', 'الحق', 'ضروري جدا',
    ],
    replies: [
      'وصلتني رسالتك وشفت إنها مستعجلة، برد عليك أول ما أفضى إن شاء الله.',
      'تمام، فهمت إنه ضروري. أول ما أفضى بكلمك على طول.',
      'وصلت رسالتك، وبعطيها أولوية وأرد عليك بأقرب وقت.',
    ],
  },
  {
    name: 'price',
    keys: [
      'كم السعر', 'السعر', 'اسعار', 'الاسعار', 'بكم', 'بكام', 'بقد ايش', 'بقديش',
      'بكم هذا', 'كم ثمنه', 'ثمن', 'كم الثمن', 'كم تكلف', 'تكلفه', 'التكلفه',
      'كم المبلغ', 'كم الحساب', 'كم حقه', 'كم حق', 'كم يكلف', 'قيمته', 'كم قيمه',
      'كم المطلوب', 'ايش السعر', 'كم تاخذ', 'كم تاخذوا',
    ],
    replies: [
      'هلا، بالنسبة للسعر برد عليك بالتفصيل أول ما أفضى إن شاء الله.',
      'وصلني سؤالك عن السعر، بوافيك بالتفاصيل بعد شوية.',
      'تمام، الأسعار بقولك عليها أول ما أرجع للمحادثة.',
    ],
  },
  {
    name: 'location',
    keys: [
      'وين مكانك', 'وين مكانكم', 'وين الموقع', 'الموقع', 'العنوان', 'عنوانكم',
      'وين تسكن', 'وين المحل', 'وين المكتب', 'فين مكانك', 'فين المكان', 'مكانكم وين',
      'وين انتم', 'وين موقعكم', 'اللوكيشن', 'لوكيشن', 'وين الدوام', 'وين مقركم',
      'وين انت ساكن',
    ],
    replies: [
      'هلا، بارسل لك الموقع والعنوان أول ما أفضى إن شاء الله.',
      'وصل سؤالك عن المكان، برد عليك وأحدد لك الموقع بعد شوية.',
    ],
  },
  {
    name: 'contact',
    keys: [
      'رقمك', 'رقمكم', 'اعطني رقم', 'رقم الواتس', 'واتس', 'واتساب', 'الواتساب',
      'كلمني', 'كلمني خاص', 'اتصل', 'اتصال', 'مكالمه', 'ابغى اكلمك', 'ابي اكلمك',
      'اريد اكلمك', 'رقم تلفون', 'رقم جوال', 'تلفون', 'جوالك', 'اتصل بك',
    ],
    replies: [
      'هلا، الحين مو فاضي للاتصال، اكتب لي هنا وأرد عليك أول ما أفضى.',
      'وصلت رسالتك، اكتب طلبك هنا وبرد عليك بأقرب وقت إن شاء الله.',
    ],
  },
  {
    name: 'request',
    keys: [
      'ابغى', 'ابي', 'ابا', 'ابغا', 'اريد', 'ودي', 'حاب', 'حابب', 'محتاج',
      'احتاج', 'عندي طلب', 'عندي موضوع', 'عندي سؤال', 'استفسار', 'اسال', 'اسأل',
      'سؤال', 'ممكن', 'لو سمحت', 'من فضلك', 'تقدر', 'تقدروا', 'عندكم', 'عندك',
      'متوفر', 'موجود عندكم', 'تخدمني', 'خدمه', 'الخدمه', 'طلب', 'اطلب',
    ],
    replies: [
      'هلا، وصل طلبك. برد عليك بالتفصيل أول ما أفضى إن شاء الله.',
      'تمام، شفت رسالتك وأرجع لك بالرد بأقرب وقت.',
      'أهلين، وصلت رسالتك وبرد عليك بعد شوية.',
    ],
  },
  {
    name: 'availability',
    keys: [
      'موجود', 'متواجد', 'فاضي', 'انت هنا', 'انتم هنا', 'هل انت موجود', 'حاضر',
      'وينك', 'وينكم', 'فينك', 'فين انت', 'وين انت', 'وين رحت', 'رد علي', 'ردوا',
      'رد', 'مشغول', 'نايم', 'صاحي', 'في احد', 'فيه احد', 'احد هنا', 'اي احد',
    ],
    replies: [
      'هلا، أنا مشغول شوية، أول ما أفضى برد عليك.',
      'أهلين، الحين مو قدامي الجوال، برد عليك بعد شوية إن شاء الله.',
      'وصلت رسالتك، شوية وأرجع لك.',
    ],
  },
  {
    name: 'thanks',
    keys: [
      'شكرا', 'شكرا لك', 'شكرا جزيلا', 'مشكور', 'مشكوره', 'يعطيك العافيه',
      'الله يعطيك العافيه', 'جزاك الله خير', 'جزاكم الله خير', 'بارك الله فيك',
      'الله يبارك فيك', 'تسلم', 'تسلم ايدك', 'يسلمو', 'يسلموا', 'يا عسل', 'ما قصرت',
      'ماقصرت', 'الله يجزيك', 'كثر خيرك', 'ممتن', 'thanks', 'thx', 'thank you',
    ],
    replies: [
      'الله يسلمك، العفو.',
      'حياك الله، ما سوينا إلا الواجب.',
      'العفو، في أي وقت.',
    ],
  },
  {
    name: 'bye',
    keys: [
      'مع السلامه', 'في امان الله', 'بامان الله', 'تصبح على خير', 'تصبحوا على خير',
      'الله يسلمك', 'اشوفك', 'نشوفك', 'الى اللقاء', 'سلام', 'باي', 'bye',
      'يلا سلام', 'نلتقي', 'اشوفك بعدين',
    ],
    replies: [
      'الله يسلمك، في أمان الله.',
      'تصبح على خير، الله معك.',
      'مع السلامة، نتواصل.',
    ],
  },
  {
    name: 'greeting',
    keys: [
      'السلام عليكم', 'سلام عليكم', 'سلام عليكم ورحمه الله', 'وعليكم السلام',
      'هلا', 'هلا والله', 'يا هلا', 'اهلا', 'اهلين', 'اهلا وسهلا', 'مرحبا',
      'مرحبتين', 'هلا بك', 'حياك', 'حياك الله', 'حيا الله', 'صباح الخير',
      'صباح النور', 'مساء الخير', 'مساء النور', 'هاي', 'هلو', 'هلاو', 'hi',
      'hello', 'كيفك', 'كيف حالك', 'كيف الحال', 'كيفكم', 'كيف الاحوال',
      'شخبارك', 'شلونك', 'ايش اخبارك', 'ايش الاخبار', 'اخبارك', 'ايش حالك',
      'كيف اصبحت', 'كيف امسيت', 'عساك طيب', 'طمني عنك', 'يا مرحبا',
    ],
    replies: [
      'وعليكم السلام، هلا والله. أنا مشغول شوية وبرد عليك أول ما أفضى.',
      'هلا والله، حياك. وصلت رسالتك وبرد عليك بعد شوية.',
      'أهلين، الحمد لله بخير. أرجع لك بأقرب وقت إن شاء الله.',
    ],
  },
];

const GENERIC_REPLIES = [
  'هلا، وصلت رسالتك وبرد عليك أول ما أفضى إن شاء الله.',
  'أهلين، شفت رسالتك وأرجع لك بأقرب وقت.',
  'وصلني كلامك، شوية وأرد عليك.',
];

const NON_TEXT_REPLIES = [
  'وصلني اللي بعثته، بشوفه وأرد عليك أول ما أفضى.',
  'تمام وصل، أراجعه وأرجع لك بعد شوية.',
];

// تجهيز الكلمات المفتاحية مرة واحدة (بنفس دالة التطبيع)
const COMPILED = RULES.map((rule) => ({
  name: rule.name,
  replies: rule.replies,
  keys: [...new Set(rule.keys.map(normalize).filter(Boolean))].map((k) => ` ${k} `),
}));

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

function buildReply(text) {
  if (!text) return pick(NON_TEXT_REPLIES);

  const padded = ` ${normalize(text)} `;
  const matched = COMPILED.find((r) => r.keys.some((k) => padded.includes(k)));

  if (!matched) return pick(GENERIC_REPLIES);

  // لو الرسالة فيها سلام + سؤال، نبدأ بتحية خفيفة
  if (matched.name !== 'greeting' && matched.name !== 'thanks' && matched.name !== 'bye') {
    const greet = COMPILED.find((r) => r.name === 'greeting');
    if (greet.keys.some((k) => padded.includes(k))) {
      return 'هلا والله، ' + pick(matched.replies);
    }
  }
  return pick(matched.replies);
}

/* ====================== Cooldown ====================== */

const lastReply = new Map(); // userId -> timestamp

function inCooldown(userId) {
  const t = lastReply.get(userId);
  return t && Date.now() - t < COOLDOWN_MS;
}

setInterval(() => {
  const now = Date.now();
  for (const [id, t] of lastReply) {
    if (now - t > COOLDOWN_MS) lastReply.delete(id);
  }
}, 10 * 60 * 1000).unref();

/* ====================== اتصالات الأعمال ====================== */

const connections = new Map(); // connectionId -> { ownerId, canReply }

function readConnection(c) {
  const canReply = c.rights ? !!c.rights.can_reply : c.can_reply !== false;
  return { ownerId: c.user && c.user.id, canReply: canReply && c.is_enabled !== false };
}

async function getConnection(telegram, id) {
  if (connections.has(id)) return connections.get(id);
  try {
    const c = await telegram.callApi('getBusinessConnection', { business_connection_id: id });
    const info = readConnection(c);
    connections.set(id, info);
    return info;
  } catch (e) {
    console.error('getBusinessConnection فشل:', e.message);
    return null;
  }
}

/* ====================== أدوات ====================== */

const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

async function notifyAdmin(telegram, msg, text, replied) {
  const from = msg.from || {};
  const name = [from.first_name, from.last_name].filter(Boolean).join(' ') || 'بدون اسم';
  const user = from.username ? ` @${from.username}` : '';
  const preview = text ? esc(text.slice(0, 150)) : '(ملف/وسائط)';
  const note =
    `📩 رسالة جديدة\n` +
    `👤 ${esc(name)}${esc(user)}\n` +
    `🆔 <code>${from.id}</code>\n` +
    `💬 ${preview}\n` +
    (replied ? '✅ تم الرد تلقائيًا' : '⏳ بدون رد (Cooldown)');
  try {
    await telegram.sendMessage(ADMIN_ID, note, { parse_mode: 'HTML' });
  } catch (e) {
    console.error('تعذر إرسال إشعار للأدمن:', e.message);
  }
}

/* ====================== المعالجة ====================== */

bot.use(async (ctx, next) => {
  const u = ctx.update;

  // حفظ/تحديث بيانات الاتصال
  if (u.business_connection) {
    const c = u.business_connection;
    connections.set(c.id, readConnection(c));
    console.log('business_connection:', c.id, 'enabled=', c.is_enabled);
    return;
  }

  const msg = u.business_message;
  if (!msg) return next();

  try {
    const connId = msg.business_connection_id;
    const conn = await getConnection(ctx.telegram, connId);
    const from = msg.from;
    if (!from) return;

    // تجاهل رسائل صاحب الحساب نفسه
    if (conn && conn.ownerId && from.id === conn.ownerId) return;
    if (from.is_bot) return;

    const text = msg.text || msg.caption || '';
    const cooling = inCooldown(from.id);
    let replied = false;

    if (!cooling && !(conn && conn.canReply === false)) {
      const reply = buildReply(text);
      await ctx.telegram.callApi('sendMessage', {
        business_connection_id: connId,
        chat_id: msg.chat.id,
        text: reply,
      });
      lastReply.set(from.id, Date.now());
      replied = true;
    }

    await notifyAdmin(ctx.telegram, msg, text, replied);
  } catch (e) {
    console.error('خطأ أثناء معالجة الرسالة:', e.message);
  }
});

bot.catch((err) => console.error('Bot error:', err.message));

/* ====================== التشغيل ====================== */

bot
  .launch({
    allowedUpdates: [
      'message',
      'business_connection',
      'business_message',
      'edited_business_message',
      'deleted_business_messages',
    ],
  })
  .catch((e) => {
    console.error('فشل التشغيل:', e.message);
    process.exit(1);
  });

console.log('البوت يعمل...');

// إيقاف تلقائي قبل حد 6 ساعات في GitHub Actions
setTimeout(() => {
  console.log('انتهت مدة التشغيل، سيتم إيقاف البوت لتبدأ النسخة التالية.');
  bot.stop('timeout');
  process.exit(0);
}, RUN_MS);

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
