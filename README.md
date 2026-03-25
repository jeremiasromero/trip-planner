# ELD Trip Planner

A full-stack application that helps truck drivers plan trips while automatically complying with **FMCSA Hours of Service (HOS)** regulations. Given a starting location, pickup, and drop-off, it calculates the driving route, simulates the entire trip under HOS constraints (inserting mandatory rest stops, fuel stops, and breaks), and generates filled-out **Driver's Daily Log sheets**.

Built with **Django** (backend) and **React + TypeScript** (frontend).

## Features

- **HOS-compliant trip simulation** enforcing FMCSA regulations for property carriers (70hr/8day):
  - 14-hour driving window (§ 395.3(a)(2))
  - 11-hour driving limit (§ 395.3(a)(3))
  - 30-minute rest break after 8 cumulative driving hours (§ 395.3(a)(3)(ii))
  - 70-hour/8-day on-duty cycle limit (§ 395.3(b))
  - 34-hour restart to reset the cycle (§ 395.3(c))
  - 10-hour off-duty / sleeper berth between duty windows (§ 395.3(a)(1))
- **Fuel stops** every 1,000 miles
- **1-hour pickup and drop-off** stops (on-duty not driving)
- **Interactive map** with the full driving route and color-coded stop markers
- **Daily Log Sheets** drawn as SVG grids matching the official FMCSA form (4 duty status rows, 24-hour timeline, remarks, total hours)
- **Trip itinerary** timeline showing every stop in order
- **Location autocomplete** powered by Nominatim

## Inputs

| Field | Description |
|-------|-------------|
| Current Location | Where the truck is right now |
| Pickup Location | Where to pick up the load |
| Drop-off Location | Where to deliver the load |
| Current Cycle Used (Hrs) | How many of the 70 hours the driver has already used in the current 8-day cycle (0–70) |

## Outputs

- **Map** showing the route with stops and rests marked
- **Daily Log Sheets** filled out — one per calendar day, with the graph grid drawn, remarks populated, and hours totaled to 24

## Tech Stack

| Layer | Technology |
|-------|------------|
| Backend | Python, Django 4+, Django REST Framework |
| Frontend | React 19, TypeScript, Vite |
| Styling | Tailwind CSS |
| Map | Leaflet / React-Leaflet with CartoDB Voyager tiles |
| Geocoding | Nominatim (free, public, no API key) |
| Routing | OSRM (free, public, no API key) |

## Local Development

### Prerequisites

- Python 3.11+
- Node.js 18+

### Backend

```bash
cd backend
pip install -r requirements.txt
python manage.py runserver
```

The API runs at `http://localhost:8000`.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The dev server runs at `http://localhost:5173` and proxies `/api` requests to the Django backend automatically.

### API Endpoint

**POST** `/api/trip/plan/`

```json
{
  "current_location": "Dallas, TX",
  "pickup_location": "Houston, TX",
  "dropoff_location": "Miami, FL",
  "current_cycle_hours": 20
}
```

Returns route geometry, stops with reverse-geocoded city names, and daily log sheet data.

## Deployment

### Backend — Render

1. Create a **Web Service** on [render.com](https://render.com) connected to your GitHub repo.
2. Set **Root Directory** to `backend`.
3. Set **Build Command** to `pip install -r requirements.txt && python manage.py migrate --noinput`.
4. Set **Start Command** to `gunicorn config.wsgi:application --bind 0.0.0.0:$PORT`.
5. Add environment variables:

   | Key | Value |
   |-----|-------|
   | `DJANGO_SECRET_KEY` | (generate a long random string) |
   | `DJANGO_DEBUG` | `False` |
   | `DJANGO_ALLOWED_HOSTS` | `.onrender.com` |
   | `CORS_ALLOWED_ORIGINS` | Your Vercel URL, e.g. `https://your-app.vercel.app` |

### Frontend — Vercel

1. Create a new project on [vercel.com](https://vercel.com) connected to the same GitHub repo.
2. Set **Framework Preset** to Vite and **Root Directory** to `frontend`.
3. Add one environment variable:

   | Key | Value |
   |-----|-------|
   | `VITE_API_BASE` | Your Render backend URL, e.g. `https://truck-hos-api.onrender.com` (no trailing slash) |

4. Deploy. Then go back to Render and set `CORS_ALLOWED_ORIGINS` to the Vercel URL.

## HOS Rules Reference

Based on the *Interstate Truck Driver's Guide to Hours of Service* (FMCSA, April 2022):

| Rule | Limit | What happens when hit |
|------|-------|-----------------------|
| Driving window | 14 consecutive hours from first on-duty | No more driving until 10h off-duty |
| Driving limit | 11 hours within the window | No more driving until 10h off-duty |
| Rest break | 30 min after 8 cumulative driving hours | Break required (on-duty, off-duty, or sleeper) |
| Off-duty reset | 10 consecutive hours | Resets the 14h window and 11h driving limit |
| Cycle limit | 70 hours on-duty in 8 days | No driving until hours drop off or 34h restart |
| Restart | 34 consecutive hours off-duty | Resets the entire 70-hour cycle to zero |
