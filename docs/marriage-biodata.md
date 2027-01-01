# Marriage Biodata Maker

Public route /marriage-biodata-maker. No Firebase sign-in, new dependency, database or scheduled deletion job is required.

## Setup

1. Use the existing Vercel project and existing /api/razorpay/[action].js function. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in the server environment. Use a matched test pair on a preview deployment. Never set VITE_ variables for payment credentials. Existing Creator Pro checkout shares these keys.
2. Enable UPI and automatic capture for the Razorpay account. Follow https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/ for activation. Configure a gateway or Vercel firewall rate limit on POST /api/razorpay/bio-order before public traffic. A new webhook is not required.
3. Use npm ci and npm run build for the existing Vite and prerender pipeline. Use vercel dev for local API routes. Vite alone handles only the page. Keep Google Fonts stylesheet and font hosts, Razorpay checkout, frame and API hosts allowed in CSP.
4. After the preview checklist, use live keys in production and redeploy. Check the public page and /sitemap.xml. If Cloudflare serves the site, proxy both POST endpoints to the Vercel function without caching or body logging.

## Data handling

No draft storage. Leaving the maker unmounts its state. The tab resets at 24 hours, or on resume if the browser suspended timers. Original photos never go to the API. Free PDFs are made locally. Premium orders use a digest of the rendered JPEG. The paid export sends that JPEG to the function in memory, adds the paid frame and returns a no-store PDF. Do not enable request body tracing or session replay on this route. Browser downloads, user copies and gateway transaction records are separate from draft expiry.

One payment is bound to a single rendered page and design. The same signed request can retry the same document for up to 24 hours. Changing any data requires another order. If a tab closes after payment, use the payment ID in Razorpay for support and refund review. No cross-device recovery. A4 PDFs contain a flattened image for script fidelity, not searchable text.

## Manual checklist

- Signed out on phone and desktop, switch all three languages, enter Hindi (क्षेत्र, प्रीति), Punjabi (ਪ੍ਰੀਤ, ਸਿੱਖਿਆ) and English, check labels, name, longest rows and missing optional fields in the PDF.
- Add, replace and remove a portrait. Inspect all three free PDFs for clear A4 output, no watermark and no calls to the checkout API.
- Inspect all five premium previews. Cancel checkout, then complete a test payment. Confirm 4900 paise INR and capture, no Pro subscription, correct frame and no preview stamp.
- Reject missing or changed signatures, changed order, changed JPEG or template, stale ticket, refunded and uncaptured payments. Interrupt the export and retry the same page without another charge.
- Check reset, navigation and 24-hour expiry including tab suspension. Confirm no draft in local storage, database, logs or analytics. Check canonical, title, description, H1, FAQ JSON-LD and sitemap entry.
