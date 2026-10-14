import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { publicCatalogApi } from '../../api/publicCatalog';
import { useCatalogPages } from '../../hooks/useCatalogPages';

const OBJECT_ID = /^[a-f\d]{24}$/i;

const chipClass = (active) =>
  `inline-flex items-center px-3.5 py-1.5 rounded-full text-sm font-medium border transition-colors whitespace-nowrap ${
    active
      ? 'bg-primary-600 border-primary-600 text-white'
      : 'bg-white border-secondary-200 text-secondary-700 hover:border-primary-300 hover:text-primary-700'
  }`;

/**
 * Category → subcategory navigation for the product listing, as real links.
 * The filter panel uses <select>s, which crawlers cannot follow; these chips
 * give every catalog category and subcategory a crawlable path from /products.
 * Shares react-query caches with PublicCatalogFilters, so it costs no extra
 * requests when the filter panel is open.
 *
 * @param {string} categoryId     Currently selected category, if any.
 * @param {string} subcategoryId  Currently selected subcategory, if any.
 */
const CatalogCategoryLinks = ({ categoryId = '', subcategoryId = '' }) => {
  const hasCategory = OBJECT_ID.test(categoryId);
  // Clean /products/c/… pages where they exist; the filtered listing otherwise.
  const pathFor = useCatalogPages();

  const { data: categoryData } = useQuery({
    queryKey: ['public-catalog-categories'],
    queryFn: () => publicCatalogApi.getCategories(),
  });
  const { data: subcategoryData } = useQuery({
    queryKey: ['public-catalog-subcategories', categoryId],
    queryFn: () => publicCatalogApi.getSubcategories({ categoryId }),
    enabled: hasCategory,
  });

  const categories = (categoryData?.data?.categories || []).filter((c) => c.isActive !== false && OBJECT_ID.test(c._id));
  const subcategories = (subcategoryData?.data?.subcategories || []).filter((s) => s.isActive !== false && OBJECT_ID.test(s._id));
  const current = categories.find((c) => c._id === categoryId);

  if (categories.length === 0) return null;

  // Inside a category: its subcategories, plus a way back up.
  if (hasCategory && current) {
    return (
      <nav aria-label={`${current.name} subcategories`} className="mb-6">
        <div className="flex items-center gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
          <Link to="/products" className={chipClass(false)}>All categories</Link>
          <Link to={pathFor('catalogCategory', current._id) || `/products?categoryId=${current._id}`} className={chipClass(!subcategoryId)}>
            All {current.name}
          </Link>
          {subcategories.map((sub) => (
            <Link
              key={sub._id}
              to={pathFor('catalogSubcategory', sub._id) || `/products?categoryId=${current._id}&subcategoryId=${sub._id}`}
              className={chipClass(sub._id === subcategoryId)}
              aria-current={sub._id === subcategoryId ? 'page' : undefined}
            >
              {sub.name}
            </Link>
          ))}
        </div>
      </nav>
    );
  }

  return (
    <nav aria-label="Product categories" className="mb-6">
      <div className="flex items-center gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
        {categories.map((cat) => (
          <Link key={cat._id} to={pathFor('catalogCategory', cat._id) || `/products?categoryId=${cat._id}`} className={chipClass(false)}>
            {cat.name}
          </Link>
        ))}
      </div>
    </nav>
  );
};

export default CatalogCategoryLinks;
