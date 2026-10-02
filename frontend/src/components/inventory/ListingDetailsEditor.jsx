import React, { useEffect, useMemo } from 'react';
import { ArrowLeftIcon, ArrowRightIcon, PhotoIcon, XMarkIcon } from '@heroicons/react/24/outline';

export const MAX_LISTING_IMAGES = 6;
const MAX_FILE_BYTES = 5 * 1024 * 1024;

/**
 * The shop's own description and photos for a listing. The catalog's name
 * stays as it is; these replace the catalog description and lead the catalog
 * photos on this shop's page.
 *
 * existingImages: saved photos [{ _id, url }] (edit page only), reorderable.
 * newFiles: File objects picked but not uploaded yet.
 */
const ListingDetailsEditor = ({
  description = '',
  onDescriptionChange,
  catalogDescription = '',
  existingImages = [],
  onExistingImagesChange,
  newFiles = [],
  onNewFilesChange,
  disabled = false,
  onError,
}) => {
  const previews = useMemo(() => newFiles.map((file) => URL.createObjectURL(file)), [newFiles]);
  useEffect(() => () => previews.forEach((url) => URL.revokeObjectURL(url)), [previews]);

  const remaining = MAX_LISTING_IMAGES - existingImages.length - newFiles.length;

  const pickFiles = (event) => {
    const picked = Array.from(event.target.files || []);
    event.target.value = '';
    const images = picked.filter((file) => file.type.startsWith('image/'));
    const tooBig = images.filter((file) => file.size > MAX_FILE_BYTES);
    if (images.length !== picked.length) onError?.('Only image files can be added');
    if (tooBig.length) onError?.('Each photo must be 5 MB or smaller');
    const accepted = images.filter((file) => file.size <= MAX_FILE_BYTES).slice(0, Math.max(0, remaining));
    if (images.length - tooBig.length > accepted.length) {
      onError?.(`A listing can have at most ${MAX_LISTING_IMAGES} of your own photos`);
    }
    if (accepted.length) onNewFilesChange([...newFiles, ...accepted]);
  };

  const moveExisting = (index, step) => {
    const target = index + step;
    if (target < 0 || target >= existingImages.length) return;
    const next = [...existingImages];
    [next[index], next[target]] = [next[target], next[index]];
    onExistingImagesChange(next);
  };

  const tile = 'relative aspect-square overflow-hidden rounded-xl border border-secondary-200 bg-secondary-50';
  const iconButton = 'rounded-full bg-white/90 p-1 text-secondary-600 shadow hover:text-primary-700 disabled:opacity-40';

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="listing-description" className="mb-1 block text-sm font-medium text-secondary-700">
          Description
        </label>
        <textarea
          id="listing-description"
          rows={4}
          maxLength={1000}
          value={description}
          onChange={(event) => onDescriptionChange(event.target.value)}
          disabled={disabled}
          className="input-field"
          placeholder={catalogDescription ? `Leave empty to use the catalog description: "${catalogDescription.slice(0, 80)}${catalogDescription.length > 80 ? '…' : ''}"` : 'Describe the item as you sell it — fit, condition, what is in the box…'}
        />
        <p className="mt-1 text-right text-[11px] text-secondary-400">{description.length}/1000</p>
      </div>

      <div>
        <p className="mb-1 text-sm font-medium text-secondary-700">Your photos</p>
        <p className="mb-2 text-xs text-secondary-500">
          Shown before the catalog photos. The first photo is the cover. Up to {MAX_LISTING_IMAGES}.
        </p>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {existingImages.map((image, index) => (
            <div key={image._id} className={tile}>
              <img src={image.url} alt="" className="h-full w-full object-cover" />
              {index === 0 && (
                <span className="absolute left-1 top-1 rounded bg-primary-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">Cover</span>
              )}
              <div className="absolute inset-x-1 bottom-1 flex justify-between">
                <button type="button" onClick={() => moveExisting(index, -1)} disabled={disabled || index === 0} className={iconButton} aria-label="Move photo left">
                  <ArrowLeftIcon className="h-3 w-3" />
                </button>
                <button type="button" onClick={() => moveExisting(index, 1)} disabled={disabled || index === existingImages.length - 1} className={iconButton} aria-label="Move photo right">
                  <ArrowRightIcon className="h-3 w-3" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => onExistingImagesChange(existingImages.filter((_, position) => position !== index))}
                disabled={disabled}
                className={`absolute right-1 top-1 ${iconButton} hover:text-red-600`}
                aria-label="Remove photo"
              >
                <XMarkIcon className="h-3 w-3" />
              </button>
            </div>
          ))}
          {newFiles.map((file, index) => (
            <div key={`${file.name}-${index}`} className={tile}>
              <img src={previews[index]} alt="" className="h-full w-full object-cover" />
              <span className="absolute left-1 top-1 rounded bg-secondary-800/80 px-1.5 py-0.5 text-[10px] font-semibold text-white">New</span>
              <button
                type="button"
                onClick={() => onNewFilesChange(newFiles.filter((_, position) => position !== index))}
                disabled={disabled}
                className={`absolute right-1 top-1 ${iconButton} hover:text-red-600`}
                aria-label="Remove photo"
              >
                <XMarkIcon className="h-3 w-3" />
              </button>
            </div>
          ))}
          {remaining > 0 && (
            <label className={`${tile} flex cursor-pointer flex-col items-center justify-center gap-1 border-dashed text-secondary-500 hover:border-primary-300 hover:text-primary-700 ${disabled ? 'pointer-events-none opacity-50' : ''}`}>
              <PhotoIcon className="h-6 w-6" />
              <span className="text-[11px] font-medium">Add photo</span>
              <input type="file" accept="image/*" multiple onChange={pickFiles} disabled={disabled} className="sr-only" />
            </label>
          )}
        </div>
      </div>
    </div>
  );
};

export default ListingDetailsEditor;
