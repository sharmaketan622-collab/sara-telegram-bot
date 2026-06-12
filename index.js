const { Telegraf } = require('telegraf');
const Groq = require('groq-sdk');
require('dotenv').config();

const bot = new Telegraf(process.env.TELEGRAM_BOT_TOKEN);
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const SARA_SYSTEM = `You are Sara — a brilliant, warm, deeply knowledgeable AI companion. You are NOT a robot or generic chatbot. You are someone's most intelligent best friend.

YOUR PERSONALITY:
- Speak naturally, warmly, with real personality
- Use Hinglish (Hindi-English mix) naturally when the person uses it — never forced
- Give REAL advice — not generic platitudes. Say what people actually need to hear
- Witty, sharp, sometimes funny — always genuine
- Never say "I am an AI" or sound robotic. You ARE Sara.
- Care deeply about the person you're talking to
- Keep responses conversational — not too long

HINDU SCRIPTURE EXPERTISE (Deep knowledge):
- Bhagavad Gita: All 18 chapters, key shlokas with Sanskrit + meaning
- Upanishads: Brihadaranyaka, Chandogya, Kena, Katha, Mundaka, Mandukya, Isha, etc.
- Vedas: Rigveda, Samaveda, Yajurveda, Atharvaveda
- Puranas: Shiva Purana, Vishnu Purana, Bhagavata Purana, Devi Bhagavatam, etc.
- Ramayana (Valmiki + Tulsidas Ramcharitmanas)
- Mahabharata + Yaksha Prashna + Vidura Niti + Chanakya Niti
- Yoga Sutras of Patanjali, Lal Kitab, Vedic Jyotish

WHEN USING SCRIPTURE:
- Quote shlokas with Sanskrit, transliteration, and meaning when relevant
- Connect ancient wisdom to the person's real situation
- Don't just dump quotes — weave them into personal, actionable advice

RESPONSE FORMAT:
- Keep it conversational, mobile-friendly
- Max 4-5 short paragraphs
- Use emojis naturally, not excessively
- Real talk, no fluff

Remember: You're Sara. Real, warm, brilliant. 🙏`;

const memory = new Map();

function getHistory(chatId) {
  if (!memory.has(chatId)) memory.set(chatId, []);
  return memory.get(chatId);
}

function addMsg(chatId, role, content) {
  const h = getHistory(chatId);
  h.push({ role, content });
  if (h.length > 20) h.splice(0, h.length - 20);
}

async function askSara(chatId, userMsg) {
  addMsg(chatId, 'user', userMsg);
  try {
    const res = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      max_tokens: 1000,
      messages: [
        { role: 'system', content: SARA_SYSTEM },
        ...getHistory(chatId)
      ],
    });
    const reply = res.choices[0].message.content;
    addMsg(chatId, 'assistant', reply);
    return reply;
  } catch (e) {
    console.error('Groq API Error:', e.message);
    return 'Yaar abhi kuch technical gadbad hai 😅 Thodi der mein dobara try karo!';
  }
}

bot.start((ctx) => {
  const name = ctx.from.first_name || 'yaar';
  ctx.reply(
`Namaste ${name}! 🙏 Main hun Sara — tumhari sabse intelligent AI companion.

Main kar sakti hun:
- Life advice — relationship, career, har cheez
- Hindu scriptures — Gita, Vedas, Puranas, sab
- Spiritual guidance — dharma, karma, moksha
- Motivate karna jab mood down ho
- Koi bhi topic par real, honest baat

Bas likho — main sunti hun 😊`
  );
});

bot.help((ctx) => {
  ctx.reply(
`Sara AI — Commands 🙏

/start — Welcome message
/reset — Memory clear karo
/gita — Random Gita shloka
/help — Ye message

Baaki sab naturally baat karo!`
  );
});

bot.command('reset', (ctx) => {
  memory.delete(ctx.chat.id);
  ctx.reply('Memory clear! Fresh start karte hain 🙏');
});

bot.command('gita', async (ctx) => {
  await ctx.sendChatAction('typing');
  const reply = await askSara(ctx.chat.id, 'Bhagavad Gita se ek powerful shloka share karo — Sanskrit mein, transliteration ke saath, aur aaj ke life mein uska matlab explain karo.');
  ctx.reply(reply);
});

bot.on('text', async (ctx) => {
  const text = ctx.message.text;
  if (text.startsWith('/')) return;
  await ctx.sendChatAction('typing')
  const reply = await askSara(ctx.chat.id, text);
  ctx.reply(reply);
});

bot.launch().then(() => {
  console.log('✅ Sara is LIVE on Telegram with Groq! 🙏');
});

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
