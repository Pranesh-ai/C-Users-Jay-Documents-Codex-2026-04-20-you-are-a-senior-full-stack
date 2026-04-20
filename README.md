# AI Travel Itinerary Platform MVP

This workspace now contains a runnable MVP codebase for a private guided travel platform shaped around GreateXcapes' actual moat: curated inventory, supplier partnerships, advisor-led distribution, and AI-assisted itinerary assembly without hallucinated inventory.

## Included

- [docs/architecture.md](C:/Users/Jay/Documents/Codex/2026-04-20-you-are-a-senior-full-stack/docs/architecture.md)
- [db/schema.sql](C:/Users/Jay/Documents/Codex/2026-04-20-you-are-a-senior-full-stack/db/schema.sql)
- [backend/src/server.js](C:/Users/Jay/Documents/Codex/2026-04-20-you-are-a-senior-full-stack/backend/src/server.js)
- [backend/src/data/catalog.js](C:/Users/Jay/Documents/Codex/2026-04-20-you-are-a-senior-full-stack/backend/src/data/catalog.js)
- [backend/src/services/itineraryEngine.js](C:/Users/Jay/Documents/Codex/2026-04-20-you-are-a-senior-full-stack/backend/src/services/itineraryEngine.js)
- [frontend/static/index.html](C:/Users/Jay/Documents/Codex/2026-04-20-you-are-a-senior-full-stack/frontend/static/index.html)
- [frontend/static/styles.css](C:/Users/Jay/Documents/Codex/2026-04-20-you-are-a-senior-full-stack/frontend/static/styles.css)
- [frontend/static/app.js](C:/Users/Jay/Documents/Codex/2026-04-20-you-are-a-senior-full-stack/frontend/static/app.js)
- [package.json](C:/Users/Jay/Documents/Codex/2026-04-20-you-are-a-senior-full-stack/package.json)

## Product Principle

The AI layer must only assemble itineraries from trusted records already in your database. It should never invent hotels, restaurants, activities, or coordinates.

## Runnable Today

This version runs with the bundled Node runtime already available in the Codex desktop environment. It does not require `npm install`.

### Start the app locally

From the workspace root:

```powershell
C:\Users\Jay\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe backend\src\server.js
```

Then open:

[http://localhost:4000](http://localhost:4000)

### Current MVP Features

- traveler trip intake form
- curated destination inventory explorer
- route-aware itinerary generation from catalog records only
- interactive visual map board
- advisor-oriented product framing for the GreateXcapes model
- JSON API endpoints for destinations, experiences, and itinerary planning

## API Endpoints

- `GET /api/health`
- `GET /api/destinations`
- `GET /api/experiences?destination=kyoto`
- `POST /api/itineraries/plan`

Example request:

```json
{
  "destination": "kyoto",
  "tripDurationDays": 3,
  "budget": "premium",
  "travelStyle": "wellness"
}
```

## Next Upgrade Path

The next build step is to swap the in-memory catalog for PostgreSQL/Supabase and replace the static frontend with a true Next.js app once package install is available. The schema in [db/schema.sql](C:/Users/Jay/Documents/Codex/2026-04-20-you-are-a-senior-full-stack/db/schema.sql) is already aligned for that transition.

## Deploy To Render

This project is now prepared for Render.

### Files added for deployment

- [render.yaml](C:/Users/Jay/Documents/Codex/2026-04-20-you-are-a-senior-full-stack/render.yaml)
- [.gitignore](C:/Users/Jay/Documents/Codex/2026-04-20-you-are-a-senior-full-stack/.gitignore)

### GitHub upload

1. Create a new empty GitHub repository.
2. Upload the contents of this folder:
   `C:\Users\Jay\Documents\Codex\2026-04-20-you-are-a-senior-full-stack`
3. Make sure `package.json`, `render.yaml`, `backend`, and `frontend` are in the repo root.

### Render launch

1. In Render, click `New +`.
2. Choose `Blueprint` if Render detects `render.yaml`, or choose `Web Service`.
3. Connect your GitHub repository.
4. If Render asks for a start command, use:

```bash
node backend/src/server.js
```

5. Deploy the service.
6. When the build finishes, open the generated `onrender.com` URL.

### Notes

- This MVP has no database dependency yet, so no environment variables are required to launch.
- Render should provide the `PORT` variable automatically.
- The app already listens on `process.env.PORT`, so it is ready for hosted deployment.
