# System Architecture

## 1. Product Goal

Build a web-based itinerary planner for guided and private travel where users describe the trip they want and the platform assembles a realistic, editable itinerary from your proprietary travel inventory.

## 2. Clean-Room Approach

You can absolutely build a product inspired by an existing app's feature set, but avoid copying:

- visual design, layout, icons, illustrations, and copy
- proprietary flows that may be protected by terms, patents, or trade dress
- private APIs, scraped content, or hidden app behavior

Safe approach:

- study the public product shape
- write your own requirements
- create your own information architecture and visual system
- use only your owned or licensed data

## 3. Recommended Tech Stack

### Frontend

- Next.js App Router
- React
- TypeScript
- Tailwind CSS or CSS Modules
- `@react-google-maps/api` for maps
- Zustand or React context for itinerary editing state

### Backend

- Node.js
- Express
- TypeScript preferred for production
- Postgres driver or Supabase client
- OpenAI API for ranking, explanation, and itinerary narration

### Data

- PostgreSQL or Supabase Postgres
- PostGIS optional if you want richer geo queries later

### AI

- Retrieval-first architecture
- Use OpenAI only after filtering database candidates
- Give the model structured records and strict instructions to choose from provided IDs only

## 4. High-Level System Design

```mermaid
flowchart LR
    A["Traveler Inputs"] --> B["Next.js Web App"]
    B --> C["Express API"]
    C --> D["PostgreSQL / Supabase"]
    C --> E["Itinerary Engine"]
    E --> D
    E --> F["Google Maps / Distance Matrix"]
    E --> G["OpenAI API"]
    C --> H["Booking / Inquiry Layer (Phase 2)"]
```

## 5. Core Domain Model

### Main entities

- destinations
- experiences
- suppliers
- itineraries
- itinerary_days
- itinerary_items
- users
- trip_requests
- booking_inquiries

## 6. Request Flow

### Trip planning

1. User enters destination, duration, budget, and style.
2. Backend filters experiences by destination, price range, category, style tags, and availability status.
3. Geo layer groups nearby options and computes travel distance.
4. Ranking layer scores candidates by fit, diversity, and travel efficiency.
5. OpenAI receives only shortlisted structured records.
6. Model returns a day-by-day plan referencing only approved experience IDs.
7. Backend validates all IDs and persists itinerary.
8. Frontend displays itinerary with linked map markers.

### Editing

1. User drags, swaps, removes, or replaces an experience.
2. Backend re-optimizes only the affected day or segment.
3. Updated itinerary is re-saved and reflected on the map.

## 7. AI Architecture

### What AI should do

- rank curated inventory against the user brief
- explain why an item fits a trip
- assemble a readable itinerary from pre-approved options
- rebalance days when users edit items

### What AI should not do

- invent places
- invent prices
- invent coordinates
- book directly without supplier logic

### Guardrails

- send candidate IDs and structured fields only
- require JSON output
- validate every selected ID against the candidate set
- reject any non-candidate IDs
- fall back to deterministic heuristics if model output fails validation

## 8. Retrieval and Optimization Strategy

Use a hybrid approach:

- SQL filtering for destination, budget, categories, tags
- rule-based scoring for business logic
- Google travel-time matrix for route optimization
- OpenAI for final itinerary assembly and human-readable explanations

Suggested scoring formula:

- style match: 30%
- budget fit: 20%
- proximity and route efficiency: 20%
- category diversity: 15%
- supplier priority / margin / curation score: 15%

## 9. Frontend Modules

- landing and trip-intake page
- search results and map explorer
- itinerary builder
- itinerary editor
- saved trips dashboard
- admin import and curation panel

## 10. API Surface

### Public app routes

- `POST /api/trips/plan`
- `GET /api/experiences`
- `GET /api/experiences/:id`
- `GET /api/itineraries/:id`
- `PATCH /api/itineraries/:id`
- `POST /api/itineraries/:id/reoptimize-day`

### Admin routes

- `POST /api/admin/experiences`
- `PATCH /api/admin/experiences/:id`
- `POST /api/admin/import`

### Phase 2 booking routes

- `POST /api/bookings/inquiry`
- `POST /api/bookings/hold`

## 11. MVP Milestones

### Phase 1

- curated inventory CRUD
- trip intake form
- filtered experience retrieval
- map with clustering and filters
- AI itinerary generation from approved inventory only
- editable itinerary board

### Phase 2

- supplier inquiry workflow
- availability calendars
- booking requests
- traveler collaboration
- saved preferences and repeat traveler profiles

## 12. Build vs AI Expectations

AI tools can accelerate:

- architecture
- code scaffolding
- component generation
- SQL schema drafting
- route generation
- prompt and validation logic

AI tools cannot safely replace:

- product decisions
- legal review
- supplier contracting
- proprietary data modeling
- QA, reliability, and operational hardening

The realistic expectation is that AI can help you get to an MVP or working prototype quickly, but a senior human still needs to drive product architecture, review code, own the data model, and protect the business logic.
