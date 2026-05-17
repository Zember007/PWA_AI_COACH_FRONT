# Backend API Contracts

All endpoints use JSON unless file upload is specified. In production, every request includes auth context, trace id, consent state, and audit metadata for health-data operations.

## POST /auth/login

Mock login or passwordless authentication.

Request:

```json
{
  "email": "user@example.com",
  "password": "demo-password"
}
```

Response:

```json
{
  "accessToken": "jwt",
  "refreshToken": "jwt",
  "userId": "usr_123"
}
```

## GET /user/profile

Returns profile, consent, goals, restrictions, allergies, symptoms, and current supplements.

## PATCH /user/profile

Updates profile fields. Medical consent changes should create an audit event.

## GET /daily-summary

Query params: `date=YYYY-MM-DD`.

Response includes calories, macros, water, sleep, steps, mood, energy, goal progress, daily insight, and limited product recommendations.

## POST /food-log

Request:

```json
{
  "foodId": "chicken",
  "grams": 160,
  "timestamp": "2026-05-16T10:30:00Z"
}
```

## POST /water-log

Request:

```json
{
  "ml": 500,
  "timestamp": "2026-05-16T12:00:00Z"
}
```

## POST /lab-upload

Multipart upload with photo or PDF. Production flow stores file, runs OCR, normalizes indicators, and marks records for review if confidence is low.

Response:

```json
{
  "uploadId": "lab_123",
  "status": "processing"
}
```

## GET /lab-results

Returns normalized lab results with value, unit, reference, status, explanation, safety notes, and source file metadata.

## GET /products

Supports filters: `category`, `tag`, `query`, `goal`, `limit`, `cursor`.

Returns product catalog entries with contraindications and marketing copy separated from clinical safety metadata.

## GET /recommendations

Query params: `context=dashboard|labs|chat|ideas`.

Response:

```json
{
  "recommendations": [
    {
      "productId": "vitd-softdrops",
      "reason": "Подходит, потому что цель энергия, в анализах витамин D ниже референса, а в профиле мало солнца.",
      "confidence": 82,
      "safetyNotes": ["Не заменяет консультацию врача"]
    }
  ]
}
```

## POST /chat

Request:

```json
{
  "message": "Как добрать белок?",
  "conversationId": "conv_123",
  "contextPolicy": "redacted_minimal"
}
```

Response:

```json
{
  "message": {
    "role": "assistant",
    "text": "Краткий вывод: ...",
    "citations": [],
    "recommendedProductIds": ["protein-vanilla"]
  },
  "safety": {
    "medicalDisclaimerShown": true,
    "blocked": false
  }
}
```

## GET /ideas

Returns article cards, challenges, recipes, sleep tips, sport plans, and optional related product tags.

## POST /plan/generate

Generates day or week plan.

Request:

```json
{
  "period": "week",
  "focus": ["water", "nutrition", "habits", "supplements"]
}
```

Response includes water, nutrition, habits, supplement notes, and reminders.
