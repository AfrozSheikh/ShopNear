import React from 'react';
import { serializeJsonLd } from '../../seo/schema';

/**
 * The one place JSON-LD is written into a page. Works in server components
 * (the server-rendered views and route-level output in app/[[...slug]]/page.tsx)
 * and needs no client JavaScript. Marked `data-seo-jsonld` so that once the app
 * takes over, <Seo> replaces it rather than adding a second copy.
 *
 * @param {object|null} data  A graph from seo/schema.js pageSchema(); nothing is rendered without one.
 */
const JsonLd = ({ data }) => {
  if (!data || !Array.isArray(data['@graph']) || !data['@graph'].length) return null;
  return (
    <script
      type="application/ld+json"
      data-seo-jsonld=""
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
};

export default JsonLd;
