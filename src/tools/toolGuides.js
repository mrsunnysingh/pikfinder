// Unified lookup for 300+ word unique editorial guides on every tool page.
import { TOOL_GUIDES_PART1 } from './toolGuidesCompress.js';
import { TOOL_GUIDES_PART2 } from './toolGuidesConvert.js';
import { TOOL_GUIDES_PART3 } from './toolGuidesCreative.js';

export const TOOL_GUIDES = {
  'image-to-link': {
    heading:'How to turn a photo into a direct image URL',
    paragraphs:[
      'A photo on your phone has a local file path. Someone on another device cannot open that path. Image to Link creates a hosted copy with its own web address. The URL opens the picture directly, so the recipient can view it without a PikFinder account.',
      'For example, imagine sending a poster to a client for review. Choose the poster from your device or paste it from your clipboard. Check the preview, especially the small print. Sign in and choose Upload & create public link. Under My image links, select Copy link and paste the URL into WhatsApp, an email or a project brief.',
      'A direct link points to the uploaded version. Editing the original on your computer will not change the shared copy. To send a revision, upload the new design, share its new address and delete the old link when it is no longer needed.',
      'PikFinder accepts JPG, PNG and WebP images up to 10 MB. It converts each upload to a static WebP copy with a longest edge of up to 2048 pixels. Keep the original for print work or any delivery that requires the exact file. A service that specifically requires a JPG address may not accept a WebP link.'
    ],
    tipsHeading:'Before sharing a public photo link',
    tips:[
      'Check the preview for addresses, personal details or confidential client information. Anyone with the URL can forward it.',
      'Use the copied URL rather than the address of this tool. On supported devices, Share opens the system sharing menu.',
      'If the recipient cannot open a link, check that the image is still listed in your account and that the entire URL was copied.',
      'Deleting a link removes the hosted image. People who already downloaded a copy can still keep it.'
    ]
  },
  ...TOOL_GUIDES_PART1,
  ...TOOL_GUIDES_PART2,
  ...TOOL_GUIDES_PART3,
};

export function getToolGuide(slug) {
  return TOOL_GUIDES[slug] || null;
}
