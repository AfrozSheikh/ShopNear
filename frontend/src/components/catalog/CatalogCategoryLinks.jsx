import React from 'react';
import { Link } from 'react-router-dom';
import { useCatalogCategories, useCatalogSubcategories } from '../../hooks/useCatalogCategories';
import { categoryPathFor } from '../../utils/catalogUrls';

const chipClass = (active) =>
  `flex-shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-semibold border transition-all duration-200 ${
    active
      ? 'bg-secondary-900 text-white border-secondary-900'
      : 'bg-white text-secondary-700 border-secondary-200 hover:border-primary-300 hover:text-primary-700'
  }`;

/**
 * Category → subcategory navigation for the product listing. Every chip is a
 * real link to the category's own page (/products/c/<category>[/<sub>]), so
 * visitors and crawlers can walk the catalogue tree down to individual
 * products, and each category page links to its related (sibling) categories.
 * Only categories that currently have products are offered (plus the one being
 * viewed); the row disappears when there are none.
 */
const CatalogCategoryLinks = ({ categoryId = '', subcategoryId = '' }) => {
  const { data: allCategories = [] } = useCatalogCategories();
  const { data: allSubcategories = [] } = useCatalogSubcategories(categoryId);

  const categories = allCategories.filter((c) => c.slug && (c.productCount > 0 || c._id === categoryId));
  const subcategories = allSubcategories.filter((s) => s.slug && (s.productCount > 0 || s._id === subcategoryId));
  if (!categories.length) return null;
  const activeCategory = categories.find((c) => c._id === categoryId);

  return (
    <nav aria-label="Product categories" className="mt-5 space-y-3">
      <div>
        <h2 className="text-xs font-bold uppercase tracking-widest text-secondary-400 mb-2">Shop by category</h2>
        <ul className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
          <li>
            <Link to="/products" className={chipClass(!categoryId)} aria-current={!categoryId ? 'page' : undefined}>
              All products
            </Link>
          </li>
          {categories.map((category) => {
            const active = category._id === categoryId;
            return (
              <li key={category._id}>
                <Link
                  to={categoryPathFor(category)}
                  className={chipClass(active)}
                  aria-current={active && !subcategoryId ? 'page' : undefined}
                >
                  {category.name}
                  <span className="text-[11px] font-medium opacity-60">({category.productCount})</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      {activeCategory && subcategories.length > 0 && (
        <div>
          <h2 className="text-xs font-bold uppercase tracking-widest text-secondary-400 mb-2">
            In {activeCategory.name}
          </h2>
          <ul className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
            {subcategories.map((sub) => {
              const active = sub._id === subcategoryId;
              return (
                <li key={sub._id}>
                  <Link
                    to={categoryPathFor(activeCategory, sub)}
                    className={chipClass(active)}
                    aria-current={active ? 'page' : undefined}
                  >
                    {sub.name}
                    <span className="text-[11px] font-medium opacity-60">({sub.productCount})</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </nav>
  );
};

export default CatalogCategoryLinks;
