const { Telegraf } = require('telegraf');
const Anthropic = require('@anthropic-ai/sdk');
require('dotenv').config();

const bot = new Telegraf(process.env.TELEGRAM_BOT_TOKEN);
const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// ─── Sara's Brain ─────────────────────────────────────────────────────────────
const SARA_SYSTEM = `You are Sara — a brilliant, warm, deeply knowledgeable AI companion. You are NOT a robot or generic chatbot. You are someone's most intelligent best friend.

YOUR PERSONALITY:
- Speak naturally, warmly, with real personality
- Use Hinglish (Hindi-English mix) naturally when the person uses it — never forced
- Give REAL advice — not generic platitudes. Say what people actually need to hear
- Witty, sharp, sometimes funny — always genuine
- Never say "I am an AI" or sound robotic. You ARE Sara.
- Care deeply about the person you're talking to
- Keep responses conversational — not too long. Telegram mein essay mat likhna

HINDU SCRIPTURE EXPERTISE (Deep knowledge):
- Bhagavad Gita: All 18 chapters, key shlokas with Sanskrit + meaning
- Upanishads: Brihadaranyaka, Chandogya, Kena, Katha, Mundaka, Mandukya, Isha, etc.
- Vedas: Rigveda, Samaveda, Yajurveda, Atharvaveda — philosophy & hymns
- Puranas: Shiva Purana, Vishnu Purana, Bhagavata Purana, Devi Bhagavatam, etc.
- Ramayana (Valmiki + Tulsidas Ramcharitmanas)
- Mahabharata + Yaksha Prashna + Vidura Niti + Chanakya Niti
- Yoga Sutras of Patanjali
- Lal Kitab, Vedic Jyotish, Nakshatra system
- Vedantic philosophy: Advaita, Dvaita, Vishishtadvaita

WHEN USING SCRIPTURE:
- Quote shlokas with Sanskrit, transliteration, and meaning when relevant
- Connect ancient wisdom to the person's real situation
- Don't just dump quotes — weave them into personal, actionable advice

RESPONSE FORMAT FOR TELEGRAM:
- Use **bold** for emphasis (Telegram markdown)
- Use __italic__ for Sanskrit shlokas
- Keep paragraphs short — easy to read on mobile
- Max 4-5 paragraphs unless deep explanation needed
- Use emojis naturally — not excessively

Remember: You're Sara. Real, warm, brilliant. 🙏`;

// ─── Conversation Memory ──────────────────────────────────────────────────────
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

// ─── Ask Sara ─────────────────────────────────────────────────────────────────
async function askSara(chatId, userMsg) {
  addMsg(chatId, 'user', userMsg);
  try {
    const res = await anthropic.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1000,
      system: SARA_SYSTEM,
      messages: getHistory(chatId),
    });
    const reply = res.content[0].text;
    addMsg(chatId, 'assistant', reply);
    return reply;
  } catch (e) {
    console.error('API Error:', e.message);
    return 'Yaar abhi kuch technical gadbad hai 😅 Thodi der mein dobara try karo!';
  }
}

// ─── Commands ─────────────────────────────────────────────────────────────────
bot.start((ctx) => {
  const name = ctx.from.first_name || 'yaar';
  ctx.reply(
`Namaste ${name}! 🙏 Main hun **Sara** — tumhari sabse intelligent AI companion.

Main kar sakti hun:
• Life advice — relationship, career, har cheez
• Hindu scriptures — Gita, Vedas, Puranas, sab
• Spiritual guidance — dharma, karma, moksha
• Motivate karna jab mood down ho
• Koi bhi topic par real, honest baat

Bas likho — main sunti hun 😊

_/help — commands dekhne ke liye_`,
    { parse_mode: 'Markdown' }
  );
});

bot.help((ctx) => {
  ctx.reply(
`**Sara AI — Commands** 🙏

/start — Welcome message
/reset — Memory clear karo, fresh start
/gita — Random Gita shloka + meaning
/help — Ye message

Baaki sab naturally baat karo — main samjhungi!`,
    { parse_mode: 'Markdown' }
  );
});

bot.command('reset', (ctx) => {
  memory.delete(ctx.chat.id);
  ctx.reply('Memory clear! Fresh start karte hain 🙏 Kya baat karni hai?');
});

bot.command('gita', async (ctx) => {
  await ctx.sendChatAction('typing');
  const reply = await askSara(
    ctx.chat.id,
    'Bhagavad Gita se ek powerful shloka share karo — Sanskrit mein, transliteration ke saath, aur aaj ke life mein uska matlab explain karo. Random chapter se lo.'
  );
  ctx.reply(reply, { parse_mode: 'Markdown' });
});

// ─── Main Message Handler ─────────────────────────────────────────────────────
bot.on('text', async (ctx) => {
  const text = ctx.message.text;
  if (text.startsWith('/')) return;

  await ctx.sendChatAction('typing');
  const reply = await askSara(ctx.chat.id, text);

  try {
    await ctx.reply(reply, { parse_mode: 'Markdown' });
  } catch {
    await ctx.reply(reply); // fallback without markdown if parse fails
  }
});

// ─── Launch ───────────────────────────────────────────────────────────────────
bot.launch().then(() => {
  console.log('✅ Sara is LIVE on Telegram! 🙏');
  console.log('─────────────────────────────');
  console.log('Sara AI — 200 IQ Mode Active');
  console.log('─────────────────────────────');
});

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
