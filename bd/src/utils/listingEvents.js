import { EventEmitter } from 'events';

/**
 * In-process signal that public listings (shops, products, services) changed,
 * so caches built from them — location pages, the content health report — can
 * drop their copy instead of serving it until it expires. Caches rebuild
 * lazily on the next request, so a burst of writes costs one rebuild.
 *
 * Models opt in with the `emitListingChanges` schema plugin below; every
 * Mongoose write path (save, create, insertMany, update*, delete*,
 * findOneAnd*) goes through it, including ones added later.
 */
export const listingEvents = new EventEmitter();
listingEvents.setMaxListeners(20);

export const LISTINGS_CHANGED = 'listings-changed';

export const notifyListingsChanged = (source) => listingEvents.emit(LISTINGS_CHANGED, source);

/** Run `handler` whenever listings change. */
export const onListingsChanged = (handler) => listingEvents.on(LISTINGS_CHANGED, handler);

const QUERY_WRITES = [
  'updateOne',
  'updateMany',
  'replaceOne',
  'deleteOne',
  'deleteMany',
  'findOneAndUpdate',
  'findOneAndReplace',
  'findOneAndDelete',
];

/** Mongoose plugin: `schema.plugin(emitListingChanges, { source: 'shop' })`. */
export const emitListingChanges = (schema, { source }) => {
  const fire = () => notifyListingsChanged(source);
  schema.post('save', fire);
  schema.post('insertMany', fire);
  schema.post(QUERY_WRITES, fire);
  schema.post('deleteOne', { document: true, query: false }, fire);
};
