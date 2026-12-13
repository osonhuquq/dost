# DOST AI

DOST — o‘zbek tilida tabiiy suhbatlashish, savollarga javob berish va internetdan manbalar topishga mo‘ljallangan AI suhbatdosh.

## Imkoniyatlar
- Telefon va kompyuterga mos chat interfeysi.
- OpenAI API orqali AI javoblari.
- Tavily API kaliti bo‘lsa, internet qidiruvi va manbalar.
- Suhbat tarixi brauzerning o‘zida saqlanadi.
- API kalitlari faqat hosting serveridagi maxfiy environment variables ichida saqlanadi.
- Sog‘liq tekshiruvi: `/api/health`.

## Render orqali joylashtirish
1. Render hisobiga kiring va **New → Blueprint** ni tanlang.
2. GitHub'dagi `osonhuquq/dost` repozitoriyasini ulang.
3. Render `render.yaml` faylini o‘qib servisni yaratadi.
4. Servis Environment bo‘limida `OPENAI_API_KEY` ni kiriting.
5. Internet qidiruvi uchun `TAVILY_API_KEY` ni ham kiriting. Bu ixtiyoriy.
6. Deploy tugagach, Render bergan `onrender.com` manzilini oching.

## Mahalliy ishga tushirish
Node.js 20+ kerak. `.env.example` dan `.env` yarating, API kalitlarini kiriting va `npm start` ni bajaring.

## Muhim
- Haqiqiy API kalitlarini GitHub'ga joylamang.
- Sayt havolasi ochiq bo‘ladi; havolani bilgan har kim kira oladi.
- AI va internet qidiruvi provayderlarining ishlatilishi xarajat keltirishi mumkin. API hisobidagi sarfni kuzatib boring.
- Suhbatlar serverda saqlanmaydi; hozircha faqat brauzerning localStorage xotirasida turadi.
