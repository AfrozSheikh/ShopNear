import React from 'react';
import { Link } from 'react-router-dom';
import { ClockIcon } from '@heroicons/react/24/outline';
import Rating from '../ui/Rating';
import DemoBadge from '../demo/DemoBadge';
import { sizedImageUrl, PLACEHOLDERS } from '../../utils/imageUrl';
import SmartImage from '../ui/SmartImage';
import CompareToggle from '../compare/CompareToggle';
import { isDemoItem } from '../../demo/demoNotice';

const API_BASE = (process.env.NEXT_PUBLIC_VITE_API_URL || process.env.VITE_API_URL || "https://shopnear-bd.kodeneurons.in/api/v1")?.replace('/api/v1', '') || 'http://localhost:3000';

const resolveImg = (url) => {
  if (!url) return null;
  if (url.startsWith('data:') || url.startsWith('http')) return url;
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
};

const ServiceCard = ({ service, meta, size = 'default' }) => {
  const compact = size === 'compact';
  const image = sizedImageUrl(resolveImg(service.images?.[0]?.url), 240);

  return (
    <Link
      to={`/services/${service._id}`}
      className={`bg-white rounded-2xl border border-secondary-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden group flex flex-col h-full select-none ${compact ? 'w-40 sm:w-48 flex-shrink-0' : ''}`}
    >
      <div
        className="relative aspect-square sm:aspect-[4/3] overflow-hidden"
        style={{ backgroundColor: meta?.bg || '#f1f5f9' }}
      >
        {image ? (
          <SmartImage
            src={image}
            alt={service.name}
            fallback={PLACEHOLDERS.service}
            loading="lazy"
            decoding="async"
            background="bg-transparent"
            className="h-full w-full"
            imgClassName="group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center" style={{ color: meta?.text, opacity: 0.35 }}>
            {meta?.Icon && <meta.Icon size={40} />}
          </div>
        )}
        <DemoBadge item={service} />
        {!isDemoItem(service) && (
          <CompareToggle
            type="services"
            item={{ key: String(service._id), name: service.name, image }}
            className="absolute bottom-2 right-2 z-10"
          />
        )}
      </div>

      <div className="p-3 flex flex-col flex-1 gap-1">
        {meta?.label && (
          <span className="text-[9px] font-black uppercase tracking-wider" style={{ color: meta.text }}>
            {meta.label}
          </span>
        )}

        <span className="text-sm text-secondary-800 group-hover:text-primary-600 transition-colors leading-snug line-clamp-2 min-h-[2.5rem]">
          {service.name}
        </span>

        {service.rating > 0 && <Rating value={service.rating} />}

        <div className="flex items-center justify-between mt-auto pt-1">
          <span className="text-secondary-500 text-[11px] font-bold flex items-center gap-0.5">
            <ClockIcon className="h-3 w-3" />{service.durationMinutes}m
          </span>
          <span className="text-primary-700 font-extrabold text-sm">
            ₹{service.basePrice?.toLocaleString('en-IN')}
          </span>
        </div>
      </div>
    </Link>
  );
};

export default ServiceCard;
