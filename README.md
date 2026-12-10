# SMS Motor Driving School

React and Tailwind CSS website.

The public pages now use the DriCub demo templates in `theme/pages`, with their images, fonts, styles and scripts bundled under `public/dricub-assets`. The SMS logo and the supplied road-training image are local assets. The Vite build copies these pages into `dist`; the existing student registration and staff portal remain available. Public theme forms submit to the existing SMS enquiry API.

## Connect to the live API

The UI server connects to `https://api.smsdrivingschools.com` by default. Copy `.env.example` to `.env.local`, run `npm ci`, `npm run build`, then `npm run dev`. Open `http://127.0.0.1:4173` and use `/login` for staff sign-in with your backend staff account. Tokens stay on the Node server. Public enquiries and catalogue requests also go through Node.

When deploying behind HTTPS, set `SMS_PUBLIC_ORIGIN` in `.env.local` to your frontend's exact origin (for example `https://smsdrivingschools.com`). This allows same-origin sign-in and form submissions behind the reverse proxy. Restart Node after changing environment settings. Shell environment variables take precedence over `.env.local`.

The API hostname must resolve and have a valid HTTPS certificate. A working Django admin alone does not verify the `/api/auth/login/` and `/api/catalog/` endpoints; deploy this repository's Django API routes as well.

## Run with Django locally

Follow the [backend setup](../Backend/README.md) to migrate, seed the demo data, and create a staff account. Run Django at `http://127.0.0.1:8011`.

In a second PowerShell window, from the frontend directory:

```powershell
npm ci
npm run build
npm run dev
```

