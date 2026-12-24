import React, { useEffect, useState } from 'react';
import Logo from './Logo';

// Shows a small, dismissible "Install app" card when the browser offers the
// PWA install prompt. Hidden if already installed / running standalone.
export default function InstallPrompt() {
  const [deferred, setDeferred] = useState(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) return;
    if (window.navigator.standalone) return; // iOS installed
    try { if (localStorage.getItem('pf_pwa_dismissed')) return; } catch { /* ignore */ }
    const onBIP = (e) => {
      e.preventDefault();
      setDeferred(e);
      if (window.scrollY > 1600) setShow(true);
    };
    const onScroll = () => {
      if (window.scrollY > 1600 && deferred) setShow(true);
    };
    const onInstalled = () => { setShow(false); setDeferred(null); };
    window.addEventListener('beforeinstallprompt', onBIP);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBIP);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, [deferred]);

  if (!show) return null;

  const dismiss = () => {
    setShow(false);
    try { localStorage.setItem('pf_pwa_dismissed', '1'); } catch { /* ignore */ }
  };

  const install = async () => {
    if (!deferred) return;
    deferred.prompt();
    try { await deferred.userChoice; } catch { /* ignore */ }
    setShow(false);
    setDeferred(null);
  };

  return (
    <div className="pwa-install" role="dialog" aria-label="Install PikFinder">
      <span className="pwa-install-logo"><Logo size={30} showText={false} /></span>
      <div className="pwa-install-txt">
        <b>Install PikFinder</b>
        <span>Add the app to your device - one tap away.</span>
      </div>
      <button className="pwa-install-btn" onClick={install}>Install</button>
      <button className="pwa-install-x" onClick={dismiss} aria-label="Dismiss">×</button>
    </div>
  );
}
