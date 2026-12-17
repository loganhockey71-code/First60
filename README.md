# First 60 — Syracuse, NY
A buildless PWA with sourced Syracuse emergency help directory, on-device straight-line distance calculations, GPS or manually selected landmark, emergency guides, and offline cache. Facilities are geocoded using the US Census public address-ranges geocoder (approximate). The directory is sourced from facility operators, government and 211. No current opening status, availability or road safety is verified. The app does not require an account or paid APIs. Offline requires a successful initial visit; external maps, calls and live updates require connectivity.

Offline routes are calculated entirely on device from the 2025 Census TIGER/Line named streets, downloaded from https://www2.census.gov/geo/tiger/TIGER2025/ROADS/tl_2025_36067_roads.zip. The graph does not verify legal direction of travel, pedestrian access, closures, or building entrances. `tools/build-roads.py` generates the compact street graph. Published schedules use Syracuse local time; phone confirmations are private, user-recorded, and expire after 30 minutes. Directions are withheld when a shelter is scheduled closed or was recorded as closed/full in a recent phone check. No shelter status is claimed live; use the official Red Cross disaster shelter map or call 211 when connected.

The offline pack installs automatically, checks its complete asset inventory, and displays Offline ready only when verified. QR transfer was removed to simplify the emergency flow. Run `npm test` for status, routing, cache, weather and DIY regression checks.

First 60 is an emergency preparedness pilot, not a dispatch or live navigation system. Test the offline pack before an emergency. No paid APIs, account or camera access are needed to use the directory.



The weather panel refreshes official NWS active alerts for Onondaga County and NYZ018 while the app is open and connected. It does not send GPS coordinates, claims no current warnings only after both requests succeed, labels old information as saved, and removes expired alerts. It is not a push notification or replacement for phone emergency alerts. Connection errors are displayed as unknown or cached alerts, never as all-clear. For alerts when the app is closed, text ONONDAGA to 333111 for the official New York service (carrier rates may apply). Safety guidance is sourced from NWS, CDC and FoodSafety.gov. Survival tools include screen light and supported phone torch, local capture/download, Syracuse clock, outage elapsed timer, food/water guidance, GPS coordinates and local emergency checklist. Browser QA with the preview server stopped verified tools loaded, screen light, timer, guide and checklist persistence. Physical camera, GPS, flashlight need phone testing.

Step-by-step offline directions use street names, approximate distances and turn estimates from the cached map. Compass and motion access were removed after physical device failures. Six DIY household supply guides are cached automatically; their original suggestions link to official safety guidance. Do not make supplies when urgent protective action is needed.

## Run locally

Live demo: https://first60-emergency.creoa-9160.chatgpt.site/

Requires Node.js 20+ (no dependencies or paid services).

```sh
npm test
npm run dev
```

Open http://localhost:4173. Wait for Offline ready, then stop the server and refresh to test the cached guide and directory. Weather updates and calls require service. This pilot was developed with AI assistance.
