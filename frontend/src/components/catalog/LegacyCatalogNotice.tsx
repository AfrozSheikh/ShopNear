// @ts-nocheck
import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRightIcon, InformationCircleIcon } from '@heroicons/react/24/outline';

const LegacyCatalogNotice = ({
  title,
  description,
  primaryTo,
  primaryLabel,
  secondaryTo,
  secondaryLabel,
}) => (
  <div className="min-h-[60vh]">
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-3xl rounded-2xl border border-secondary-200 bg-white p-3.5 sm:p-5 sm:p-8 shadow-sm"
    >
      <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-100">
        <InformationCircleIcon className="h-8 w-8 text-amber-700" />
      </div>

      <div className="text-center">
        <h1 className="text-3xl font-bold text-secondary-900">{title}</h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-secondary-600">
          {description}
        </p>
      </div>

      <div className="mt-8 rounded-2xl bg-secondary-50 p-3.5 sm:p-5 text-sm text-secondary-600">
        <p className="font-semibold text-secondary-800">What changed</p>
        <ul className="mt-3 space-y-2">
          <li>Products are now selected from the admin-managed master catalog.</li>
          <li>Shop owners only manage inventory, stock, pricing, and availability.</li>
          <li>Manual product creation and master product edits are no longer part of the shop flow.</li>
        </ul>
      </div>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <Link
          to={primaryTo}
          className="inline-flex items-center justify-center rounded-xl bg-primary-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-700"
        >
          {primaryLabel}
          <ArrowRightIcon className="ml-2 h-4 w-4" />
        </Link>
        {secondaryTo && secondaryLabel && (
          <Link
            to={secondaryTo}
            className="inline-flex items-center justify-center rounded-xl border border-secondary-200 bg-white px-5 py-3 text-sm font-semibold text-secondary-700 transition-colors hover:bg-secondary-50"
          >
            {secondaryLabel}
          </Link>
        )}
      </div>
    </motion.div>
  </div>
);

export default LegacyCatalogNotice;

