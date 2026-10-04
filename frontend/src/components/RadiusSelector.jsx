import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { MapPinIcon } from '@heroicons/react/24/outline';

const PRESET_RADII = [5, 10, 25, 50, 100, 200];

const RadiusSelector = ({ value = 10, onChange, className = '' }) => {
  const [showCustom, setShowCustom] = useState(false);
  const [customValue, setCustomValue] = useState('');

  const handlePresetClick = (radius) => {
    setShowCustom(false);
    setCustomValue('');
    onChange(radius);
  };

  const handleCustomSubmit = (e) => {
    e.preventDefault();
    const val = parseInt(customValue, 10);
    if (val && val >= 1 && val <= 200) {
      onChange(val);
    }
  };

  const isCustomActive = showCustom || !PRESET_RADII.includes(value);

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      <div className="flex items-center text-sm font-semibold text-secondary-600 mr-1">
        <MapPinIcon className="h-4 w-4 mr-1 text-primary-500" />
        <span>Radius:</span>
      </div>

      {PRESET_RADII.map((radius) => (
        <motion.button
          key={radius}
          type="button"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => handlePresetClick(radius)}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            value === radius && !isCustomActive
              ? 'bg-primary-600 text-white shadow-sm shadow-primary-600/20'
              : 'bg-secondary-100 text-secondary-600 hover:bg-secondary-200'
          }`}
        >
          {radius} km
        </motion.button>
      ))}

      {/* Custom radius toggle */}
      <motion.button
        type="button"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setShowCustom(true)}
        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
          isCustomActive
            ? 'bg-primary-600 text-white shadow-sm shadow-primary-600/20'
            : 'bg-secondary-100 text-secondary-600 hover:bg-secondary-200'
        }`}
      >
        Custom
      </motion.button>

      {/* Custom input */}
      {showCustom && (
        <form onSubmit={handleCustomSubmit} className="flex items-center gap-1.5 ml-1">
          <input
            type="number"
            min="1"
            max="200"
            placeholder="1-200 km"
            value={customValue}
            onChange={(e) => setCustomValue(e.target.value)}
            className="w-20 px-2 py-1.5 text-xs border border-secondary-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500"
            autoFocus
          />
          <button
            type="submit"
            className="px-2.5 py-1.5 bg-primary-600 text-white text-xs rounded-lg font-bold hover:bg-primary-700 transition-colors cursor-pointer"
          >
            Go
          </button>
        </form>
      )}

      {/* Show current value */}
      {!PRESET_RADII.includes(value) && !showCustom && (
        <span className="text-xs text-primary-600 font-bold ml-1">
          ({value} km)
        </span>
      )}
    </div>
  );
};

export default RadiusSelector;
