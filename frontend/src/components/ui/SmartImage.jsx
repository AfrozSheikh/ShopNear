import React, { useEffect, useRef, useState } from 'react';
import { PLACEHOLDERS } from '../../utils/imageUrl';

/**
 * An image that adapts to whatever an admin or shop owner uploaded.
 *
 * Cards used to force every photo into their box with object-cover, which cut off
 * the top/bottom of tall products and the sides of wide ones, and blew small
 * photos up until they blurred. SmartImage looks at the loaded image and its frame
 * and picks the framing per image:
 *
 *   - COVER   when the image has nearly the frame's shape (within ~20%) and enough
 *             pixels to fill it: fills the card, cropping at most a thin edge.
 *   - CONTAIN otherwise: the whole product stays visible, never stretched past
 *             its own size, centred on a soft blurred copy of itself so the card
 *             still looks full instead of showing empty bars.
 *
 * The frame's size comes from the caller (className: "aspect-square", "h-20 w-20",
 * "absolute inset-0" ...). Anything passed as children renders on top (badges).
 *
 * Props:
 *   fit          'auto' (default) | 'contain' (always show the whole image, e.g.
 *                product galleries) | 'cover' (always fill, e.g. hero banners)
 *   backdrop     blurred fill behind contained images (default true; use false
 *                for tiny thumbnails)
 *   background   frame colour class (default 'bg-secondary-50')
 *   padding      breathing room around a contained image, e.g. 'p-4' (padding on
 *                className would not apply: the image is absolutely positioned)
 *   imgClassName extra classes for the <img>, e.g. hover zoom
 *   fallback     shown when src is empty or fails to load
 *   coverTolerance  how different the image and frame shapes may be and still
 *                fill the frame (default 1.2 ≈ at most ~8% cropped per edge);
 *                product grids use 1.5 so 3:2 and 2:3 photos fill a square card
 *   enlarge      scale small photos up to the frame (default false). With fit
 *                'auto' a near-same-shape photo then fills the frame however few
 *                pixels it has, and any other photo is shown whole at the frame's
 *                full height or width. For large hero frames such as galleries,
 *                where a small upload would otherwise float in the middle.
 */

// Aspect ratios within this factor of the frame count as "the same shape".
const COVER_TOLERANCE = 1.2;
// Cover only when the image nearly fills the frame at its own size (CSS px), so a
// small photo is never enlarged to fill a big card.
const COVER_MIN_FILL = 0.9;

const chooseFit = (fit, natural, frame, tolerance = COVER_TOLERANCE, enlarge = false) => {
  if (fit === 'cover' || fit === 'contain') return fit;
  if (!natural || !frame?.width || !frame?.height) return 'contain';
  const imageRatio = natural.width / natural.height;
  const frameRatio = frame.width / frame.height;
  // +2%: pixel sizes are rounded (a 2:3 photo is often 333 × 500 = 1.5015).
  const sameShape = Math.max(imageRatio / frameRatio, frameRatio / imageRatio) <= tolerance * 1.02;
  const bigEnough =
    natural.width >= frame.width * COVER_MIN_FILL && natural.height >= frame.height * COVER_MIN_FILL;
  return sameShape && (bigEnough || enlarge) ? 'cover' : 'contain';
};

const SmartImage = ({
  src,
  alt = '',
  fallback = PLACEHOLDERS.product,
  fit = 'auto',
  coverTolerance = COVER_TOLERANCE,
  enlarge = false,
  backdrop = true,
  background = 'bg-secondary-50',
  padding = '',
  className = '',
  imgClassName = '',
  loading = 'lazy',
  children,
  onError,
  onLoad,
  ...imgProps
}) => {
  const frameRef = useRef(null);
  const imgRef = useRef(null);
  const wantedRef = useRef(src || fallback);
  const [current, setCurrent] = useState(src || fallback);
  const [natural, setNatural] = useState(null);
  const [frame, setFrame] = useState(null);
  const [loadedSrc, setLoadedSrc] = useState(null);

  // Reset only when the image really changes. Resetting on mount would race a
  // cached image whose load event already fired, leaving it invisible for good.
  useEffect(() => {
    const wanted = src || fallback;
    if (wantedRef.current === wanted) return;
    wantedRef.current = wanted;
    setCurrent(wanted);
    setNatural(null);
    setLoadedSrc(null);
  }, [src, fallback]);

  // A cached image can finish before React attaches onLoad; pick it up here.
  useEffect(() => {
    const img = imgRef.current;
    if (!loadedSrc && img?.complete && img.naturalWidth) {
      setNatural({ width: img.naturalWidth, height: img.naturalHeight });
      setLoadedSrc(img.currentSrc || img.src);
    }
  });

  // Only 'auto' needs the frame size; re-measure when the layout changes.
  useEffect(() => {
    if (fit !== 'auto' || !frameRef.current) return undefined;
    const element = frameRef.current;
    const measure = () => {
      const { width, height } = element.getBoundingClientRect();
      setFrame((prev) => (prev && prev.width === width && prev.height === height ? prev : { width, height }));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [fit]);

  const isFallback = current === fallback;
  const loaded = Boolean(loadedSrc);
  const mode = isFallback ? 'contain' : chooseFit(fit, natural, frame, coverTolerance, enlarge);

  const handleLoad = (event) => {
    const img = event.currentTarget;
    setNatural({ width: img.naturalWidth, height: img.naturalHeight });
    setLoadedSrc(img.currentSrc || img.src);
    onLoad?.(event);
  };

  const handleError = (event) => {
    if (current !== fallback) setCurrent(fallback);
    else setLoadedSrc(fallback);
    onError?.(event);
  };

  const fitClasses =
    mode === 'cover'
      ? 'inset-0 h-full w-full object-cover'
      : enlarge
        ? 'inset-0 h-full w-full object-contain'
        : // Centred at its own size, shrunk to fit if larger — never enlarged.
          'inset-0 m-auto h-auto w-auto max-h-full max-w-full object-contain';

  const image = (
    <img
      {...imgProps}
      ref={imgRef}
      src={current}
      alt={alt}
      loading={loading}
      decoding="async"
      onLoad={handleLoad}
      onError={handleError}
      className={`absolute ${fitClasses} transition-[opacity,scale,transform] duration-500 ${
        loaded ? 'opacity-100' : 'opacity-0'
      } ${imgClassName}`}
    />
  );

  // The frame must be positioned for the absolutely placed image. When the caller
  // positions it (e.g. "absolute inset-0") that class must win; a `relative`
  // class would not reliably lose (`.relative` comes later in the stylesheet)
  // and collapsed such frames to zero height. So default via inline style only.
  const positioned = /(^|\s)(absolute|fixed|sticky|relative)(\s|$)/.test(className);

  return (
    <div
      ref={frameRef}
      className={`overflow-hidden ${background} ${className}`}
      style={positioned ? undefined : { position: 'relative' }}
    >
      {!loaded && <div className="absolute inset-0 animate-pulse bg-secondary-100" aria-hidden="true" />}

      {loaded && mode === 'contain' && backdrop && !isFallback && (
        <img
          src={loadedSrc}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full scale-110 select-none object-cover opacity-40 blur-2xl"
        />
      )}

      {padding ? (
        <div className={`absolute inset-0 ${padding}`}>
          <div className="relative h-full w-full">{image}</div>
        </div>
      ) : (
        image
      )}

      {children}
    </div>
  );
};

export default SmartImage;
