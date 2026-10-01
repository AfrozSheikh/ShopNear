import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { adminApi } from '../../api/admin';
import {
  MagnifyingGlassIcon,
  ArrowPathIcon,
  XMarkIcon,
  CurrencyRupeeIcon,
  ShoppingBagIcon,
} from '@heroicons/react/24/outline';
import {
  APPOINTMENT_STATUS_CONFIG,
  APPOINTMENT_STATUSES,
  ServiceOrdersTable,
  ServiceOrdersEmpty,
} from '../../components/admin/ServiceOrders';

export default function AdminServiceOrders() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [draftSearch, setDraftSearch] = useState('');

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['admin-all-appointments', page, status, search],
    queryFn: async () => {
      const params = { page, limit: 20 };
      if (status !== 'all') params.status = status;
      if (search) params.search = search;
      const res = await adminApi.getAllAppointmentsAdmin(params);
      return res.data;
    },
    keepPreviousData: true,
  });

  const appointments = data?.appointments || [];
  const pagination = data?.pagination;
  const statusCounts = data?.statusCounts || {};
  const totalRevenue = data?.totalRevenue || 0;

  function handleSearch(e) {
    e.preventDefault();
    setSearch(draftSearch);
    setPage(1);
  }

  function handleStatusFilter(s) {
    setStatus(s);
    setPage(1);
  }

  return (
    <div className="space-y-5 pb-10">
      {/* Page Header */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-start justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Service Orders</h1>
            <p className="text-gray-500 text-sm mt-0.5">Platform-wide service bookings — read only</p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/admin/orders"
              className="flex items-center gap-2 px-4 py-2 bg-white hover:bg-violet-50 text-violet-700 border border-violet-200 rounded-xl font-semibold text-xs shadow-sm hover:shadow transition-all"
            >
              <ShoppingBagIcon className="h-4 w-4 text-violet-600" />
              <span>Shop Orders</span>
            </Link>
            <div className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-xl text-white shadow-lg shadow-blue-200">
              <CurrencyRupeeIcon className="h-5 w-5" />
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider opacity-80">Service Revenue</p>
                <p className="text-lg font-black leading-none">₹{totalRevenue.toLocaleString('en-IN')}</p>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Status Count Cards */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {APPOINTMENT_STATUSES.map((s) => {
            const cfg = APPOINTMENT_STATUS_CONFIG[s];
            return (
              <button
                key={s}
                onClick={() => handleStatusFilter(s === status ? 'all' : s)}
                className={`p-3 rounded-xl border text-left transition-all ${
                  status === s ? `${cfg.color} ring-2 ring-offset-1 ring-current` : 'bg-white border-gray-100 hover:border-gray-200'
                }`}
              >
                <p className="text-lg font-black text-gray-900">{statusCounts[s] || 0}</p>
                <p className="text-[10px] font-semibold text-gray-500 capitalize leading-tight mt-0.5">{cfg.label}</p>
              </button>
            );
          })}
        </div>
      </motion.div>

      {/* Search */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex flex-wrap items-center gap-3">
          <form onSubmit={handleSearch} className="flex items-center gap-2 flex-1 min-w-[200px]">
            <div className="relative flex-1">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                value={draftSearch}
                onChange={(e) => setDraftSearch(e.target.value)}
                placeholder="Search by booking number, service or customer…"
                className="w-full pl-9 pr-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-primary-400 bg-gray-50"
              />
            </div>
            <button type="submit" className="px-4 py-2.5 bg-primary-600 text-white text-sm font-semibold rounded-xl hover:bg-primary-700 transition-colors">
              Search
            </button>
          </form>

          {(status !== 'all' || search) && (
            <button
              onClick={() => { setStatus('all'); setSearch(''); setDraftSearch(''); setPage(1); }}
              className="flex items-center gap-1.5 px-3 py-2.5 text-sm font-medium text-red-600 rounded-xl hover:bg-red-50 transition-colors"
            >
              <XMarkIcon className="h-4 w-4" />
              Clear
            </button>
          )}
        </div>
      </motion.div>

      {/* Service Orders Table */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
        <div className="relative bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          {isLoading ? (
            <div className="p-12 text-center">
              <ArrowPathIcon className="h-8 w-8 animate-spin text-primary-500 mx-auto mb-3" />
              <p className="text-gray-500 text-sm">Loading service orders…</p>
            </div>
          ) : appointments.length === 0 ? (
            <ServiceOrdersEmpty />
          ) : (
            <ServiceOrdersTable
              appointments={appointments}
              pagination={pagination}
              page={page}
              onPageChange={setPage}
            />
          )}

          {isFetching && !isLoading && (
            <div className="absolute top-4 right-4">
              <ArrowPathIcon className="h-4 w-4 animate-spin text-primary-400" />
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
