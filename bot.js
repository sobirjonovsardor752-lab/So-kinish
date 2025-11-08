const TelegramBot = require('node-telegram-bot-api');

// 🔑 O'zingizning tokeningizni shu yerga yozing
const TOKEN = '8417035082:AAGe8KbfxB10WZp3TC0HsZPTDwFRHuexLVE';
const bot = new TelegramBot(TOKEN, { polling: true });

// ⚠️ So‘kish so‘zlar ro‘yxati
const badWords = [
  "jinni", "ahmoq", "tentak", "it", "hayvon", "yaramas", "axmoqlik",
  "tupoy", "durak", "debil", "iflos", "paskash", "lanati", "sog‘ma",
  "e bala", "bo‘l", "bo‘r", "ko‘r", "o‘ldiraman", "senga o‘xshagan"
];

// 🧠 Har bir foydalanuvchi uchun ogohlantirishlar
const warnings = {};
// 📊 Statistika: jami so‘kishlar va kimlar qancha so‘kkan
const swearStats = {};

// 📩 Xabarlarni kuzatish
bot.on('message', async (msg) => {
  const chatId = msg.chat.id;
  const userId = msg.from.id;
  const userName = msg.from.username || msg.from.first_name;
  const text = msg.text?.toLowerCase() || '';

  // Guruhdan tashqarida ishlamasin
  if (msg.chat.type !== 'supergroup' && msg.chat.type !== 'group') return;

  // Bot adminligini tekshirish
  try {
    const me = await bot.getChatMember(chatId, bot.id);
    if (me.status !== 'administrator') {
      return bot.sendMessage(chatId, "⚠️ Bot administrator bo‘lishi kerak!");
    }
  } catch (err) {
    console.log("Admin tekshiruv xatosi:", err);
  }

  // 🔹 /ogohlantirishlar komandasi
  if (text === '/ogohlantirishlar' || text === '/ogohlantirishlar@' + (await bot.getMe()).username.toLowerCase()) {
    if (Object.keys(warnings).length === 0) {
      return bot.sendMessage(chatId, "📋 Hozircha hech kim ogohlantirilmagan.");
    }

    let result = "⚠️ Ogohlantirishlar ro‘yxati:\n\n";
    for (const [id, count] of Object.entries(warnings)) {
      result += `👤 <a href="tg://user?id=${id}">Foydalanuvchi</a> — ${count}/3\n`;
    }
    return bot.sendMessage(chatId, result, { parse_mode: "HTML" });
  }

  // 🔹 /tozalash komandasi (faqat admin)
  if (text === '/tozalash' || text === '/tozalash@' + (await bot.getMe()).username.toLowerCase()) {
    try {
      const member = await bot.getChatMember(chatId, userId);
      if (member.status === 'administrator' || member.status === 'creator') {
        for (const key in warnings) delete warnings[key];
        for (const key in swearStats) delete swearStats[key];
        return bot.sendMessage(chatId, "✅ Barcha ogohlantirishlar va statistika tozalandi!");
      } else {
        return bot.sendMessage(chatId, "❌ Bu komandani faqat admin ishlata oladi.");
      }
    } catch (err) {
      return bot.sendMessage(chatId, "❗ Foydalanuvchini tekshirishda xatolik.");
    }
  }

  // 🔹 /statistika komandasi
  if (text === '/statistika' || text === '/statistika@' + (await bot.getMe()).username.toLowerCase()) {
    const totalSwears = Object.values(swearStats).reduce((a, b) => a + b, 0);

    if (totalSwears === 0) {
      return bot.sendMessage(chatId, "📊 Hozircha hech kim so‘kinmagan. 👏");
    }

    // Eng ko‘p so‘kkan topish
    const topUserId = Object.keys(swearStats).reduce((a, b) => (swearStats[a] > swearStats[b] ? a : b));
    const topCount = swearStats[topUserId];

    let result = `📊 <b>Statistika</b>\n\n`;
    result += `💬 Jami so‘kishlar: ${totalSwears}\n`;
    result += `👑 Eng ko‘p so‘kkan: <a href="tg://user?id=${topUserId}">Foydalanuvchi</a> — ${topCount} marta\n\n`;
    result += `📋 Boshqalar:\n`;

    for (const [id, count] of Object.entries(swearStats)) {
      result += `• <a href="tg://user?id=${id}">Foydalanuvchi</a> — ${count} marta\n`;
    }

    return bot.sendMessage(chatId, result, { parse_mode: "HTML" });
  }

  // 🔹 So‘kish nazorati
  const isBad = badWords.some(word => text.includes(word));
  if (isBad) {
    if (!warnings[userId]) warnings[userId] = 0;
    if (!swearStats[userId]) swearStats[userId] = 0;

    warnings[userId]++;
    swearStats[userId]++;

    const warnCount = warnings[userId];

    if (warnCount < 3) {
      bot.sendMessage(
        chatId,
        `⚠️ <a href="tg://user?id=${userId}">${userName}</a>, so‘kinish mumkin emas! (${warnCount}/3 ogohlantirish)`,
        { parse_mode: "HTML" }
      );
    } else {
      bot.sendMessage(
        chatId,
        `🚫 <a href="tg://user?id=${userId}">${userName}</a> 3 marta so‘kingani uchun bloklandi.`,
        { parse_mode: "HTML" }
      );
      try {
        await bot.banChatMember(chatId, userId);
      } catch (error) {
        bot.sendMessage(chatId, "❗ Bot foydalanuvchini bloklay olmadi. Balki admin emasdir.");
      }
      warnings[userId] = 0; // qayta boshlash
    }
  }
});
