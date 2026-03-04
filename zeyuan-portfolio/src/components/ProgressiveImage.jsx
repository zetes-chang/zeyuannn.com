import { useMemo, useState } from 'react'

const SQUARESPACE_CDN = 'images.squarespace-cdn.com'
const RESPONSIVE_WIDTHS = [320, 480, 640, 768, 960, 1200, 1600]

const isSquarespaceImage = (src) => {
  try {
    return new URL(src, window.location.origin).hostname.includes(SQUARESPACE_CDN)
  } catch {
    return false
  }
}

const withFormatWidth = (src, width) => {
  const [withoutHash, hash = ''] = src.split('#')
  const separator = withoutHash.includes('?') ? '&' : '?'
  const formatted = `${withoutHash}${separator}format=${width}w`
  return hash ? `${formatted}#${hash}` : formatted
}

const buildSquarespaceSrcSet = (src) =>
  RESPONSIVE_WIDTHS.map((width) => `${withFormatWidth(src, width)} ${width}w`).join(', ')

export default function ProgressiveImage({
  src,
  alt,
  sizes,
  className,
  loading = 'lazy',
  fetchPriority = 'auto',
}) {
  const [loaded, setLoaded] = useState(false)
  const isRemoteSquarespace = useMemo(() => isSquarespaceImage(src), [src])
  const srcSet = useMemo(
    () => (isRemoteSquarespace ? buildSquarespaceSrcSet(src) : undefined),
    [isRemoteSquarespace, src]
  )
  const blurPreview = useMemo(
    () => (isRemoteSquarespace ? withFormatWidth(src, 64) : src),
    [isRemoteSquarespace, src]
  )

  return (
    <span
      className={`progressive-image${loaded ? ' is-loaded' : ''}${className ? ` ${className}` : ''}`}
      style={{ backgroundImage: `url(${blurPreview})` }}
    >
      <img
        src={src}
        srcSet={srcSet}
        sizes={sizes}
        alt={alt}
        loading={loading}
        fetchPriority={fetchPriority}
        decoding="async"
        onLoad={() => setLoaded(true)}
      />
    </span>
  )
}
