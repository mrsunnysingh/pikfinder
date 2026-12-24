import { useEffect, useMemo, useRef, useState } from 'react';
import { AssetTile } from './States';

// Computes justified rows keeping every image's natural aspect ratio.
export default function JustifiedGallery({
  items = [],
  isFavorite,
  onToggleFavorite,
  onDownload,
  onOpen,
  eagerCount = 8,
  desktopRowHeight = 240,
  tabletRowHeight = 160,
  gap = 14,
  mobileColumns = 1,
}) {
  const wrapRef = useRef(null);
  const [containerWidth, setContainerWidth] = useState(1180);
  const [measuredRatios, setMeasuredRatios] = useState({});

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    const measure = () => {
      if (el.clientWidth > 0) setContainerWidth(el.clientWidth);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const handleMeasuredRatio = (id, ratio) => {
    if (!id || !Number.isFinite(ratio) || ratio <= 0) return;
    setMeasuredRatios((prev) => (prev[id] === ratio ? prev : { ...prev, [id]: ratio }));
  };

  const isMobile = containerWidth < 640;

  // Mobile masonry: each item goes to the shorter column, keeping natural ratios.
  const columns = useMemo(() => {
    if (!isMobile || mobileColumns < 2) return null;
    const cols = Array.from({ length: mobileColumns }, () => ({ h: 0, tiles: [] }));
    items.forEach((item, index) => {
      const rawAr = item.type === 'icon'
        ? 1
        : (item.width && item.height ? Number(item.width) / Number(item.height) : measuredRatios[item.id] || 4 / 3);
      const ar = Math.max(0.6, Math.min(1.8, rawAr));
      const target = cols.reduce((best, c) => (c.h < best.h ? c : best), cols[0]);
      target.tiles.push({ item, index, ar });
      target.h += 1 / ar;
    });
    return cols;
  }, [isMobile, mobileColumns, items, measuredRatios]);

  const rows = useMemo(() => {
    if (isMobile) {
      return items.map((item, index) => ({
        height: null,
        tiles: [{ item, width: null, index }],
      }));
    }

    const targetH = containerWidth >= 1024 ? desktopRowHeight : tabletRowHeight;
    const out = [];
    let current = [];
    let sumAr = 0;

    items.forEach((item, index) => {
      const rawAr = item.type === 'icon'
        ? 1
        : (item.width && item.height ? Number(item.width) / Number(item.height) : measuredRatios[item.id] || 4 / 3);
      const ar = Math.max(0.55, Math.min(2.4, rawAr));
      current.push({ item, ar, index });
      sumAr += ar;

      const totalGap = gap * Math.max(0, current.length - 1);
      const estWidth = sumAr * targetH + totalGap;
      if (estWidth >= containerWidth) {
        const fittedH = Math.max(130, Math.min(targetH * 1.25, (containerWidth - totalGap) / sumAr));
        out.push({
          height: Math.round(fittedH),
          tiles: current.map((c) => ({
            item: c.item,
            width: Math.floor(c.ar * fittedH),
            index: c.index,
          })),
        });
        current = [];
        sumAr = 0;
      }
    });

    if (current.length > 0) {
      out.push({
        height: targetH,
        tiles: current.map((c) => ({
          item: c.item,
          width: Math.round(c.ar * targetH),
          index: c.index,
        })),
      });
    }
    return out;
  }, [items, isMobile, containerWidth, measuredRatios, desktopRowHeight, tabletRowHeight, gap]);

  if (columns) {
    return (
      <div ref={wrapRef} className="lt-justified-wrap lt-masonry" style={{ gap }}>
        {columns.map((col, cIdx) => (
          <div key={cIdx} className="lt-masonry-col" style={{ gap }}>
            {col.tiles.map(({ item, index, ar }) => (
              <AssetTile
                key={item.id}
                item={{ ...item, width: item.width || Math.round(ar * 1000), height: item.height || 1000 }}
                eager={index < 4}
                favorite={isFavorite ? isFavorite(item.id) : false}
                onOpen={onOpen}
                onToggleFavorite={onToggleFavorite}
                onDownload={onDownload}
                onMeasuredRatio={handleMeasuredRatio}
              />
            ))}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div ref={wrapRef} className="lt-justified-wrap">
      {rows.map((row, rIdx) => (
        <div key={rIdx} className="lt-justified-row">
          {row.tiles.map(({ item, width, index }) => (
            <AssetTile
              key={item.id}
              item={item}
              widthPx={width || undefined}
              heightPx={row.height || undefined}
              eager={index < eagerCount}
              favorite={isFavorite ? isFavorite(item.id) : false}
              onOpen={onOpen}
              onToggleFavorite={onToggleFavorite}
              onDownload={onDownload}
              onMeasuredRatio={handleMeasuredRatio}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
