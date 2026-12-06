# Kisan Mitra

Next.js app containing the Kisan Mitra frontend and same-origin AI API routes.

```bash
npm install
npm run dev
```

Copy `.env.example` to `.env.local` and set `OPENAI_API_KEY` and `OPENWEATHER_API_KEY`. Next.js loads both keys only on the server. Never put secrets in `NEXT_PUBLIC_*` variables. The app and its API routes run together; there is no separate API server to deploy.

## Integrations

- `NEXT_PUBLIC_ESP32_BASE_URL`: ESP32 hotspot base URL. Defaults to `http://192.168.4.1`.
- `OPENAI_API_KEY`: secret used only by the backend to authenticate OpenAI API requests.
- `OPENAI_MODEL`: OpenAI chat model for Mitra and Advisory. Defaults to `gpt-4o-mini`.
- `OPENAI_VISION_MODEL`: image-capable OpenAI model for cloud Diagnose. Defaults to `gpt-4o-mini`.
- `OPENWEATHER_API_KEY`: private OpenWeather API key used by the server-side weather route.
- `OPENWEATHER_CITY`: city query for OpenWeather. Defaults to `Sambalpur,IN`.

Mitra, Advisory, cloud Diagnose, and weather use same-origin Next.js route handlers at `/api/assistant`, `/api/advisory`, `/api/diagnosis/fallback`, and `/api/weather`. Diagnose still tries ESP32 first; if local inference is unavailable or inconclusive, cloud fallback sends the image to OpenAI vision. OpenAI output is qualitative; cloud diagnosis does not report a calibrated confidence percentage. Weather uses OpenWeather's geocoding, current weather, and five-day/three-hour forecast APIs; the OpenWeather key remains server-side.

The API routes validate input and apply an in-memory per-IP request limit. Deploy the app behind HTTPS. On the Weather page, enter a city name to see location suggestions, then choose a result to load its conditions and forecast; `OPENWEATHER_CITY` remains the default.

The ESP32 client uses the fixed prototype IP `192.168.4.1` by default. It checks `GET /health`, `GET /device/info`, `GET /model/status`, then sends a `multipart/form-data` `POST /predict` with an `image` field. ESP32 predictions use the unified fields `success`, `source`, `crop`, `disease`, `confidence`, `modelVersion`, and optional `recommendation`. A local confidence below the working 75% threshold is treated as inconclusive rather than trusted automatically.

Cloud fallback sends the original image to `POST /api/diagnosis/fallback` and returns `{ success, source: "openai", crop, disease, confidence: null, explanation, recommendation }`. Advisory/chat responses use `recommendation`/`reply`.

The weather route returns `location`, `current` (`temperature`, `feelsLike`, `high`, `low`, `humidity`, `windSpeed`, `rainChance`, `condition`), and five forecast entries (`day`, `date`, `high`, `low`, `rainChance`, `condition`). Forecast condition values are `rain`, `sun`, or `cloud`. If OpenWeather is unavailable or the key is missing/invalid, the UI shows an error instead of presenting sample values as live.

The Next.js API routes are same-origin with the frontend, so no separate API URL or CORS setup is needed. The ESP32 and phone must still be able to reach each other on the local Wi-Fi network. HTTPS pages may be blocked from calling an HTTP-only device by browser mixed-content rules, so test the chosen deployment origin on the target device.

## Sample content

Farm entries are illustrative UI content, marked as sample/demo data. No live farm storage service is assumed or called.
