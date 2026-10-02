import React from 'react';
import ServerPageShell from './ServerPageShell';
import { FAQ_CATEGORIES, faqsByCategory as faqsByCategoryJs } from '../../content/faqs';
import { staticPageSchema } from '../../seo/schema';

/**
 * Server-rendered /faq: every question and answer from content/faqs.js (the
 * same source the app page uses), in the first response, with the page's
 * FAQPage structured data. The app's tabbed version replaces it once loaded.
 */

type Faq = { q: string; a: string };
// Plain-JS helper: TypeScript misreads its JSDoc as parameter types.
const faqsByCategory = faqsByCategoryJs as (id: string) => Faq[];

export default function FaqServerView() {
  return (
    <ServerPageShell schema={staticPageSchema('/faq')}>
      <header className="space-y-2">
        <h1 className="text-2xl font-extrabold text-secondary-900 sm:text-3xl">Frequently Asked Questions</h1>
        <p className="text-sm text-secondary-600">Find quick answers to the most common questions about Buyntra.</p>
      </header>
      {(FAQ_CATEGORIES as Array<{ id: string; label: string }>).map((cat) => {
        const faqs = faqsByCategory(cat.id);
        if (!faqs.length) return null;
        return (
          <section key={cat.id} aria-labelledby={`faq-${cat.id}`} className="space-y-3">
            <h2 id={`faq-${cat.id}`} className="text-xl font-extrabold text-secondary-900">{cat.label}</h2>
            <dl className="space-y-3">
              {faqs.map((faq) => (
                <div key={faq.q} className="rounded-xl border border-secondary-200 bg-white px-5 py-4">
                  <dt className="text-sm font-semibold text-secondary-900">{faq.q}</dt>
                  <dd className="mt-2 text-sm leading-relaxed text-secondary-600">{faq.a}</dd>
                </div>
              ))}
            </dl>
          </section>
        );
      })}
    </ServerPageShell>
  );
}
