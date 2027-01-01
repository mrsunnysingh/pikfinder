const previousTools=new Set(["image-to-link","compress-image","compress-image-to-20kb","compress-image-to-50kb","compress-image-to-100kb","compress-image-to-200kb","compress-image-to-500kb","compress-image-to-1mb","increase-image-size","increase-image-size-to-20kb","increase-image-size-to-50kb","resize-image","crop-image","rotate-image","image-upscaler","resize-image-to-20kb","resize-image-for-instagram","image-format-converter","convert-images","png-to-jpg","jpg-to-png","png-to-webp","jpg-to-webp","webp-to-png","webp-to-jpg","jpg-to-avif","png-to-avif","avif-to-jpg","avif-to-png","heic-to-jpg","heic-to-png","svg-to-png","compress-pdf","pdf-to-jpg","image-to-pdf","png-to-ico","favicon-generator","image-to-base64","passport-photo-maker","signature-resizer","social-media-resizer","background-remover","add-background","remove-metadata","exif-viewer","watermark-image","blur-image","gif-maker","color-palette-extractor","color-picker","image-diff","qr-code-generator","ocr-image-to-text","background-generator","gradient-generator","creator-studio","instagram-post-maker","youtube-thumbnail-maker","social-media-tools","smart-batch-processor","pikfinder-webkit","product-image-studio"]);
export function releases(feed,tools,user,now){
  const seen=new Set();
  const items=[];
  for(const item of feed){
    if(!item?.id || seen.has(item.id) || typeof item.title!=='string' || typeof item.body!=='string' ||
      !/^\/[a-z0-9][a-z0-9/-]*(?:#[a-z0-9-]+)?$/i.test(item.link) || (item.freeOnly && user?.isPremium) ||
      (item.starts && !(now>=Date.parse(item.starts))) || (item.ends && !(now<Date.parse(item.ends))))continue;
    seen.add(item.id);
    items.push({...item,icon:'sparkle'});
  }
  for(const tool of tools){
    if(!previousTools.has(tool.slug)&&tool.engine!=='external'&&!items.some(n=>n.link==='/tools/'+tool.slug)){
      items.push({id:'new-tool-'+tool.slug,title:tool.name+' is here',body:tool.description,link:'/tools/'+tool.slug,icon:'sparkle'});
    }
  }
  return items;
}
const fmtDate = (d) => { try { return new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }); } catch { return ''; } };

// Product announcements - bump the id when you post a new one so it shows as unread.
const ANNOUNCEMENTS = [
  { id: 'feat-increase-size-2026-08', icon: 'sparkle', title: 'New tool: Increase Image Size', body: 'Make a photo hit an exact KB - perfect for exam-form minimums.', link: '/tools/increase-image-size' },
  { id: 'feat-pdf-editor-2026-07', icon: 'file', title: 'New: Free PDF Editor', body: 'Edit text & images, sign, highlight and whiteout any PDF.', link: '/pdf-editor' },
];

/** Build the notification list for the current user. Most-relevant first. */
export function buildNotifications(user, searchHistory = [], feed=[], tools=[], now=Date.now()) {
  const list = releases(feed,tools,user,now);

  if (user && !user.isAdmin) {
    const sub = user.subscription;
    const end = sub?.currentPeriodEnd ? new Date(sub.currentPeriodEnd).getTime() : 0;
    if (user.isPremium && end>now) {
      const days = Math.ceil((end - now) / 864e5);
      if (days >= 0 && days <= 7) {
        list.push({ id: `sub-renew-${sub.currentPeriodEnd}`, icon: 'crown', title: sub.cancelAtPeriodEnd ? 'Pro access ending soon' : 'Pro renews soon', body: `Your Creator Pro ${sub.cancelAtPeriodEnd ? 'access ends' : 'renews'} on ${fmtDate(end)}.`, link: '/billing' });
      } else {
        list.push({ id: 'sub-active', icon: 'crown', title: 'Creator Pro is active', body: 'All Pro features are unlocked - enjoy!', link: '/billing' });
      }
    } else if (end && end <= now) {
      list.push({ id: `sub-expired-${sub.currentPeriodEnd}`, icon: 'crown', title: 'Your Pro plan expired', body: `It ended on ${fmtDate(end)}. Renew to unlock Pro again.`, link: '/billing' });
    }
  }

  for (const a of ANNOUNCEMENTS) list.push(a);

  if (searchHistory && searchHistory[0]) {
    list.push({ id: `search-${searchHistory[0]}`, icon: 'clock', title: 'Pick up where you left off', body: `You searched “${searchHistory[0]}” recently.`, link: `/search?q=${encodeURIComponent(searchHistory[0])}` });
  }

  if (user) {
    list.push({ id: 'welcome', icon: 'hand', title: `Welcome, ${user.name || 'there'} 👋`, body: 'Search millions of free assets, or open Studio to start designing.', link: '/search' });
  }

  return list;
}


export function getReadIds(uid){
  try{
    const data=JSON.parse(localStorage.getItem('pf-updates:'+uid)||'[]');
    return Array.isArray(data)?data:[];
  }catch{return []}
}
export function markRead(uid,ids){
  const next=[...new Set([...getReadIds(uid),...ids])].slice(-300);
  try{localStorage.setItem('pf-updates:'+uid,JSON.stringify(next))}catch{/* session only */}
  return next;
}
