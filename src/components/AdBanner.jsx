import {preferences} from '../lib/measurement';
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
  const [publisher,setPublisher]=useState(()=>preferences()?.publisher === true);
  useEffect(()=>{
    const update=()=>setPublisher(preferences()?.publisher === true);
    window.addEventListener('pf-preferences-changed',update);
    return ()=>window.removeEventListener('pf-preferences-changed',update);
  },[]);
  const enabled=publisher && preferences()?.publisher === true && !navigator.globalPrivacyControl && typeof window.__tcfapi==='function';
  const isPremium = user?.isPremium === true;
  const routeAllowed = isAdAllowedRoute(pathname, {
    isEmpty,
    isAuthOpen: Boolean(isAuthModalOpen || activeModal),
    disabled,
  });

  useEffect(() => {
    if (isPremium || dismissed || !slot || !routeAllowed || !enabled) return;
    if (!document.getElementById('pf-adsense')) {
      const tag=document.createElement('script');
      tag.id='pf-adsense';
      tag.async=true;
      tag.crossOrigin='anonymous';
      tag.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+ADSENSE_CLIENT;
      document.head.appendChild(tag);
    }
    try {
      // AdSense stores its command queue on window.adsbygoogle. Pushing an
      // empty config asks it to activate whichever <ins> elements haven't
      // been hydrated yet - including the one this component just rendered.
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch (err) {
      console.warn('AdSense push failed:', err?.message || err);
    }
  }, [slot, isPremium, dismissed, routeAllowed, enabled]);

  if (isPremium || dismissed || !routeAllowed || (slot && !enabled)) return null;

  // No slot yet: show a support card instead of a broken ad slot or paid upgrade.
  if (!slot) {
    if (!premiumFallback) return null;
    return (
      <div className={`ad-slot ad-premium-card ${className}`} style={style}>
        <button className="ad-dismiss" onClick={() => setDismissed(true)} aria-label="Dismiss">
          <X size={16} weight="bold" />
        </button>
        <Heart size={28} weight="fill" className="ad-premium-icon" />
        <h4>Support PikFinder</h4>
        <p>Basic search and selected tools are free. Creator Pro is optional. You can also support the project with a donation.</p>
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
