// @ts-nocheck
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  BanknotesIcon,
  BuildingStorefrontIcon,
  ClockIcon,
  ShieldCheckIcon,
} from '@heroicons/react/24/outline';
import { creditAccountsApi } from '../../api/creditAccounts';
import { Skeleton, SkeletonScreen, SkeletonText } from '../../components/ui/Skeleton';
import { formatCurrency, formatDate, parseError } from '../../utils/helpers';
import {
  CREDIT_ACCOUNT_STATUS,
  CREDIT_ACCOUNT_STATUS_COLORS,
} from '../../utils/constants';

const MyCreditAccounts = () => {
  const [accounts, setAccounts] = useState([]);
  const [summary, setSummary] = useState({
    totalAccounts: 0,
    approvedAccounts: 0,
    totalOutstanding: 0,
    totalAvailableCredit: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAccounts();
  }, []);

  const fetchAccounts = async () => {
    try {
      setLoading(true);
      const response = await creditAccountsApi.getMyAccounts();
      setAccounts(response.data.accounts || []);
      setSummary(response.data.summary || {});
    } catch (error) {
      toast.error(parseError(error) || 'Failed to load credit accounts');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <SkeletonScreen label="Loading pay later accounts" className="min-h-screen bg-secondary-50">
        {/* ══ NAV BACK ══ */}
        <div className="bg-white border-b border-secondary-100">
          <div className="container-custom">
            <div className="flex items-center gap-3 py-3">
              <Link to="/" className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium text-secondary-600 hover:bg-secondary-100 transition-all">
                ← Home
              </Link>
              <Link to="/orders" className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium text-secondary-600 hover:bg-secondary-100 hover:text-primary-600 transition-all">
                Orders →
              </Link>
            </div>
          </div>
        </div>

        <div className="container-custom py-8 sm:py-12 max-w-5xl space-y-5 sm:space-y-8">
          <div className="space-y-3">
            <Skeleton className="h-7 w-64 max-w-full sm:h-8" />
            <Skeleton className="h-4 w-96 max-w-full" />
          </div>

          <div className="grid gap-4 md:grid-cols-4">
            {[1, 2, 3, 4].map((card) => (
              <div key={card} className="rounded-2xl border border-secondary-200 bg-white p-3.5 sm:p-5 shadow-sm">
                <Skeleton className="h-2.5 w-20" />
                <Skeleton className="mt-4 h-7 w-24" />
              </div>
            ))}
          </div>

          <div className="space-y-4">
            {[1, 2].map((row) => (
              <div key={row} className="rounded-2xl border border-secondary-200 bg-white p-4 sm:p-6 shadow-sm">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="space-y-3">
                    <div className="flex gap-2">
                      <Skeleton rounded="rounded-full" className="h-6 w-20" />
                      <Skeleton rounded="rounded-full" className="h-6 w-28" />
                    </div>
                    <div className="flex items-start gap-3">
                      <Skeleton rounded="rounded-2xl" className="h-12 w-12 shrink-0" />
                      <div className="space-y-2">
                        <Skeleton className="h-5 w-40" />
                        <Skeleton className="h-3.5 w-56" />
                      </div>
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3 lg:min-w-[420px]">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="rounded-2xl bg-secondary-50 px-4 py-3">
                        <Skeleton className="h-2.5 w-20" />
                        <Skeleton className="mt-2.5 h-5 w-20" />
                      </div>
                    ))}
                  </div>
                </div>
                <div className="mt-5 grid gap-4 lg:grid-cols-[1.2fr,0.8fr]">
                  {[1, 2].map((i) => (
                    <div key={i} className="rounded-2xl bg-secondary-50 px-4 py-4">
                      <Skeleton className="h-3.5 w-28" />
                      <SkeletonText lines={2} className="mt-3" />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </SkeletonScreen>
    );
  }

  return (
    <div className="min-h-screen bg-secondary-50">
      {/* ══ NAV BACK ══ */}
      <div className="bg-white border-b border-secondary-100">
        <div className="container-custom">
          <div className="flex items-center gap-3 py-3">
            <Link to="/" className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium text-secondary-600 hover:bg-secondary-100 transition-all">
              ← Home
            </Link>
            <Link to="/orders" className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium text-secondary-600 hover:bg-secondary-100 hover:text-primary-600 transition-all">
              Orders →
            </Link>
          </div>
        </div>
      </div>

      <div className="container-custom py-8 sm:py-12 max-w-5xl space-y-5 sm:space-y-8">
        <div>
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-secondary-900">My Pay Later Accounts</h1>
          <p className="mt-2 text-secondary-600">
            Read-only view of shop-approved credit access, outstanding balances, and available limits.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          <div className="rounded-2xl border border-secondary-200 bg-white p-3.5 sm:p-5 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-secondary-500">Accounts</p>
            <p className="mt-3 text-2xl font-black text-secondary-900">{summary.totalAccounts || 0}</p>
          </div>
          <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-3.5 sm:p-5 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">Approved</p>
            <p className="mt-3 text-2xl font-black text-emerald-700">{summary.approvedAccounts || 0}</p>
          </div>
          <div className="rounded-2xl border border-amber-100 bg-amber-50 p-3.5 sm:p-5 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-700">Outstanding</p>
            <p className="mt-3 text-2xl font-black text-amber-700">{formatCurrency(summary.totalOutstanding || 0)}</p>
          </div>
          <div className="rounded-2xl border border-primary-100 bg-primary-50 p-3.5 sm:p-5 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-700">Available Limit</p>
            <p className="mt-3 text-2xl font-black text-primary-700">{formatCurrency(summary.totalAvailableCredit || 0)}</p>
          </div>
        </div>

        {accounts.length === 0 ? (
          <div className="rounded-2xl border border-secondary-200 bg-white px-8 py-10 sm:py-16 text-center shadow-sm">
            <ShieldCheckIcon className="mx-auto h-14 w-14 text-secondary-300" />
            <h2 className="mt-5 text-xl font-bold text-secondary-900">No pay later accounts yet</h2>
            <p className="mt-2 text-secondary-500">
              Once a shop owner reviews and approves your request, the account will appear here.
            </p>
            <Link to="/search?type=shops" className="mt-6 inline-flex rounded-xl bg-primary-600 px-5 py-3 text-sm font-semibold text-white">
              Explore Shops
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {accounts.map((account, index) => (
              <motion.div
                key={account._id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.04 }}
                className="rounded-2xl border border-secondary-200 bg-white p-4 sm:p-6 shadow-sm"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${CREDIT_ACCOUNT_STATUS_COLORS[account.status] || 'bg-secondary-100 text-secondary-700'}`}>
                        {account.status.replace('_', ' ')}
                      </span>
                      {account.status === CREDIT_ACCOUNT_STATUS.APPROVED && (
                        <span className="rounded-full bg-secondary-100 px-3 py-1 text-xs font-semibold text-secondary-700">
                          {formatCurrency(account.availableCredit || 0)} available
                        </span>
                      )}
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="rounded-2xl bg-secondary-100 p-3 text-secondary-700">
                        <BuildingStorefrontIcon className="h-6 w-6" />
                      </div>
                      <div>
                        <Link to={`/shops/${account.shop?._id}`} className="text-lg font-bold text-secondary-900 hover:text-primary-600">
                          {account.shop?.name || 'Shop'}
                        </Link>
                        <p className="text-sm text-secondary-500">{account.shop?.address?.fullAddress || 'Address unavailable'}</p>
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3 lg:min-w-[420px]">
                    <div className="rounded-2xl bg-secondary-50 px-4 py-3">
                      <p className="text-xs font-bold uppercase tracking-[0.18em] text-secondary-500">Credit Limit</p>
                      <p className="mt-2 text-lg font-black text-secondary-900">{formatCurrency(account.creditLimit || 0)}</p>
                    </div>
                    <div className="rounded-2xl bg-amber-50 px-4 py-3">
                      <p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-700">Outstanding</p>
                      <p className="mt-2 text-lg font-black text-amber-700">{formatCurrency(account.outstandingAmount || 0)}</p>
                    </div>
                    <div className="rounded-2xl bg-primary-50 px-4 py-3">
                      <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-700">Total Bought</p>
                      <p className="mt-2 text-lg font-black text-primary-700">{formatCurrency(account.totalBilled || 0)}</p>
                    </div>
                  </div>
                </div>

                <div className="mt-5 grid gap-4 lg:grid-cols-[1.2fr,0.8fr]">
                  <div className="rounded-2xl bg-secondary-50 px-4 py-4">
                    <p className="text-sm font-semibold text-secondary-900">Account Notes</p>
                    <div className="mt-3 space-y-2 text-sm text-secondary-600">
                      {account.customerNotes && <p>Your request: {account.customerNotes}</p>}
                      {account.ownerNotes && <p>Shop owner note: {account.ownerNotes}</p>}
                      {account.statusReason && <p>Status note: {account.statusReason}</p>}
                      {!account.customerNotes && !account.ownerNotes && !account.statusReason && (
                        <p>No notes recorded for this account.</p>
                      )}
                    </div>
                  </div>

                  <div className="rounded-2xl bg-secondary-50 px-4 py-4">
                    <p className="text-sm font-semibold text-secondary-900">Ledger Activity</p>
                    <div className="mt-3 space-y-3 text-sm text-secondary-600">
                      <div className="flex items-center gap-2">
                        <ClockIcon className="h-4 w-4 text-secondary-400" />
                        Requested on {formatDate(account.requestedAt, 'dd MMM yyyy')}
                      </div>
                      {account.approvedAt && (
                        <div className="flex items-center gap-2">
                          <ShieldCheckIcon className="h-4 w-4 text-emerald-500" />
                          Approved on {formatDate(account.approvedAt, 'dd MMM yyyy')}
                        </div>
                      )}
                      {account.lastOrderAt && (
                        <div className="flex items-center gap-2">
                          <BanknotesIcon className="h-4 w-4 text-primary-500" />
                          Last credit order on {formatDate(account.lastOrderAt, 'dd MMM yyyy')}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyCreditAccounts;

