# India tool exports

Use the existing Vite build, prerender and Vercel API deployment. No new packages or database migrations. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET only on the server, enable UPI and automatic capture. Use test credentials only on isolated previews. Seller packs use the current signed-in Creator Pro entitlement and pricing, including scheduled discounts.

Route POST /api/razorpay/kit-order and /api/razorpay/kit-export to the existing dynamic function. Disable caching, request body logs and session replay on these pages. Configure rate limiting on guest order creation. The order binds the product, amount and SHA-256 digest of the submitted export to a server ticket. Only the verified paid request sends the prepared content to the function. No application database writes for guest exports. If processing fails after payment, retry the same document in the open tab within 24 hours. There is no account history for guest downloads.

## Manual checks before live sales

- /exam-form-kit at ₹19. Set custom dimensions and confirm exact JPEG byte counts (KB × 1024). The encoder pads with JPEG comments. Confirm acceptance by the intended portal, inspect the crop and print at actual size. The print crop is independent of the upload crop.
- /ats-resume-maker at ₹49. Switch all four roles, check long text and page breaks, copy the PDF text into a plain text editor. English ASCII only. The preview shows content, not pagination. No ATS score guarantee.
- /bulk-certificates-id-cards at ₹199. In sheet1 of a plain .xlsx, use Name, ID, Detail as the first three headers. Format IDs as text. Check 1, 8, 9, 100 and 101 entries. Confirm one certificate per page or eight text-only cards per page. Check all entries before checkout.
- For all three, exercise dismissal, rejection of changed payload, amount, signature and pending capture, then verified download and same-ticket retry. Confirm existing biodata checkout still works.
- /tools/product-image-studio. Check signed-out, free, Pro and admin states. Apply seller preset, process the entire batch and inspect the two JPEG folders. Existing free individual and ZIP downloads remain. Sizes are suggested presets, not approval guarantees.
