# Accessible Journey

A tourism planner prototype for travelers with mobility, visual, hearing, cognitive or age-related needs. Recommends places, time slots and assistance based on accessibility data, and lets users/auditors report and verify temporary barriers.

## Folder structure

```
accessible-journey/
  backend/
    server.js          <- Express API + serves the frontend
    package.json
    data/
      places.json       <- accessibility info for each location
      reports.json       <- barrier reports (written to at runtime)
  frontend/
    index.html          <- the whole UI (HTML+CSS+JS in one file)
  README.md
```

## Requirements

- [Node.js](https://nodejs.org) version 18 or later (comes with `npm`). Check with:
  ```
  node -v
  ```

## How to run

1. Open a terminal in the `backend` folder:
   ```
   cd accessible-journey/backend
   ```
2. Install dependencies (only needed once):
   ```
   npm install
   ```
3. Start the server:
   ```
   npm start
   ```
4. Open your browser at:
   ```
   http://localhost:3000
   ```

That's it — the same server serves both the API and the website, so there's nothing else to run.

## How it works

- All accessibility data for the 5 demo locations lives in `backend/data/places.json`.
- Barrier reports submitted from the site are saved to `backend/data/reports.json` (a plain JSON file acting as the database — no separate DB setup needed).
- A place's live confidence score = its base confidence minus a penalty if it currently has a pending (-15) or verified (-30) barrier report.
- Toggle **Auditor mode** (top right) to see the verification queue and Verify/Dismiss incoming reports.

## API endpoints

| Method | Path                        | Description                          |
|--------|-----------------------------|---------------------------------------|
| GET    | `/api/places`                | All places with live confidence score |
| GET    | `/api/needs`                  | List of accessibility need categories |
| GET    | `/api/reports`                | All barrier reports, newest first     |
| GET    | `/api/queue`                  | Pending reports only                  |
| POST   | `/api/reports`                | Submit a new barrier report           |
| POST   | `/api/reports/:id/verify`     | Mark a report as verified             |
| POST   | `/api/reports/:id/dismiss`    | Dismiss a report                      |

## Notes for extending later

- Swap `data/*.json` for a real database (SQLite/MongoDB/Postgres) by replacing the `readJSON`/`writeJSON` helpers in `server.js` — the route logic won't need to change.
- Add authentication so only real auditors can hit the `/verify` and `/dismiss` endpoints.
- Wire the "evidence" file upload to actually store the photo (currently it's just tracked as a boolean).
