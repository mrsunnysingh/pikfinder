import React from 'react';
import { Link } from 'react-router-dom';
import { useSeo } from '../hooks/useSeo';
import { SITE_URL } from '../tools/registry';

export default function Privacy() {
  useSeo({
    title: 'Privacy Policy | PikFinder',
    description: 'How PikFinder handles your data, cookies, Google Analytics, and Google AdSense advertising preferences.',
    canonical: `${SITE_URL}/privacy`,
  });

  return (
    <>
      <header className="page-header" style={{ paddingBottom: '32px' }}>
        <h1>Privacy Policy</h1>
        <p>How Pik Finder handles your data. In short: we collect the minimum, and we never sell it.</p>
      </header>

      <div className="legal-container">
        <p className="legal-updated">Last updated 1 January 2027</p>

        <h2>1. Information we collect</h2>
        <ul>
          <li><strong>Account information:</strong> your name, email address, and (optionally) an avatar, provided when you sign up or edit your profile.</li>
          <li><strong>Activity you create:</strong> favorites, collections, and your search and download history - stored so we can show them back to you.</li>
          <li><strong>Messages:</strong> anything you send through the contact form (name, email, category, message).</li>
          <li><strong>Preferences:</strong> your theme choice (light/dark) is stored locally in your browser.</li>
        </ul>

        <h2>2. How PikFinder uses information</h2>
        <p>Sunny Kumar Singh operates PikFinder. We use account and activity data to provide your workspace, respond to support requests, process purchases and protect the service. We do not sell personal data. Optional measurement is explained below.</p>
        <h2>3. Storage and sharing</h2>
        <p>Firebase provides sign-in and data storage. Contact messages may be delivered by email or stored in a private spreadsheet. Public PikCircle posts, usernames and profile details can be seen and copied by others. Do not publish confidential records.</p>
        <p>Local editing and online services work differently. A file opened for local editing stays in the browser during that operation. Cloud features, AI requests, public links and integrations can send the content or identifiers needed to complete your request to service providers.</p>
        <p>Image to Link stores a compressed image in Firestore with your account ID and link details until you delete it or it is removed. Anyone with the URL can access the image. Deletion cannot remove copies others have saved.</p>
        <h2>4. Service providers</h2>
        <p>Cloudflare and Vercel handle hosting and API requests. Media searches can pass search terms to providers such as Unsplash, Pexels, Pixabay and Openverse. Google provides Firebase, fonts and optional measurement. AI features may send prompts to Google Gemini. Zoho integrations access authorised records and Razorpay processes checkout. External services may receive technical information such as your IP address and browser type.</p>
        <h3>Optional Creator AI</h3>
        <p>In PikVideo, generating a script sends your brief to OpenAI. Generating captions sends audio from the selected clip to OpenAI. Local edits and draft saves stay in your browser. When you choose Generate in Creator AI, PikFinder sends a reduced copy of the image and any brief you enter, or the extracted text in the editor, to OpenAI. The request asks OpenAI not to store the response. The provider may retain data under its own policies. Avoid sending sensitive information. We keep daily account usage counts to enforce limits. Local batch exports and colour downloads do not require this service.</p>
        <h3>PikCircle badge reviews</h3>
        <p>If you apply for a creator badge, we check email verification status, profile details, your portfolio link and approved posts. We record the request, review decision and any reviewer feedback. A paid plan is not required.</p>
        <h2>5. Cookies and advertising choices</h2>
        <p>Essential storage supports sign-in, preferences, saved work and your privacy choices. Optional Google measurement is off by default. You can reject optional services and still use free tools. We store your choice in this browser for up to 180 days when storage is available.</p>
        <ul>
          <li>Google Analytics can use cookies, device identifiers, page views and purchase events to measure usage after you opt in.</li>
          <li>When configured and allowed, Google Ads can use click identifiers, cookies, order references, values and currency to measure which campaigns led to purchases. Our measurement tags keep ad personalisation disabled.</li>
          <li>With permission, Google AdSense may use cookies, IP addresses and device identifiers to deliver and measure ads on selected articles and the tools directory. Google and its partners may use prior browsing activity to personalise ads. You can refuse this separately from Analytics or change your choice in Cookie settings.</li>
        </ul>
        <p>Use Cookie settings in the footer to change your choice for future visits. Clearing site data removes the saved preference. Learn <a href="https://policies.google.com/technologies/partner-sites">how Google uses partner site data</a> or open <a href="https://myadcenter.google.com/">My Ad Center</a>.</p>
        <button type="button" className="btn-outline" onClick={()=>window.dispatchEvent(new Event('pf-cookie-settings'))}>Cookie settings</button>
        <h2>6. Your rights</h2>
        <p>You can view and edit your profile at any time. You may request deletion of your account and associated data by contacting us - we will remove it promptly.</p>

        <h2>7. Children</h2>
        <p>Pik Finder is not directed to children under 13, and we do not knowingly collect their data.</p>

        <h2>8. Security</h2>
        <p>We rely on industry-standard security provided by Firebase, and public community content is visible to others. No system is perfectly secure, so please use a strong, unique password.</p>

        <h2>9. Changes</h2>
        <p>We may update this policy from time to time. Material changes will be reflected by the "last updated" date above.</p>

        <h2>10. Contact</h2>
        <p>Privacy questions? Use the <Link to="/contact">Contact</Link> page.</p>

        <div className="legal-nav">
          <Link to="/terms">Terms of Service</Link>
          <Link to="/license">License Details</Link>
        </div>
      </div>
    </>
  );
}
