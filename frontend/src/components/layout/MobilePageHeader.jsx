import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeftIcon } from '@heroicons/react/24/outline';

const MobilePageHeader = ({ title, right, onBack, className = '', sticky = true }) => {
  const navigate = useNavigate();
  const handleBack = onBack || (() => navigate(-1));

  return (
    <div className={`md:hidden ${sticky ? 'sticky top-0 z-30' : ''} bg-white border-b border-secondary-100 ${className}`}>
      <div className="flex items-center justify-between px-3 py-3">
        <button
          onClick={handleBack}
          className="p-1.5 -ml-1 rounded-full hover:bg-secondary-100"
          aria-label="Back"
        >
          <ChevronLeftIcon className="h-6 w-6 text-secondary-800" />
        </button>
        <h1 className="flex-1 text-center text-base font-bold text-secondary-900 truncate px-2">
          {title}
        </h1>
        <div className="flex items-center gap-1 min-w-[36px] justify-end">
          {right}
        </div>
      </div>
    </div>
  );
};

export default MobilePageHeader;
