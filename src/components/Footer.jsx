import React from 'react';
import { Link } from 'react-router-dom';
import { LinkedinLogo, XLogo, FacebookLogo, InstagramLogo, YoutubeLogo, PinterestLogo, Heart } from '@phosphor-icons/react';
import Logo from './Logo';
import { SOCIAL_LIST } from '../config/socialLinks';
import { PAYMENTS_ENABLED } from '../config/features';

const ICONS = { LinkedinLogo, XLogo, FacebookLogo, InstagramLogo, YoutubeLogo, PinterestLogo };

// Built from the single source of truth in src/config/socialLinks.js.
// Re-exported so existing importers (e.g. About) keep working.
export const SOCIAL_LINKS = SOCIAL_LIST.map((s) => ({ label: s.label, href: s.href, Icon: ICONS[s.icon] }));

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-content">
        <div className="footer-brand">
          <div className="logo">
            <Logo size={30} />
          </div>
          <p>A creator platform for discovering, editing, and organizing free media. Built for web designers, marketers, and content creators.</p>
          <div className="social-links">
            {SOCIAL_LINKS.map(({ label, href, Icon }) => (
              <a key={label} href={href} target="_blank" rel="noopener noreferrer" title={label} aria-label={label}>
                <Icon weight="fill" />
              </a>
            ))}
          </div>
        </div>

        <div className="footer-links">
          <div className="link-group">
            <h4>Platform</h4>
            <Link to="/search">Discover</Link>
            <Link to="/community">PikCircle Community</Link>
            <Link to="/collections">Collections</Link>
            <Link to="/studio">Creator Studio</Link>
            <Link to="/video-editor">PikVideo</Link>
            <Link to="/business-automation">Document Generator</Link>
            <Link to="/pdf-editor">PDF Editor</Link>
            <Link to="/tools">Free Tools</Link>
            <a href="https://www.figma.com/community/plugin/1663285303127319860" target="_blank" rel="noopener noreferrer">Figma Plugin ↗</a>
            <Link to="/pricing">{PAYMENTS_ENABLED ? "Creator Pro" : "Plans and pricing"}</Link>
          </div>
          <div className="link-group">
            <h4>Popular Tools</h4>
            <Link to="/tools/compress-image">Compress Image</Link>
            <Link to="/tools/compress-image-to-1mb">Compress to 1MB</Link>
            <Link to="/tools/image-upscaler">Image Upscaler</Link>
            <Link to="/tools/background-remover">Remove Background</Link>
            <Link to="/tools/crop-image">Crop Image</Link>
            <Link to="/tools/png-to-jpg">PNG to JPG</Link>
          </div>
          <div className="link-group">
            <h4>Generators</h4>
            <Link to="/certificate-generator">Certificate Generator</Link>
            <Link to="/invoice-generator">Invoice Generator</Link>
            <Link to="/quotation-generator">Quotation Generator</Link>
            <Link to="/business-card-maker">Business Card Maker</Link>
            <Link to="/flyer-maker">Flyer Maker</Link>
            <Link to="/coupon-maker">Coupon Maker</Link>
            <Link to="/templates">All Templates</Link>
          </div>
          <div className="link-group">
            <h4>Company & Legal</h4>
            <Link to="/about">About Us</Link>
            <Link to="/blog">Blog</Link>
            <Link to="/contact">Contact Us</Link>
            <Link to="/help">Help Center</Link>
            <Link to="/legal">Legal & Licensing</Link>
            <Link to="/terms">Terms of Service</Link>
            <Link to="/privacy">Privacy Policy</Link>
            <button className="pf-settings" onClick={()=>window.dispatchEvent(new Event("pf-cookie-settings"))}>Cookie settings</button>
            <Link to="/licenses">License Center</Link>
            <Link to="/dmca">DMCA Policy</Link>
          </div>
        </div>
      </div>
      <div className="footer-ph">
        <a href="https://www.producthunt.com/products/pik-finder?embed=true&utm_source=badge-featured&utm_medium=badge&utm_campaign=badge-pik-finder" target="_blank" rel="noopener noreferrer">
          <img alt="Pik Finder - Find. Create. Inspire. | Product Hunt" width="250" height="54" loading="lazy"
            src="https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=1204323&theme=light&t=1784799270297" />
        </a>
      </div>
      <div className="footer-bottom">
        <p className="footer-disclaimer">
          PikFinder aggregates media from third-party providers including Unsplash, Pexels, Pixabay, Openverse, and Wikimedia Commons.
          Licenses and attribution are supplied by the original source. Users are responsible for reviewing license
          terms before use. PikFinder cannot guarantee any media is free of copyright, trademark, or other rights.
        </p>
        <p>&copy; 2026 PikFinder. All rights reserved.</p>
        <p className="footer-love">Made with <Heart size={14} weight="regular" className="footer-heart" aria-label="love" /> for creators, in India</p>
      </div>
    </footer>
  );
}
