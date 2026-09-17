import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/@tanstack/react-query';
import { useGeolocated } from 'react-geolocated';
import ProductCard from '../../components/ProductCard';
import SearchFilters from '../../components/SearchFilters';
import api from '../../services/api';
import { MapPinIcon } from '@heroicons/react/24/outline';

function Search() {
  const { coords, isGeolocationAvailable, isGeolocationEnabled } = useGeolocated({
    positionOptions: { enableHighAccuracy: true },
    userDecisionTimeout: 5000,
  });
  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState({
    q: searchParams.get('q') || '',
    category: searchParams.get('category') || '',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    radius: searchParams.get('radius') || 10,
    sortBy: searchParams.get('sortBy') || 'relevance',
  });

  // Fetch is enabled as long as we have either a location or a text query
  const canFetch = !!(coords || filters.q);

  const { data, isLoading, error } = useQuery({
    queryKey: ['search', filters, coords],
    queryFn: async () => {
      const params = new URLSearchParams({
        ...filters,
        ...(coords && { lat: coords.latitude, lng: coords.longitude }),
      });
      const response = await api.get(`/search/products?${params}`);
      return response.data;
    },
    enabled: canFetch,
  });

  const handleFilterChange = (newFilters) => {
    setFilters(newFilters);
    setSearchParams(newFilters);
  };

  const locationStatus = !isGeolocationAvailable
    ? 'Location not supported by your browser.'
    : !isGeolocationEnabled
    ? 'Location access denied — showing results for your search query only.'
    : !coords
    ? 'Getting your location…'
    : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Location status banner */}
      {locationStatus && (
        <div className="mb-4 flex items-center gap-2 px-4 py-2.5 bg-yellow-50 border border-yellow-200 rounded-lg text-sm text-yellow-800">
          <MapPinIcon className="h-4 w-4 flex-shrink-0" />
          {locationStatus}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 sm:gap-8">
        {/* Filters */}
        <div className="lg:col-span-1">
          <SearchFilters
            filters={filters}
            onFilterChange={handleFilterChange}
            facets={data?.facets}
          />
        </div>

        {/* Results */}
        <div className="lg:col-span-3">
          {/* Search input */}
          <div className="mb-6">
            <input
              type="text"
              placeholder="Search for products…"
              value={filters.q}
              onChange={(e) => handleFilterChange({ ...filters, q: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>

          {/* Not ready to fetch at all */}
          {!canFetch ? (
            <div className="text-center py-10 sm:py-16">
              <MapPinIcon className="mx-auto h-12 w-12 text-gray-300 mb-3" />
              <p className="text-gray-500">
                Enter a search term or allow location access to find nearby products.
              </p>
            </div>
          ) : isLoading ? (
            <div className="flex justify-center py-8 sm:py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
            </div>
          ) : error ? (
            <div className="text-center py-8 sm:py-12">
              <p className="text-red-600">Error loading products. Please try again.</p>
            </div>
          ) : (
            <>
              {/* Results count + sort */}
              <div className="mb-4 flex justify-between items-center">
                <p className="text-sm text-gray-600">
                  {data?.pagination?.total || 0} products found
                </p>
                <select
                  value={filters.sortBy}
                  onChange={(e) => handleFilterChange({ ...filters, sortBy: e.target.value })}
                  className="text-sm border-gray-300 rounded-md"
                >
                  <option value="relevance">Relevance</option>
                  <option value="distance">Distance</option>
                  <option value="price_low">Price: Low to High</option>
                  <option value="price_high">Price: High to Low</option>
                  <option value="rating">Rating</option>
                </select>
              </div>

              {/* Products grid */}
              {data?.products?.length === 0 ? (
                <div className="text-center py-8 sm:py-12">
                  <p className="text-gray-500">No products found. Try adjusting your filters.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
                  {data?.products.map((product) => (
                    <ProductCard key={`${product._id}-${product.shop?.id}`} product={product} />
                  ))}
                </div>
              )}

              {/* Pagination */}
              {data?.pagination?.pages > 1 && (
                <div className="mt-8 flex justify-center">
                  <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
                    {Array.from({ length: data.pagination.pages }).map((_, i) => (
                      <button
                        key={i}
                        onClick={() => handleFilterChange({ ...filters, page: i + 1 })}
                        className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                          data.pagination.page === i + 1
                            ? 'z-10 bg-primary-50 border-primary-500 text-primary-600'
                            : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                        }`}
                      >
                        {i + 1}
                      </button>
                    ))}
                  </nav>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default Search;