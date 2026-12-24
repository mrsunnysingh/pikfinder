import React, { useEffect, useRef, useContext, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Heart, X } from '@phosphor-icons/react';
import { AppContext } from '../context/AppContext';
import { ADSENSE_CLIENT, isAdAllowedRoute } from '../config/adPolicy';

export { ADSENSE_CLIENT };

/**
 * A single AdSense unit. Slots are configured in your AdSense dashboard;
 * pass the numeric slot ID via the `slot` prop for each placement.
 * When no slot is configured, we render a graceful "Go Premium" placeholder
 * instead of an empty box, so the layout still looks intentional.
 */
export default function AdBanner({
  slot,
  format = 'auto',
  layout = 'in-article',
  responsive = true,
  className = '',
  style,
  premiumFallback = true,
  isEmpty = false,
  disabled = false,
}) {
  const insRef = useRef(null);
  const { pathname } = useLocation();
  const { user, isAuthModalOpen, activeModal } = useContext(AppContext);
  const [dismissed, setDismissed] = useState(false);

  // Premium users and disallowed routes (raw stock grids, empty states, auth, workspaces, 404) never show ads.
  const isPremium = user?.isPremium === true;
  const routeAllowed = isAdAllowedRoute(pathname, {
    isEmpty,
    isAuthOpen: Boolean(isAuthModalOpen || activeModal),
    disabled,
  });

  useEffect(() => {
    if (isPremium || dismissed || !slot || !routeAllowed) return;
    try {
      // AdSense stores its command queue on window.adsbygoogle. Pushing an
      // empty config asks it to activate whichever <ins> elements haven't
      // been hydrated yet - including the one this component just rendered.
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch (err) {
      console.warn('AdSense push failed:', err?.message || err);
    }
  }, [slot, isPremium, dismissed, routeAllowed]);

  if (isPremium || dismissed || !routeAllowed) return null;

  // No slot yet: show a support card instead of a broken ad slot or paid upgrade.
  if (!slot) {
    if (!premiumFallback) return null;
    return (
      <div className={`ad-slot ad-premium-card ${className}`} style={style}>
        <button className="ad-dismiss" onClick={() => setDismissed(true)} aria-label="Dismiss">
          <X size={16} weight="bold" />
        </button>
        <Heart size={28} weight="fill" className="ad-premium-icon" />
        <h4>PikFinder is 100% Free for Creators</h4>
        <p>Every tool, template, and stock search runs free with no watermarks or paywalls. If PikFinder saves you time, consider supporting the project.</p>
        <a href="https://paypal.me/sunnysinghrajput615" target="_blank" rel="noopener noreferrer" className="btn-primary">
          Support PikFinder ♥
        </a>
      </div>
    );
  }

  return (
    <div className={`ad-slot ${className}`} style={style} aria-label="Advertisement">
      <span className="ad-label">Ad</span>
      <ins
        ref={insRef}
        className="adsbygoogle"
        style={{ display: 'block', width: '100%' }}
        data-ad-client={ADSENSE_CLIENT}
        data-ad-slot={slot}
        data-ad-format={format}
        data-ad-layout={layout}
        data-full-width-responsive={responsive ? 'true' : 'false'}
      ></ins>
    </div>
  );
}
