// Unique, 300+ word editorial guides for AI, privacy, creative, color, QR, OCR, and design tools.
export const TOOL_GUIDES_PART3 = {
  'background-remover': {
    heading: 'AI Background Removal 100% Inside Your Browser — Zero Uploads',
    paragraphs: [
      'Removing image backgrounds used to mean either painstakingly tracing edges with a Photoshop pen tool or paying per-credit fees to cloud background-removal APIs while uploading your private photos to third-party servers. PikFinder Background Remover brings neural-network subject segmentation directly to your browser.',
      'Powered by the open-source U2-Net deep-learning model running locally via ONNX Runtime Web, the tool analyzes your portrait, product shot, pet photo, or logo right on your device, separates the foreground subject cleanly from the background, and exports a crisp transparent PNG cutout.',
      'The first time you run the tool, your browser downloads and caches the compact model weights (~40MB) locally—after that, subsequent images process offline-capable in seconds with zero credit limits, zero sign-ups, and zero watermarks. Because no pixel ever leaves your machine, it is completely safe for confidential e-commerce product launches, passport prep, and personal portraits.',
      'Once you have your transparent PNG, you can immediately place it onto clean brand colors using Add Background or bring it into Creator Studio to design YouTube thumbnails, flyers, and product banners.'
    ],
    tipsHeading: 'Tips for Razor-Clean Background Cutouts',
    tips: [
      'Use photos where the foreground subject has clear contrast and separation from the background.',
      'Even lighting without heavy harsh shadows behind hair or product edges yields noticeably cleaner alpha masks.',
      'After exporting your transparent PNG, pair it with Add Background to create clean white Amazon/Shopify product shots.',
      'For YouTube thumbnails, combine your cutout with a bold gradient backdrop in Creator Studio.'
    ],
  },
  'add-background': {
    heading: 'Add Solid Colors or Pad Transparent Cutouts to Square & Custom Sizes',
    paragraphs: [
      'Once you remove the background from a product photo or portrait—or download a transparent PNG logo—many marketplaces, social profiles, and document forms require a clean solid background (like pure white `#FFFFFF`) or specific square padding instead of raw transparency.',
      'PikFinder Add Background composites transparent PNGs onto any custom hex color or curated backdrop swatch right in your browser, while also letting you add balanced padding or fit square 1:1 and custom aspect-ratio canvases without cropping your subject.',
      'E-commerce sellers on Amazon, Flipkart, Etsy, and Shopify routinely need pure white backgrounds with comfortable margins around products. Social creators use soft pastels or dark slate backdrops to turn isolated icons and portraits into cohesive avatars and thumbnails. Doing this locally ensures crisp edges and instant PNG or JPG exports with zero watermarks.',
      'Drop in your transparent cutout, choose your background color and padding ratio, preview the result live, and export ready-to-publish visuals in seconds.'
    ],
    tipsHeading: 'Backdrop & Padding Best Practices',
    tips: [
      'Use pure white (`#FFFFFF`) for e-commerce marketplace compliance and official passport/ID prep.',
      'Leave 10–15% breathing margin around logos and products when padding to a 1:1 square canvas.',
      'Save as JPG if you want a smaller file size once the background is solid, or PNG for sharpest UI edges.',
      'Sample harmonious backdrop shades from another photo first using Color Palette Extractor.'
    ],
  },
  'remove-metadata': {
    heading: 'Strip Hidden EXIF, GPS Location & Camera Data Before Sharing Photos',
    paragraphs: [
      'Almost every photo snapped on a modern smartphone or digital camera carries invisible metadata embedded inside the file header. Known as EXIF, IPTC, and XMP data, these hidden tags frequently store the exact GPS latitude and longitude where the photo was taken, timestamps, device model, serial numbers, and even embedded preview thumbnails.',
      'When you post raw photos directly to websites, forums, classified listings, or client deliverables, anyone who downloads the file can inspect those hidden coordinates—potentially revealing your home, office, or shooting location. Removing metadata also trims extra dead kilobytes from web images.',
      'PikFinder Remove Metadata reads your photo locally inside your browser, shows you every hidden tag currently embedded, and writes a fresh, clean copy with all EXIF, GPS, and camera metadata completely stripped—without ever uploading your sensitive file to an external server.',
      'Your visible pixels, resolution, and sharpness remain intact while your privacy stays protected.'
    ],
    tipsHeading: 'When You Should Always Strip Photo Metadata',
    tips: [
      'Always strip GPS tags before uploading photos to online marketplaces, classified ads, or public forums.',
      'Clean client assets and editorial submissions when you do not want camera settings or timestamps exposed.',
      'Remember that some social networks strip EXIF automatically, while direct file shares, blogs, and email attachments keep it intact.',
      'Want to inspect tags before deleting them? Check them cleanly with EXIF Viewer.'
    ],
  },
  'exif-viewer': {
    heading: 'Inspect Hidden EXIF, Camera Settings & GPS Coordinates in Any Photo',
    paragraphs: [
      'Curious what lens, shutter speed, ISO, and aperture captured a crisp photograph—or wondering whether a picture you are about to share still carries private GPS location coordinates inside it? Hidden metadata reveals the complete technical story behind a digital image.',
      'PikFinder EXIF Viewer parses embedded EXIF, GPS, and camera tags locally inside your browser and presents them in a clear, readable table: camera make and model, focal length, f-stop, exposure time, ISO sensitivity, capture timestamp, color space, and GPS coordinates when present.',
      'Photographers use EXIF Viewer to audit exposure settings and lens performance across shoots, while privacy-conscious creators use it to verify whether exported files from editors or phones have properly stripped sensitive location data. Because the inspection happens 100% client-side, your private photos are never transmitted over the internet.',
      'If the viewer uncovers location tags or device identifiers you would rather remove, switch directly to Remove Metadata to export a clean copy.'
    ],
    tipsHeading: 'Understanding Common EXIF Fields',
    tips: [
      'GPSLatitude / GPSLongitude reveal the exact map coordinates where a phone or GPS-enabled camera took the shot.',
      'ExposureTime, FNumber, and ISOSpeedRatings show the exposure triangle settings used for the photograph.',
      'Software and DateTimeOriginal help verify whether an image was edited or exported from a design app.',
      'If no metadata appears, the image was likely already stripped by a messaging app or social platform.'
    ],
  },
  'watermark-image': {
    heading: 'Protect Photography Proofs & Design Previews With Custom Watermarks',
    paragraphs: [
      'Sending unwatermarked high-resolution drafts or portfolio proofs before final approval can invite unauthorized reuse. Adding a clean, balanced text watermark lets clients review lighting, framing, and layout clearly while keeping ownership unmistakable.',
      'PikFinder Watermark Image lets you stamp custom text watermarks across photos and graphics right inside your browser—with full controls for text content, font size, color, opacity, and placement (center, corners, or tiled diagonal coverage).',
      'Unlike rigid batch watermarkers that plaster ugly opaque stamps across faces, adjustable opacity lets you place subtle copyright marks or prominent client-proof banners cleanly without ruining visual evaluation. Every pixel processes locally on your device, so confidential proofs and unreleased artwork stay strictly private.',
      'Once approved by your client, simply send your unwatermarked master file—keeping your archive clean and your workflow fast.'
    ],
    tipsHeading: 'Smart Watermarking Tips for Creators',
    tips: [
      'Keep opacity around 25%–45% for proof watermarks so clients can still judge colors and facial expressions.',
      'Place text near key focal edges rather than empty corner sky that could easily be cropped away.',
      'Include your brand name, handle, or "DRAFT PROOF" with the current year for clear provenance.',
      'Always keep your unwatermarked original saved separately—watermarks cannot be cleanly undone once flattened.'
    ],
  },
  'blur-image': {
    heading: 'Blur or Pixelate Faces, License Plates & Sensitive Info Locally',
    paragraphs: [
      'Before publishing tutorial screenshots, street photography, customer testimonials, or support guides, hiding sensitive details—like email addresses, API keys, license plates, house numbers, or bystanders’ faces—is essential for privacy and legal safety.',
      'PikFinder Blur / Pixelate Image makes redacting sensitive regions effortless right inside your browser. Upload your image, drag boxes directly over the exact areas you want to obscure, choose between smooth Gaussian blur or classic mosaic pixelation, and adjust intensity until text and features are completely unreadable.',
      'Because redaction happens 100% client-side in browser memory, you never expose private API keys, financial documents, or unblurred bystander faces to an external cloud server just to censor them. Once exported, the blurred pixels are permanently baked into the output file so they cannot be reversed.',
      'Ideal for bloggers, software documentation authors, journalists, and social media creators.'
    ],
    tipsHeading: 'Security & Privacy Redaction Tips',
    tips: [
      'For sensitive text like passwords, keys, or account numbers, use strong pixelation or high blur radius—weak blur can sometimes be guessed.',
      'Always zoom in on the exported image to verify zero legible characters peek past selection edges.',
      'Check reflections in mirrors, screens, or car windows before publishing street or desk photos.',
      'Pair with Remove Metadata if the original screenshot or photo also contains hidden timestamps or GPS tags.'
    ],
  },
  'gif-maker': {
    heading: 'Turn Multiple Images Into Smooth Animated GIFs in Your Browser',
    paragraphs: [
      'Animated GIFs remain one of the easiest ways to demonstrate UI micro-interactions, before-and-after photo edits, product angles, or step-by-step tutorials inside blog posts, GitHub READMEs, emails, and messaging apps—no video player required.',
      'PikFinder GIF Maker lets you upload two or more PNG or JPG frames, reorder their sequence, tune the exact frame delay (speed), and encode a clean animated GIF directly inside your browser using lightweight JavaScript GIF encoding.',
      'Because every frame is assembled locally on your machine, proprietary product prototypes and unreleased app screenshots stay completely private with zero server queues and zero corner watermarks. Watching the live preview lets you fine-tune pacing—whether you want a snappy 150ms step animation or a calm 1-second slideshow.',
      'Download your finished `.gif` ready to drop into Notion, Slack, Substack, WordPress, or social feeds.'
    ],
    tipsHeading: 'Tips for Crisp, Lightweight Animated GIFs',
    tips: [
      'Keep all input frames at the same dimensions or aspect ratio so the animation never jumps between frames.',
      'Resize huge frames under 800px–1000px wide first so your final GIF file stays lightweight and loads fast.',
      'Use 600ms–1200ms frame delays for readable before/after or step-by-step UI comparisons.',
      'GIFs are limited to 256 colors per frame—high-contrast UI graphics animate cleaner than noisy video stills.'
    ],
  },
  'color-palette-extractor': {
    heading: 'Extract Harmonious HEX Color Palettes From Any Photo or Design',
    paragraphs: [
      'Staring at a blank color wheel often leads to clashing combinations, whereas real-world photography and polished artwork already possess natural lighting balance and cohesive color harmony. Pulling colors directly from an inspiring photo is a classic designer shortcut.',
      'PikFinder Color Palette Extractor analyzes any uploaded image right in your browser, identifies its dominant color clusters, and displays crisp color swatches complete with one-click copyable HEX codes.',
      'Web designers use it to match landing-page accent buttons and card surfaces to a hero photograph. Brand builders sample mood-board images to define cohesive 5-color identity kits. Social creators extract tones from product shots so headline typography blends effortlessly with photography.',
      'Because analysis runs locally via Canvas pixel sampling, inspiration boards and confidential client concepts never leave your computer.'
    ],
    tipsHeading: 'How to Turn Extracted Swatches Into a UI Palette',
    tips: [
      'Assign 1 muted neutral swatch as your background, 1 deep shade for text, and 1 vibrant swatch strictly as your CTA accent.',
      'Test extracted text and background combinations for at least 4.5:1 WCAG contrast before shipping.',
      'Need a specific pixel shade rather than an average cluster? Switch to Image Color Picker.',
      'Use your extracted HEX codes directly inside PikFinder Gradient Generator or Creator Studio.'
    ],
  },
  'color-picker': {
    heading: 'Pick Exact Pixel HEX & RGB Color Codes From Any Image Online',
    paragraphs: [
      'When you need the exact brand blue from a logo, the subtle slate gray used in a UI screenshot, or a warm highlight tone from a photograph, guessing colors by eye almost never matches cleanly.',
      'PikFinder Image Color Picker turns any uploaded image into a precision browser eyedropper. Move your cursor across the image to inspect live pixel color readouts, zoom into fine details, and click any pixel to copy its exact HEX and RGB values straight to your clipboard.',
      'Unlike browser extensions that only sample visible viewport pages or desktop utilities requiring installation, this tool works reliably on local PNG, JPG, WebP, and SVG files across Windows, Mac, Linux, and mobile—with zero file uploads to external servers.',
      'Ideal for front-end developers matching CSS tokens, illustrators checking shading consistency, and marketers aligning campaign graphics with brand guidelines.'
    ],
    tipsHeading: 'Precision Color Sampling Tips',
    tips: [
      'Avoid sampling right along anti-aliased edges of text or logos—pick from the solid center of a shape for true color.',
      'Sample 2–3 nearby pixels in noisy photographs to confirm you are grabbing the clean representative tone.',
      'Keep a short palette note of your Primary, Secondary, Surface, and Border hex codes for consistent reuse.',
      'Want an automatic 5-color summary of the whole image instead? Try Color Palette Extractor.'
    ],
  },
  'image-diff': {
    heading: 'Compare Two Images Pixel-by-Pixel to Spot Subtle Visual Changes',
    paragraphs: [
      'Reviewing subtle UI revisions, verifying whether image compression altered fine product textures, or checking print proofs against master exports is tough when switching back and forth between two tabs. Our eyes easily miss minor spacing shifts, color drift, or single-pixel artifacts.',
      'PikFinder Image Diff Checker compares two uploaded images pixel-by-pixel directly inside your browser, calculating the exact difference percentage and highlighting every changed pixel on a visual diff overlay.',
      'Front-end engineers and QA teams use it for quick visual regression checks between staging and production screenshots. Designers use it to compare before-and-after retouches or validate that exported PDFs/WebPs preserve layout alignment. Keeping comparison 100% client-side ensures unreleased product screens and private designs remain confidential.',
      'Upload your baseline and revised images to spot every change objectively in seconds.'
    ],
    tipsHeading: 'Tips for Accurate Pixel Comparisons',
    tips: [
      'Ensure both images share exact pixel dimensions for an aligned 1:1 pixel-by-pixel comparison.',
      'When comparing lossy JPGs, tiny 1%–2% compression differences across flat areas are normal.',
      'Use lossless PNG screenshots for UI regression checks so compression noise does not mask real layout shifts.',
      'Inspect highlighted diff regions closely to distinguish intentional content updates from alignment bugs.'
    ],
  },
  'qr-code-generator': {
    heading: 'Design Custom Branded QR Codes With Logos, Gradients & 4K/SVG Export',
    paragraphs: [
      'Plain black-and-white QR squares get the job done, but custom branded QR codes with clean rounded eyes, subtle brand gradients, a centered logo, and a clear "SCAN ME" call-to-action frame consistently earn higher scan rates on flyers, product packaging, restaurant menus, and business cards.',
      'PikFinder Advanced QR Code Generator lets you build 12 types of scannable QR codes—including Website URLs (with built-in UTM tracking), Wi-Fi network logins, vCard digital contacts, WhatsApp direct chats, Emails, Phone numbers, Map locations, Calendar events, Payments, and Social profiles—all 100% locally in your browser with zero tracking redirects or expiring links.',
      'That "no middleman redirect" detail matters: many free online QR tools secretly route your code through a shortener that expires after a 14-day trial unless you pay monthly. PikFinder encodes your actual destination directly into the QR matrix so your printed codes work forever.',
      'When you add a center logo or custom corner shapes, the generator automatically enables Error Correction Level H (30% data redundancy) and protective badge padding so smartphone cameras scan smoothly. Export up to Ultra 4K PNG (4096px), scalable Vector SVG, or print-ready A4 PDF in one click.'
    ],
    tipsHeading: 'Rules for 100% Reliable Custom QR Scanning',
    tips: [
      'Maintain strong foreground-to-background contrast—dark foreground patterns on light backgrounds scan fastest on all cameras.',
      'Always test your custom QR code with at least two different phone cameras before sending flyers or packaging to print.',
      'Export Vector SVG or Print PDF whenever placing a QR code onto posters, menus, or business cards.',
      'Keep URLs concise (avoid huge query strings) so the QR dot grid stays sparse and easy to scan from a distance.'
    ],
  },
  'ocr-image-to-text': {
    heading: 'Extract Editable Text From Screenshots, Photos & Scans Offline-Ready',
    paragraphs: [
      'Retyping paragraphs from a photographed book page, a locked screenshot, a receipt, or a scanned PDF image wastes valuable time and introduces typos. Optical Character Recognition (OCR) converts pixels of letters back into selectable, copy-ready text in seconds.',
      'PikFinder OCR - Image to Text runs Tesseract.js directly inside your browser across 12 major languages including English, Spanish, French, German, Portuguese, Italian, Dutch, Hindi, Arabic, Simplified Chinese, Japanese, and Korean. On first use for a language, your browser downloads and caches the compact language model locally—after that, every scan runs privately on your device with zero image uploads.',
      'Because confidential invoices, legal letters, IDs, and handwritten study notes never get sent to cloud OCR APIs, you can extract text safely without compromising document privacy. Copy the recognized text directly to your clipboard or download it cleanly for editing.',
      'For the highest accuracy, upload sharp, upright images with dark text on an evenly lit light background.'
    ],
    tipsHeading: 'How to Get Maximum OCR Accuracy',
    tips: [
      'If your photo is tilted or sideways, straighten it with Rotate Image first—upright text recognizes far more accurately.',
      'Crop out decorative borders, busy icons, or irrelevant sidebars using Crop Image before running OCR.',
      'Choose the exact document language (or Hindi/Arabic/etc.) from the selector before scanning.',
      'Ensure lighting across paper scans is even with no harsh phone shadows covering words.'
    ],
  },
  'background-generator': {
    heading: 'Create Custom Gradient, Mesh & Abstract Backgrounds in HD',
    paragraphs: [
      'Finding a background texture that matches your exact brand colors without distracting text overlays or awkward watermarks can take longer than designing the whole slide or hero banner. Generating custom procedural backgrounds gives you complete control over mood, contrast, and color harmony.',
      'PikFinder Background Generator lets you craft smooth multi-stop gradients, organic mesh blurs, geometric patterns, and clean minimalist backdrops directly in your browser and export crisp HD PNGs ready for websites, YouTube thumbnails, presentation slides, and social carousels.',
      'Every parameter—angle, color stops, noise grain, and contrast—updates live so you can keep text areas calm and readable while giving sections modern depth. Because rendering runs client-side, you can generate unlimited variations for client projects and commercial templates with zero sign-ups.',
      'Pair generated backdrops with foreground cutouts from Background Remover or open them directly inside Creator Studio.'
    ],
    tipsHeading: 'Designing Readable Backgrounds for Text',
    tips: [
      'Keep subtle contrast variation behind headlines so typography stays effortless to read on mobile.',
      'Add a gentle film grain or subtle mesh transition to prevent flat gradient color banding on large monitors.',
      'Sample 2–3 colors from a brand photo using Color Palette Extractor for instant visual consistency.',
      'Export at 1920×1080 or higher for full-screen presentation slides and hero banners.'
    ],
  },
  'gradient-generator': {
    heading: 'Build Smooth CSS & SVG Gradients Without Muddy Color Transitions',
    paragraphs: [
      'CSS gradients replace heavy background images with zero-kilobyte code that stays razor sharp on every Retina display—yet picking two random colors often produces a dull grayish band across the middle or harsh transitions that feel dated.',
      'PikFinder Gradient Generator gives developers and designers an interactive canvas to craft linear and radial gradients, adjust stop positions and angles, preview dark and light surface contrast, and copy clean, production-ready CSS or export scalable SVG and PNG assets.',
      'To avoid muddy midpoints when blending opposite colors on the color wheel (like blue into yellow or red into cyan), insert a bright intermediate third stop in a neighboring hue—keeping the entire blend luminous and modern. You can also test subtle glassmorphism and card-glow gradients in real time.',
      'Copy the generated CSS directly into Tailwind/vanilla stylesheets or export artwork straight into Creator Studio.'
    ],
    tipsHeading: 'CSS Gradient Tips for Modern UI',
    tips: [
      'Use subtle low-contrast gradients (10%–15% lightness shift) for SaaS backgrounds and cards so text stays crisp.',
      'Add a transitional third stop whenever blending complementary colors to eliminate gray dead zones.',
      'Export as SVG when importing smooth vector gradients into Figma or Illustrator.',
      'Always verify white or dark text readability across both ends of the gradient.'
    ],
  },
  'creator-studio': {
    heading: 'Design Social Posts, Flyers, Thumbnails & Brand Graphics in Your Browser',
    paragraphs: [
      'Not every quick graphic needs a bloated desktop suite or a paid subscription locked behind export paywalls. PikFinder Creator Studio is a fast, browser-native visual design editor built to take you from blank canvas or free stock asset to finished PNG, JPG, SVG, or print-ready PDF in minutes.',
      'Start from 90+ ready-made templates or exact platform presets (Instagram posts, Stories, YouTube thumbnails, certificates, invoices, flyers), pull in millions of royalty-free stock photos and open-source Iconify icons directly from search, pair 55 curated fonts, apply shadows, glows, gradients, or local AI background removal, and export cleanly with zero watermarks.',
      'Because editing state and canvas exports run inside your browser, there is no lag uploading assets back and forth—and your client drafts stay private. Whether you are a solo founder shipping launch graphics, a marketer resizing ads, or an educator building award certificates, Studio keeps your whole visual workflow in one tab.',
      'Open Creator Studio anytime with no mandatory sign-up and export crisp 4K graphics ready for web or print.'
    ],
    tipsHeading: 'Faster Design Workflows in Creator Studio',
    tips: [
      'Start from a template or platform size preset first rather than resizing finished layouts later.',
      'Stick to two complementary fonts and use weight + size contrast to guide the viewer eye.',
      'Use the built-in alignment guides and padding margins so text never crowds canvas edges.',
      'Export PDF for print projects and PNG/JPG/WebP for social media and websites.'
    ],
  },
  'instagram-post-maker': {
    heading: 'Design Crisp 1080×1080 & 4:5 Instagram Posts Free With Zero Watermarks',
    paragraphs: [
      'Consistent, scannable Instagram graphics help brands, creators, and educators turn casual scrollers into followers—without spending hours wrestling with awkward mobile cropping. Starting at exact Instagram dimensions keeps typography crisp and prevents heavy platform compression.',
      'PikFinder Instagram Post Maker launches directly into Creator Studio pre-sized for Instagram (1080×1080), complete with curated templates, free stock imagery, vector icons, bold display fonts, gradient backdrops, and alignment guides.',
      'Add quotes, product callouts, carousel headers, or announcement badges, adjust spacing visually, and export clean high-resolution PNG or JPG files ready to post—with zero watermarks and no subscription paywalls.',
      'Whether you are publishing product launches, design tips, event reminders, or customer testimonials, you can build cohesive feeds in minutes.'
    ],
    tipsHeading: 'Instagram Graphic Design Tips',
    tips: [
      'Keep headlines short (5–8 words max) and large enough to read effortlessly on a 6-inch phone screen.',
      'Use strong contrast between text and photo backgrounds—add a subtle dark scrim if placing white text over photos.',
      'Stick to 2–3 consistent brand colors across carousel slides so your profile grid feels cohesive.',
      'Leave comfortable outer padding so rounded feed corners and UI elements never clip text.'
    ],
  },
  'youtube-thumbnail-maker': {
    heading: 'Build Click-Worthy 1280×720 YouTube Thumbnails Without Watermarks',
    paragraphs: [
      'Your YouTube thumbnail competes directly against dozens of neighboring videos on home feeds and suggested sidebars. Even deeply researched tutorials lose clicks if the thumbnail text is tiny, colors blend together, or subject cutouts look messy.',
      'PikFinder YouTube Thumbnail Maker opens Creator Studio pre-configured at YouTube’s exact 1280×720 (16:9) HD canvas. Combine expressive portrait cutouts from our local AI Background Remover with high-contrast studio gradients, clean drop shadows, bold sans-serif typography, and sharp icons.',
      'Designing at native 1280×720 ensures crystal-clear uploads under YouTube’s 2MB threshold, and exporting locally takes one click with zero account locks or corner watermarks. Previewing at small thumbnail zoom helps you confirm the hook reads instantly on mobile phones.',
      'Pair clean 3-element composition—subject, 2–4 word hook, contrasting backdrop—to earn higher click-through rates naturally.'
    ],
    tipsHeading: 'High-CTR YouTube Thumbnail Checklist',
    tips: [
      'Use 2 to 4 bold words that complement your video title instead of repeating the full title verbatim.',
      'Keep the bottom-right corner clear so YouTube’s video duration timestamp badge never covers text or faces.',
      'Boost contrast between foreground subject and background using complementary hues or subtle outer glows.',
      'Zoom out to 20% before exporting—if it reads clearly tiny, it will pop on mobile.'
    ],
  },
  'social-media-tools': {
    heading: 'All-in-One Social Media Graphics, Banners & Story Maker Online',
    paragraphs: [
      'Running channels across Instagram, YouTube, LinkedIn, X (Twitter), and Facebook means constantly adapting headlines, banners, and promo cards to half a dozen incompatible dimensions. Jumping between disconnected tools slows publishing down.',
      'PikFinder Social Media Tools unifies stock visual discovery, platform-exact resizing, AI background removal, custom QR generation, and Creator Studio layout design inside one free browser platform. Pick a preset canvas for posts, stories, thumbnails, link previews, or cover banners and customize with curated templates and fonts.',
      'Every export is crisp, properly proportioned, and watermark-free—so solo creators, agencies, and small business teams can produce cohesive multi-platform campaigns in a fraction of the usual time.',
      'Start with a platform preset in Studio or resize existing artwork with our Social Media Resizer in seconds.'
    ],
    tipsHeading: 'Multi-Platform Social Workflow Tips',
    tips: [
      'Design your core visual message first, then adapt safe margins for 16:9, 1:1, and 9:16 placements.',
      'Save reusable color hex codes and font pairings for instant brand consistency across channels.',
      'Include Open Graph 1200×630 cards whenever sharing blog links on LinkedIn, X, or Slack.',
      'Keep exported JPG/PNG files compact so platforms preserve crisp sharpness after upload.'
    ],
  },
};
