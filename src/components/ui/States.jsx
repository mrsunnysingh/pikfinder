import { Heart, DownloadSimple } from '@phosphor-icons/react';
import { Button } from './Button';

export function EmptyState({ title, description, action, className = '' }) {
  return (
    <div className={`lt-state-box ${className}`.trim()} role="status">
      <h2 className="lt-h2">{title}</h2>
      {description && <p className="lt-body-s" style={{ margin: 0, maxWidth: '58ch' }}>{description}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ title = 'Request failed', description, onRetry, retryLabel = 'Retry', className = '' }) {
  return (
    <div className={`lt-state-box ${className}`.trim()} role="alert">
      <h2 className="lt-h2">{title}</h2>
      {description && <p className="lt-body-s" style={{ margin: 0, maxWidth: '58ch' }}>{description}</p>}
      {onRetry && (
        <Button variant="secondary" size="md" onClick={onRetry}>
          {retryLabel}
        </Button>
      )}
    </div>
  );
}

export function Skeleton({ width = '100%', height = 240, aspectRatio, className = '' }) {
  return (
    <div
      className={`lt-skeleton ${className}`.trim()}
      aria-hidden="true"
      style={{
        width,
        height: aspectRatio ? undefined : height,
        aspectRatio: aspectRatio || undefined,
      }}
    />
  );
}

export function AssetMeta({ source, license, creator, creatorUrl, licenseUrl, className = '' }) {
  const shortLic = license || 'Free license';
  return (
    <div className={`lt-asset-caption ${className}`.trim()}>
      <div className="lt-asset-caption-top">
        {creatorUrl ? (
          <a
            href={creatorUrl}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="lt-asset-creator"
            onClick={(e) => e.stopPropagation()}
            style={{ textDecoration: 'none' }}
          >
            {creator || 'Contributor'}
          </a>
        ) : (
          <span className="lt-asset-creator">{creator || 'Contributor'}</span>
        )}
      </div>
      {licenseUrl ? (
        <a
          href={licenseUrl}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="lt-asset-license-link"
          onClick={(e) => e.stopPropagation()}
          title={`${source} · ${shortLic}`}
        >
          {source} · {shortLic}
        </a>
      ) : (
        <span className="lt-asset-license-link" title={`${source} · ${shortLic}`}>
          {source} · {shortLic}
        </span>
      )}
    </div>
  );
}

export function AssetTile({
  item,
  widthPx,
  heightPx,
  eager = false,
  favorite = false,
  onOpen,
  onToggleFavorite,
  onDownload,
  onMeasuredRatio,
}) {
  const isIcon = item.type === 'icon';
  const alt = `${item.title || 'Stock asset'} by ${item.creator || item.source || 'Creator'}`;
  const mediaStyle = heightPx
    ? { height: heightPx, width: widthPx ? '100%' : 'auto' }
    : { aspectRatio: item.width && item.height ? `${item.width} / ${item.height}` : (isIcon ? '1 / 1' : '4 / 3') };

  const handleTileKeyDown = (e) => {
    if (e.key === 'Enter' && e.target === e.currentTarget) {
      e.preventDefault();
      onOpen?.(item);
    }
  };

  return (
    <article
      className="lt-asset-tile"
      style={widthPx ? { width: widthPx, flex: '0 0 auto' } : undefined}
    >
      <div className="lt-asset-actions">
        <button
          type="button"
          className="lt-tile-action-btn"
          aria-label={favorite ? `Remove ${item.title || 'asset'} from saved` : `Save ${item.title || 'asset'}`}
          aria-pressed={favorite}
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite?.(item);
          }}
        >
          <Heart size={16} weight={favorite ? 'fill' : 'regular'} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="lt-tile-action-btn"
          aria-label={`Download ${item.title || 'asset'}`}
          onClick={(e) => {
            e.stopPropagation();
            onDownload?.(item, e);
          }}
        >
          <DownloadSimple size={16} aria-hidden="true" />
        </button>
      </div>

      <button
        type="button"
        className={`lt-asset-media-btn${isIcon ? ' is-icon' : ''}`}
        style={mediaStyle}
        onClick={() => onOpen?.(item)}
        onKeyDown={handleTileKeyDown}
        aria-label={`Preview ${alt}`}
      >
        {item.type === 'video' ? (
          <video
            src={item.preview}
            poster={item.thumbnail || undefined}
            muted
            loop
            playsInline
            preload="metadata"
            onMouseOver={(e) => e.currentTarget.play().catch(() => {})}
            onMouseOut={(e) => e.currentTarget.pause()}
          />
        ) : (
          <img
            src={item.thumbnail || item.preview}
            alt={alt}
            width={item.width || 400}
            height={item.height || 300}
            loading={eager ? 'eager' : 'lazy'}
            fetchPriority={eager ? 'high' : undefined}
            onLoad={(e) => {
              const nw = e.currentTarget.naturalWidth;
              const nh = e.currentTarget.naturalHeight;
              if (nw && nh && (!item.width || !item.height)) {
                onMeasuredRatio?.(item.id, nw / nh);
              }
            }}
          />
        )}
      </button>

      <AssetMeta
        source={item.source}
        license={item.license}
        creator={item.creator}
        creatorUrl={item.creatorProfile}
        licenseUrl={item.licenseUrl}
      />
    </article>
  );
}
