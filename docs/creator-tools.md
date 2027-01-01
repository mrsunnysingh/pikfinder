# Creator tools rollout

## Creator Pro and admin

Existing plan pricing stays unchanged. The site uses the existing Pro and admin entitlement for local editor controls. Browser exports do not consume AI quota. They are client-side conveniences, not protected remote services.

- Open PikStudio, add a text layer and choose AI Studio or Export > Batch versions. Select an unlocked visible layer. Enter up to 20 replacement lines of 90 characters each. Check the longest line, then export PNGs in a ZIP. This does not auto-fit the type or change the saved canvas.
- Use Branded social sizes from Studio, Resize, Convert, Compress or Background Remover. Choose fit or centre crop, background and an optional text watermark. The ZIP includes 1080 square, 1080 × 1350, 1080 × 1920 and 1200 × 630 PNGs.
- The palette extractor exports CSS and JSON with black or white foreground colours. OCR supports Punjabi and manual correction without payment.

## Optional paid AI

1. Keep PIKFINDER_AI_KEY absent until ready. Do not add a VITE_ prefix. Existing integrations are separate.
2. In Vercel, open PikFinder > Settings > Environment Variables. Add PIKFINDER_AI_KEY as a sensitive production variable with an OpenAI API project key. Optional PIKFINDER_AI_MODEL overrides gpt-4.1-mini. Choose a vision and text model supporting the Responses API. Redeploy Vercel. The existing Cloudflare /api proxy forwards requests.
3. Firebase Admin and ADMIN_UID must already be configured. GET /api/ai/creator reports feature availability from key presence, not account balance. POST checks the Firebase token and current Pro status or server admin identity before reserving quota. No payment is captured by this endpoint. Buying one guest document does not grant Pro.
4. Firestore creatorAiUsage counts up to 10 requests per account and 200 total per UTC day via server transactions. Provider failures after reservation count. These are request caps, not a currency budget. Use a separate provider project and monitor spend. Remove the key and redeploy to disable the new features.
5. Only pressing Generate sends a reduced JPEG with optional brief, or up to 4500 characters of OCR text. The app stores usage counts, not prompts. The provider request uses store=false. Avoid sensitive inputs and review generated copy before publishing. The privacy page describes optional Creator AI processing.

## PikCircle

Open your own creator profile for the checklist. A verified active email account, public name, photo, permanent custom handle, 40-character bio, skill, HTTPS portfolio and three approved posts are required. The server checks the same conditions at application and approval. Existing badges are not revoked retroactively. Approved post count is not proof of original authorship.

Open /admin#pikcircle, inspect the applicant profile and work, check identity, portfolio ownership, originality and conduct. Approve only a pending request. Decline with feedback or revoke from the queue. A creator can see feedback on their profile, make changes and reapply. A Pro purchase never awards a creator badge.

## Manual checks

- Compare free, expired, Pro and admin sessions. Confirm that normal free downloads remain available and local export ZIPs open on desktop and mobile.
- With the AI key absent, confirm the disabled notice. After activation, check a single caption, OCR translation and Studio headline, then verify limits and rejection of free accounts.
- Try an incomplete profile, a pending review, an updated profile during review, rejection and reapplication. Ensure only the owner admin can approve.
