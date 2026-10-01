/**
 * Client-side copy of the server's CATALOG_IMAGE_RULES (bd/src/middleware/upload.js)
 * for master product and specification photos. The server stays authoritative;
 * checking here only saves the admin a round trip with a 5 MB upload.
 */
export const MIN_IMAGE_LONGEST_SIDE = 800;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const CATALOG_IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp';
export const CATALOG_IMAGE_HINT =
  `JPG, PNG or WEBP · max 5 MB · at least ${MIN_IMAGE_LONGEST_SIDE}px on the longest side (1000–1200px recommended)`;

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const readImageSize = (file) =>
  new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      resolve(null);
      URL.revokeObjectURL(url);
    };
    img.src = url;
  });

/** Returns an error message for the first unsuitable file, or null. */
export const checkCatalogImages = async (files) => {
  for (const file of files) {
    if (file.type && !ALLOWED_IMAGE_TYPES.includes(file.type)) {
      return `"${file.name}" is not supported. Please upload JPG, PNG or WEBP.`;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      return `"${file.name}" is too large. Maximum allowed size is 5 MB per image.`;
    }
    const size = await readImageSize(file);
    // Unreadable here (e.g. unusual encoding): let the server decide.
    if (size && Math.max(size.width, size.height) < MIN_IMAGE_LONGEST_SIDE) {
      return (
        `Image resolution is too low for "${file.name}" (${size.width} × ${size.height} px). ` +
        `Please upload an image with at least ${MIN_IMAGE_LONGEST_SIDE}px on its longest side. ` +
        'Recommended resolution: 1000–1200px for better product quality.'
      );
    }
  }
  return null;
};
