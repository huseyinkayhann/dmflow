# Dmflow — Proje Planı

## Nedir?
Instagram DM + Facebook Messenger otomasyon platformu.
Markalar chatbot kurar, AI ile yanıt verir, inbox yönetir.

---

## Mimari
```
Kullanıcı → Çoklu Marka → Çoklu Kanal (Instagram / Facebook)
```

---

## Faz 1 — MVP
- Auth (login/register)
- Marka yönetimi (çoklu marka)
- Instagram DM + Facebook Messenger OAuth bağlantısı
- Meta Webhook alıcı (gerçek zamanlı DM)
- Inbox UI (konuşma listesi + mesaj thread)
- Kural tabanlı bot (keyword trigger)
- AI yanıt (Claude / OpenAI / Grok / DeepSeek — provider seçilebilir)
- RAG bilgi bankası (PDF / URL / FAQ yükle, pgvector)
- Marka tonu + dil ayarları

## Faz 2 — CRM + Flow Builder
- Contact / Lead yönetimi (etiket, notlar)
- Görsel flow builder (React Flow — drag & drop)
- Hibrit inbox (bot + insan devralma)
- Analytics dashboard

## Faz 3 — Broadcast + Bildirimler
- Toplu mesaj kampanyaları
- Opt-in / Opt-out yönetimi (Meta uyumu)
- Bildirim sistemi (cevapsız DM, insan müdahalesi)

## Faz 4 — Entegrasyon + SaaS
- Webhook / Zapier / Make entegrasyonu
- Stripe ödeme sistemi
- Plan limitleri, rate limiting

---

## AI Mimarisi
```
AI Adapter (provider-agnostic)
 ├── OpenAI (gpt-4o-mini vs.)
 ├── Claude (Anthropic)
 ├── Grok (xAI) — OpenAI-compatible endpoint
 └── DeepSeek — OpenAI-compatible endpoint

RAG Pipeline:
 1. Marka PDF/URL/FAQ yükler
 2. Chunk'lara bölünür → embedding → pgvector'e kaydedilir
 3. DM gelince: soruyu embed et → benzer chunk'ları bul
 4. System prompt'a ekle → AI'ya gönder → cevapla
```

---

## Tech Stack
- **Framework:** Next.js 15 (App Router)
- **DB:** PostgreSQL (Supabase) + Prisma ORM
- **Vector:** pgvector extension
- **UI:** TailwindCSS + shadcn/ui
- **Flow Builder:** React Flow (@xyflow/react)
- **AI SDK:** Vercel AI SDK (@ai-sdk/openai, @ai-sdk/anthropic)
- **Auth:** iron-session
- **Real-time:** SSE (Server-Sent Events)
- **Queue:** Upstash Redis (broadcast rate limiting)

---

## Bot Orkestrasyonu
```
DM Geldi (Meta Webhook)
 ↓
Contact + Conversation oluştur/bul
 ↓
Konuşma HUMAN modunda mı? → Sadece SSE gönder, dur
 ↓
Kural motoru (keyword match) → Eşleşti mi? → Yanıtla, dur
 ↓
Flow engine → Aktif flow var mı? → Çalıştır
 ↓
AI etkin mi? → RAG chunk'ları çek → Prompt oluştur → AI yanıtla
 ↓
SSE ile inbox'a bildir
```

---

## Klasör Yapısı (Özet)
```
src/
 ├── app/
 │   ├── (auth)/login, register
 │   ├── (dashboard)/brands/[brandId]/
 │   │   ├── inbox/
 │   │   ├── contacts/
 │   │   ├── flows/
 │   │   ├── rules/
 │   │   ├── knowledge/
 │   │   ├── analytics/
 │   │   └── settings/ (channels, ai, tone)
 │   └── api/ (50+ endpoint)
 ├── lib/
 │   ├── ai/ (adapter + 4 provider)
 │   ├── rag/ (chunker, retriever, ingest)
 │   ├── bot/ (rule-engine, flow-engine, orchestrator)
 │   ├── meta/ (Graph API client, webhook)
 │   └── queue/ (broadcast, embedding)
 └── components/
     ├── inbox/
     ├── flow-builder/ (React Flow nodes)
     └── settings/
```

---

## Önemli Teknik Kararlar
1. **SSE > WebSocket** — Next.js App Router'da WebSocket desteği yok, SSE yeterli
2. **Flow JSON olarak sakla** — React Flow'un kendi formatı, normalize etmeye gerek yok
3. **Token şifreleme** — AES-256-GCM, uygulama katmanında (DB dump güvenliği için)
4. **Günlük analytics snapshot** — Büyük tablolarda COUNT yerine günlük özet
5. **Grok + DeepSeek** — OpenAI-compatible API, özel provider yazılmıyor
