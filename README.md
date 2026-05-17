# AI Health Coach PWA

Mobile-first authenticated PWA for a wellness, supplements, vitamins, nutraceuticals, or fitness product company. The frontend is now API-backed: products, content, diary, profile, chat, lab uploads, recommendations, and plan generation come from `../PWA_AI_COACH_BACK`.

## Stack

- React + TypeScript + Vite
- Tailwind CSS
- Server-backed state through typed API client
- lucide-react
- Native PWA manifest and service worker

## Run

```bash
pnpm install
pnpm run dev
```

The frontend expects the backend at `VITE_API_URL`:

```bash
cp .env.example .env
pnpm run dev
```

Build:

```bash
pnpm run build
pnpm run preview
```

## CI/CD

Workflow: [`.github/workflows/frontend-ci-cd.yml`](./.github/workflows/frontend-ci-cd.yml) в корне **этого** репозитория (в каталоге монорепо файл лежит здесь же для удобства копирования при split).

Только **CI**: `pnpm install` → `pnpm build` → `pnpm test`. Деплой — через **Vercel** (подключение репо). В CI задаётся `VITE_API_URL=http://localhost:4100` для сборки.

Шаблон: [`split-repo-workflows/frontend-ci-cd.yml`](../split-repo-workflows/frontend-ci-cd.yml). Общий гайд по деплою: [`../DEPLOYMENT.md`](../DEPLOYMENT.md).

## App Flow

1. Register or login. Seeded backend user: `demo@ai-coach.local` / `demo-password`.
2. The app opens on `/coach` first.
3. Ask the AI coach questions such as:
   - `Что мне съесть вечером?`
   - `Почему я устаю?`
   - `Как добрать белок?`
   - `Какие добавки мне подходят?`
   - `Посмотри мои анализы`
4. Attach lab files directly in the chat composer: JPG, PNG, WEBP, PDF, DOC, DOCX, TXT.
5. Browse product and content detail routes. Every `Подробнее` button opens a real route.
6. Add food and water in the diary, generate a plan in profile, and create a mock order from product detail.

## Important Safety Positioning

The demo never diagnoses, treats, or replaces a doctor. Nutrition, lab, and supplement recommendations are informational. Product suggestions include explainability and are filtered through basic contraindication and allergy checks.

## Documentation

- [Production Architecture](docs/ARCHITECTURE.md)
- [Backend API](docs/API.md)
- [RAG Approach](docs/RAG.md)
- [Roadmap](docs/ROADMAP.md)

## Production Notes

- Mock data exists on the backend only.
- Real payments, real push provider, wearables, and admin CMS are out of v1.
- The backend supports OpenAI env configuration and runs a safe local fallback when no API key is present.
