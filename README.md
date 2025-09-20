# fl511-app

Minimal TypeScript/Express server that queries fl511.com routes by handling anti-forgery tokens and cookies.

## Prerequisites
- Node.js 18+

## Install
```bash
npm install
```

## Development
```bash
npm run dev
```
Starts a development server with nodemon + ts-node.

## Build & Run
```bash
npm run build
npm start
```

## Usage
POST to `http://localhost:3000/route` with JSON body including addresses and coordinates (coordinates are required for now):

```bash
curl -X POST http://localhost:3000/route \
  -H 'Content-Type: application/json' \
  -d '{
    "from": "Miami, FL",
    "to": "Fort Lauderdale, FL",
    "fromLat": "25.7617",
    "fromLon": "-80.1918",
    "toLat": "26.1224",
    "toLon": "-80.1373"
  }'
```

Response is the JSON returned by `https://fl511.com/api/route/getroutes`.

## Notes
- The server uses `axios` with `axios-cookiejar-support` and `tough-cookie` to maintain the session between the token fetch (GET /) and the route request (POST /api/route/getroutes).
- If you want to provide only addresses (no lat/lon), we can add a geocoding step (e.g., Mapbox, Google, or Nominatim) — let me know and I can wire it in.
- Be mindful of the website's Terms of Service.
