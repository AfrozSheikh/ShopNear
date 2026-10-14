import { useQuery } from '@tanstack/react-query';
import { locationsApi } from '../api/locations';

// Same comparison key as the backend's locationKey() in bd/src/utils/locations.js:
// case, accents, punctuation and spacing ignored.
export const locationKey = (value = '') =>
  String(value)
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** The location index, fetched once and shared by every page that needs it. */
export const useLocationIndex = (enabled = true) =>
  useQuery({
    queryKey: ['location-index'],
    queryFn: async () => (await locationsApi.getIndex()).data,
    staleTime: 10 * 60 * 1000,
    enabled,
  });

/**
 * The location page for an address, e.g. { name: 'Pune', path: '/locations/maharashtra/pune' },
 * or null. Only returns a page the backend has actually built from approved
 * listings, so a link is never shown for an unverified or unknown place.
 */
export const findCityPage = (index, address) => {
  if (!index?.states || !address?.city) return null;
  const cityKey = locationKey(address.city);
  const stateKey = locationKey(address.state);
  const candidates = index.states.flatMap((s) =>
    s.cities.filter((c) => c.keys.includes(cityKey)).map((c) => ({ ...c, stateKey: locationKey(s.name) })));
  const match = candidates.length === 1 ? candidates[0] : candidates.find((c) => c.stateKey === stateKey);
  return match ? { name: match.name, path: match.path } : null;
};

export const useCityPage = (address) => {
  const { data } = useLocationIndex(Boolean(address?.city));
  return findCityPage(data, address);
};
