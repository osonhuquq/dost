# DOST AI

DOST — o‘zbek tilida tabiiy suhbatlashish, savollarga javob berish va internetdan manbalar topishga mo‘ljallangan AI suhbatdosh.

## Imkoniyatlar
- Mobilga mos chat interfeysi.
- OpenAI Chat Completions API orqali javoblar.
- Tavily orqali internet qidiruvi (kalit sozlangan bo‘lsa).
- Suhbat tarixi brauzerning localStorage xotirasida saqlanadi va foydalanuvchi uni tozalashi mumkin.
- API kalitlari faqat serverda saqlanadi.

## Ishga tushirish
Talab: Node.js 20 yoki undan yangisi.

1. Reponi kompyuterga yuklab oling.
2. `.env.example` faylidan nusxa olib, `.env` deb nomlang.
3. `OPENAI_API_KEY` va `TAVILY_API_KEY` qiymatlarini kiriting.
4. Terminalda `npm start` buyrug‘ini bajaring.
5. Brauzerda `http://localhost:3000` ni oching.

Tavily kaliti bo‘lmasa, internet qidiruvi ishlamaydi. OpenAI kaliti bo‘lmasa, AI javob bera olmaydi.

## Tuzilma
- `server.js` — AI va qidiruv backend'i.
- `public/index.html` — chat sahifasi.
- `public/style.css` — dizayn.
- `public/app.js` — chat mantiqi.
- `.env.example` — kerakli muhit o‘zgaruvchilari.

## Xavfsizlik va keyingi bosqich
- Haqiqiy API kalitlarini hech qachon GitHub'ga joylamang.
- Hozirgi versiya prototip: ommaviy ishga tushirishdan oldin autentifikatsiya, doimiy ma’lumotlar bazasi, kuchli rate-limit, monitoring va maxfiylik siyosati kerak.
- Suhbat tarixi hozircha faqat foydalanuvchining brauzerida saqlanadi; serverda foydalanuvchilararo xotira yo‘q.
- DOST AI ekanini ochiq aytadi, o‘zini inson deb ko‘rsatmaydi.
