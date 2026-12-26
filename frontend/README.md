# InterviewNest local development

## Run locally

1. Start MongoDB locally.
2. In `Backend`, copy `.env.example` to `.env`. Set a private `JWT_SECRET` and your MongoDB URI. Set a private `RECRUITER_SIGNUP_CODE` and share it only with approved recruiters; without it, public recruiter signup stays disabled. `GROQ_API_KEY` enables AI; the default model is `openai/gpt-oss-20b`, or set `GROQ_MODEL` to another model enabled for your account. `LIVEAVATAR_API_KEY` enables the avatar integration. For an owned avatar, set `LIVEAVATAR_AVATAR_ID`; for free testing, set `LIVEAVATAR_IS_SANDBOX=true` to use LiveAvatar's sandbox avatar for short sessions. Keep real credentials only in `Backend/.env`, never in `.env.example`.
3. Install and start the backend:

   ```powershell
   cd Backend
   npm install
   npm run dev
   ```

4. In a second terminal, install and start the frontend:

   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

   Open `http://localhost:4500`. The frontend uses `http://localhost:7000` by default. To change it, set `VITE_BACKEND_URL` in `frontend/.env`.
   Local development uses `http://localhost:4500` as the site URL. Production builds also require `VITE_SITE_URL` to be set to the deployment host's public HTTPS origin; the build generates absolute canonical/Open Graph URLs, `sitemap.xml`, and `robots.txt` from that value. Free hosts such as Vercel assign a `*.vercel.app` URL after deployment.

## Checks

Run `npm test`, `npm run lint`, and `npm run test:bundle` in `frontend` (set `VITE_BACKEND_URL` and `VITE_SITE_URL` for the production bundle); run `npm test` in `Backend`.

## Recruiter-assigned AI interviews

Recruiters can schedule an AI interview for an existing candidate account by email, select a role, interview type, language (English or Hindi), and local date/time. The assignment appears in the candidate dashboard and can be started from 15 minutes before its scheduled time. No invitation email is sent.

After the candidate finishes, the report appears in the recruiter dashboard with answer-based feedback. AI scores are advisory; the recruiter records the final decision. Webcam-derived cues and candidate self-checks are not included in recruiter reports or hiring decisions.

## Real-time video limitations

Video calls use peer-to-peer WebRTC. Without provider credentials they use public STUN only, with an in-call warning that restrictive networks may fail. For managed TURN, create a Twilio API Key in the Twilio Console, then set the Account SID, API Key SID, and API Secret as `TWILIO_ACCOUNT_SID`, `TWILIO_API_KEY`, and `TWILIO_API_SECRET` in `Backend/.env`. Keep them server-side; never put them in `frontend/.env` or paste them into chat. Restart the backend after updating the environment. The backend issues 10-minute ICE credentials to authenticated clients through `GET /api/meetings/ice-servers`. See the [Twilio Network Traversal Service API](https://www.twilio.com/docs/stun-turn/api). Verify calls from two separate clients and restrictive networks before production.