Open [the website](http://127.0.0.1:4173) or [the staff portal](http://127.0.0.1:4173/login). Sign in with the Django staff account. Website enquiries appear under **Enquiries** in the portal. The dashboard, directory, and calendar read from Django. The calendar opens on the report snapshot week so the seeded lessons are visible.

Use `npm run dev:site` for public-site editing with live reload. Both frontend servers use the configured Django catalogue and enquiry endpoints. To use local Django instead of the live API, set `SMS_BACKEND_URL=http://127.0.0.1:8011` in `.env.local` or the frontend terminal before startup.

Copy `.env.example` to `.env.local` to set contact details. An explicit `VITE_SMS_ENQUIRY_URL` takes precedence over local enquiry delivery. Standalone static builds use the bundled catalogue and the configured enquiry endpoint, WhatsApp, email, or downloadable draft.
## Serve the staff portal in production

The static `dist` upload serves the public website. Staff sign-in and dashboard requests require the Node server and a running Django backend.

On the server, build the frontend and run `npm run dev` under a process manager from the frontend directory. Set `SMS_BACKEND_URL` to override the live API, and `SMS_PUBLIC_ORIGIN` to your frontend's HTTPS origin. Keep Node on a private interface behind the HTTPS web server.

Keep the public site's static configuration and forward these paths to Node. For Nginx, with Node on its default port, add this inside the existing HTTPS server block:

```nginx
location ~ ^/(api/|login$|student-login$|dashboard$|logout$|vehicle-bills/|assistant-reports/|licence-documents/|licence-export\.(xlsx|pdf)$) {
    proxy_pass http://127.0.0.1:4173;
    proxy_set_header Host 127.0.0.1:4173;
}
```

The upstream Host header matches the Node server's local host check. Serve the full `dist` directory for the shared logo, photos, and JavaScript assets. After applying the configuration, open `/login` on the live site, sign in with a Django staff account, and verify the dashboard and sign-out redirect.

## Student hazard practice

The test selector offers **Test 1 — Animated road practice** and **Test 2 — Guided video practice**. Test 1 keeps the two original clips described below. Test 2 embeds the supplied DVSA video `SdQRkmdhwJs` through YouTube's IFrame Player API using the privacy-enhanced host; it does not download or rehost the video. It plays the guided replay from 39–72 seconds, with one SMS-authored scoring window at 64–69 seconds and a 3/5 pass mark. The tutorial includes hints, so its result is labelled guided SMS practice rather than an official DVSA result. Video availability depends on YouTube allowing embedding.

During Test 2 playback the iframe stops receiving pointer events so the surrounding video area can record mouse/touch clicks without pausing the video. Students can also use the **Hazard spotted** button or Space. Clicks use the player's media time, each hazard scores once, and the result shows **Passed** or **Not passed**. Controls work before the attempt; pausing, seeking and navigation interrupt an active attempt. Errors produce a retry message rather than a score. YouTube is loaded only after the student selects Test 2; the portal CSP permits its API scripts and privacy-enhanced frame on pages containing hazard practice.

Open **Hazard Practice** in the signed-in student portal. Two bundled original animated WebM clips contain three developing hazards. Students click the video, tap **Hazard spotted**, or use Space during playback. Each hazard awards 5–1 points according to its five-part timing window; repeated clicks cannot score the same hazard twice. The SMS practice pass mark is 60% (9/15), separate from any official licensing test. Results and replay feedback are held in memory for the current attempt, not saved to Django.

Rapid, rhythmic or excessive clicking invalidates that clip. Pausing, seeking, changing playback speed, switching tabs or leaving the section interrupts the attempt. Browser playback errors do not create results. Clips and modules are local assets; no reference-site videos are embedded or copied.

Clip definitions and reviewed timing windows live in `public/hazard-data.mjs`; media lives in `public/hazard-clips/`. To add school footage, put a permitted WebM video in that folder and add its actual duration and instructor-reviewed non-overlapping scoring windows to the definitions. Keep the correct hazard count and pass-mark copy in `public/hazard-practice.mjs` in sync. The included animations are authored in `scripts/hazard-scene.mjs` and can be regenerated using `node scripts/build-hazard-videos.mjs` with a local Chromium debugging instance on port 9334. Serve `dist/hazard-clips/` alongside the other built assets.

Run `node --test hazard-practice.test.mjs` for scoring checks. `node scripts/check-hazard-browser.mjs` uses that local debugging instance and an isolated portal fixture to verify video playback, clicks, results, replay, interruption and mobile layout without student credentials.

Run `node --test hazard-practice.test.mjs hazard-youtube.test.mjs` to also check Test 2 screen clicks, pass/fail, retries, cleanup and playback failures with a simulated YouTube player. For manual browser verification, `node scripts/check-hazard-browser.mjs --serve-only` serves the isolated portal at `http://127.0.0.1:4334/fixture#hazard-practice`.

## Live Google reviews

The homepage includes a testimonial slider above the training banner. It loads the Vanchiyoor listing automatically without a branch selector. It requests fresh reviews from `/api/google-reviews/` as the panel approaches the viewport. Google Places API (New) returns up to five reviews sorted by relevance, rather than the complete review history. Author attribution, source links, rating totals and translations are retained. Review content is not saved or cached by the application.

To enable live data, put a server-restricted Google Places API (New) key and each branch's verified Place ID in the ignored `.env.local`, using the `GOOGLE_PLACES_API_KEY` and `GOOGLE_PLACE_ID_*` names in `.env.example`. Enable Places API (New) and billing in the associated Google Cloud project. Keep the key server-side; never use a `VITE_` prefix. Verify each Place ID belongs to the correct SMS branch using Google's Place ID finder. Restart the Node server after changing configuration. Missing branch configuration or a Google error displays a direct Google reviews link without invented testimonials or ratings.

The reviews field uses Google's Enterprise + Atmosphere billing tier. Configure Cloud API quotas and key restrictions for your server. The local server limits upstream calls to `GOOGLE_REVIEWS_REQUESTS_PER_MINUTE` (default 30) and combines simultaneous requests to the same branch. Set a suitable limit for production traffic. Serve this API through Node; a static-only upload cannot fetch private-key Google data. Add `/api/google-reviews/` to the HTTPS reverse proxy using the same upstream settings shown above. Maintain your site's public privacy policy and terms to cover the Google Maps service. See [Place Details](https://developers.google.com/maps/documentation/places/web-service/place-details) and [Google attribution requirements](https://developers.google.com/maps/documentation/places/web-service/policies).

Run the isolated API checks with `node --test google-reviews.test.mjs`. Their response fixtures are used only in tests and never displayed on the website.

## Ask Maya

Open **Ask Maya** at the lower right of any dashboard page. The staff assistant reads the current Django records for attendance, pending and paid fees, driving lessons, fuel, and other dashboard reports. Include a branch, date in `YYYY-MM-DD`, or month such as `November 2026` to narrow the request. Each reply offers a PDF of its report. The portal keeps up to 20 replies for the current sign-in session.

For general questions and additional phrasing, run a local Ollama model and set `SMS_ASSISTANT_MODEL` to its installed model name before starting the preview. Only the question is passed to the local model. Dashboard records are queried separately through the staff APIs.
