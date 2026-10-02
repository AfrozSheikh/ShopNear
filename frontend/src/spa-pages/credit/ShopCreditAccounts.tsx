// @ts-nocheck
import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import {
  CreditCardIcon,
  MagnifyingGlassIcon,
  ShieldCheckIcon,
  UserCircleIcon,
} from '@heroicons/react/24/outline';
import { creditAccountsApi } from '../../api/creditAccounts';
import { shopsApi } from '../../api/shops';
import { Skeleton, SkeletonScreen } from '../../components/ui/Skeleton';
import { formatCurrency, formatDate, parseError } from '../../utils/helpers';
import {
  CREDIT_ACCOUNT_STATUS,
  CREDIT_ACCOUNT_STATUS_COLORS,
} from '../../utils/constants';

const CreditAccountsSkeleton = () => (
  <SkeletonScreen label="Loading credit accounts">
    <div className="space-y-5 sm:space-y-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-7 w-64 sm:h-8 lg:h-9 lg:w-80" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
        <div className="flex w-full max-w-xl gap-3">
          <Skeleton rounded="rounded-2xl" className="h-12 flex-1" />
          <Skeleton rounded="rounded-2xl" className="h-12 w-32" />
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-secondary-200 bg-white p-3.5 shadow-sm sm:p-5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="mt-3 h-7 w-20" />
          </div>
        ))}
      </div>
      <div className="space-y-5">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-secondary-200 bg-white p-4 shadow-sm sm:p-6">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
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
                {Array.from({ length: 3 }).map((__, j) => (
                  <Skeleton key={j} rounded="rounded-2xl" className="h-[4.5rem]" />
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  </SkeletonScreen>
);

const ShopCreditAccounts = () => {
  const { shopId } = useParams();
  const [accounts, setAccounts] = useState([]);
  const [summary, setSummary] = useState({});
  const [shopName, setShopName] = useState('Your Shop');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [drafts, setDrafts] = useState({});

  useEffect(() => {
    fetchShop();
  }, [shopId]);

  useEffect(() => {
    fetchAccounts();
  }, [shopId, searchTerm, statusFilter]);

  const fetchShop = async () => {
    try {
      const response = await shopsApi.getShopById(shopId);
      setShopName(response.data.shop?.name || 'Your Shop');
    } catch {
      setShopName('Your Shop');
    }
  };

  const fetchAccounts = async () => {
    try {
      setLoading(true);
      const params = {};

      if (searchTerm.trim()) {
        params.search = searchTerm.trim();
      }

      if (statusFilter !== 'all') {
        params.status = statusFilter;
      }

      const response = await creditAccountsApi.getShopAccounts(shopId, params);
      setAccounts(response.data.accounts || []);
      setSummary(response.data.summary || {});
    } catch (error) {
      toast.error(parseError(error) || 'Failed to load credit accounts');
    } finally {
      setLoading(false);
    }
  };

  const updateDraft = (account, patch = {}) => {
    setDrafts((current) => ({
      ...current,
      [account._id]: {
        creditLimit: account.creditLimit || account.requestedLimit || '',
        notes: account.ownerNotes || '',
        ...(current[account._id] || {}),
        ...patch,
      },
    }));
  };

  const handleApprove = async (account) => {
    const draft = drafts[account._id] || {
      creditLimit: account.creditLimit || account.requestedLimit || '',
      notes: account.ownerNotes || '',
    };

    if (!draft.creditLimit) {
      toast.error('Enter a credit limit before approving');
      return;
    }

    try {
      setProcessingId(account._id);
      await creditAccountsApi.approveCreditAccount(account._id, shopId, {
        creditLimit: Number(draft.creditLimit),
        notes: draft.notes,
      });
      toast.success('Credit account approved');
      fetchAccounts();
    } catch (error) {
      toast.error(parseError(error) || 'Failed to approve account');
    } finally {
      setProcessingId(null);
    }
  };

  const handleUpdate = async (account) => {
    const draft = drafts[account._id];
    if (!draft) {
      return;
    }

    try {
      setProcessingId(account._id);
      await creditAccountsApi.updateCreditAccount(account._id, shopId, {
        creditLimit: draft.creditLimit,
        notes: draft.notes,
      });
      toast.success('Credit settings updated');
      fetchAccounts();
    } catch (error) {
      toast.error(parseError(error) || 'Failed to update account');
    } finally {
      setProcessingId(null);
    }
  };

  const handleReasonAction = async (account, action) => {
    const reason = window.prompt(`Reason to ${action} this account`);
    if (!reason) return;

    try {
      setProcessingId(account._id);
      if (action === 'reject') {
        await creditAccountsApi.rejectCreditAccount(account._id, shopId, reason);
        toast.success('Request rejected');
      } else {
        await creditAccountsApi.suspendCreditAccount(account._id, shopId, reason);
        toast.success('Account suspended');
      }
      fetchAccounts();
    } catch (error) {
      toast.error(parseError(error) || `Failed to ${action} account`);
    } finally {
      setProcessingId(null);
    }
  };

  if (loading) return <CreditAccountsSkeleton />;

  return (
    <div className="space-y-5 sm:space-y-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-secondary-900">Customer Credit Accounts</h1>
          <p className="mt-2 text-secondary-600">
            {shopName}: approve trusted buyers, set limits, and track customer-level outstanding balances.
          </p>
        </div>

        <div className="flex w-full max-w-xl gap-3">
          <div className="relative flex-1">
            <MagnifyingGlassIcon className="pointer-events-none absolute left-4 top-3.5 h-5 w-5 text-secondary-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search by customer, email or phone"
              className="w-full rounded-2xl border border-secondary-200 bg-white py-3 pl-11 pr-4 text-sm shadow-sm focus:border-primary-500 focus:outline-none"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="rounded-2xl border border-secondary-200 bg-white px-4 py-3 text-sm shadow-sm focus:border-primary-500 focus:outline-none"
          >
            <option value="all">All statuses</option>
            <option value={CREDIT_ACCOUNT_STATUS.REQUESTED}>Requested</option>
            <option value={CREDIT_ACCOUNT_STATUS.APPROVED}>Approved</option>
            <option value={CREDIT_ACCOUNT_STATUS.REJECTED}>Rejected</option>
            <option value={CREDIT_ACCOUNT_STATUS.SUSPENDED}>Suspended</option>
          </select>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <div className="rounded-2xl border border-secondary-200 bg-white p-3.5 sm:p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-secondary-500">Total Accounts</p>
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
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-700">Credit Capacity</p>
          <p className="mt-3 text-2xl font-black text-primary-700">{formatCurrency(summary.totalCreditLimit || 0)}</p>
        </div>
      </div>

      {accounts.length === 0 ? (
        <div className="rounded-2xl border border-secondary-200 bg-white px-8 py-10 sm:py-16 text-center shadow-sm">
          <ShieldCheckIcon className="mx-auto h-14 w-14 text-secondary-300" />
          <h2 className="mt-5 text-xl font-bold text-secondary-900">No customer credit accounts found</h2>
          <p className="mt-2 text-secondary-500">
            Requests and approved customer ledgers will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {accounts.map((account, index) => {
            const draft = drafts[account._id] || {
              creditLimit: account.creditLimit || account.requestedLimit || '',
              notes: account.ownerNotes || '',
            };

            return (
              <motion.div
                key={account._id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.04 }}
                className="rounded-2xl border border-secondary-200 bg-white p-4 sm:p-6 shadow-sm"
              >
                <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${CREDIT_ACCOUNT_STATUS_COLORS[account.status] || 'bg-secondary-100 text-secondary-700'}`}>
                        {account.status.replace('_', ' ')}
                      </span>
                      <span className="rounded-full bg-secondary-100 px-3 py-1 text-xs font-semibold text-secondary-700">
                        {account.totalOrders || 0} credit orders
                      </span>
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="rounded-2xl bg-secondary-100 p-3 text-secondary-700">
                        <UserCircleIcon className="h-6 w-6" />
                      </div>
                      <div>
                        <p className="text-lg font-bold text-secondary-900">{account.customer?.fullName}</p>
                        <p className="text-sm text-secondary-500">
                          {account.customer?.email || 'No email'} • {account.customer?.phone || 'No phone'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-4 lg:min-w-[520px]">
                    <div className="rounded-2xl bg-secondary-50 px-4 py-3">
                      <p className="text-xs font-bold uppercase tracking-[0.18em] text-secondary-500">Limit</p>
                      <p className="mt-2 text-lg font-black text-secondary-900">{formatCurrency(account.creditLimit || 0)}</p>
                    </div>
                    <div className="rounded-2xl bg-primary-50 px-4 py-3">
                      <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-700">Available</p>
                      <p className="mt-2 text-lg font-black text-primary-700">{formatCurrency(account.availableCredit || 0)}</p>
                    </div>
                    <div className="rounded-2xl bg-amber-50 px-4 py-3">
                      <p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-700">Outstanding</p>
                      <p className="mt-2 text-lg font-black text-amber-700">{formatCurrency(account.outstandingAmount || 0)}</p>
                    </div>
                    <div className="rounded-2xl bg-emerald-50 px-4 py-3">
                      <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">Collected</p>
                      <p className="mt-2 text-lg font-black text-emerald-700">{formatCurrency(account.totalCollected || 0)}</p>
                    </div>
                  </div>
                </div>

                <div className="mt-5 grid gap-4 lg:grid-cols-[1.05fr,0.95fr]">
                  <div className="rounded-2xl bg-secondary-50 px-4 py-4">
                    <h3 className="text-sm font-bold text-secondary-900">Account History</h3>
                    <div className="mt-3 space-y-2 text-sm text-secondary-600">
                      <p>Requested on {formatDate(account.requestedAt, 'dd MMM yyyy')}</p>
                      {account.requestedLimit > 0 && <p>Requested limit: {formatCurrency(account.requestedLimit)}</p>}
                      {account.customerNotes && <p>Customer note: {account.customerNotes}</p>}
                      {account.ownerNotes && <p>Owner note: {account.ownerNotes}</p>}
                      {account.statusReason && <p>Status note: {account.statusReason}</p>}
                      {account.lastOrderAt && <p>Last credit order: {formatDate(account.lastOrderAt, 'dd MMM yyyy')}</p>}
                      {account.lastPaymentAt && <p>Last payment: {formatDate(account.lastPaymentAt, 'dd MMM yyyy')}</p>}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-secondary-200 px-4 py-4">
                    <h3 className="flex items-center gap-2 text-sm font-bold text-secondary-900">
                      <CreditCardIcon className="h-4 w-4 text-primary-600" />
                      Credit Controls
                    </h3>

                    <div className="mt-4 grid gap-3">
                      <div>
                        <label className="mb-1 block text-xs font-bold uppercase tracking-[0.16em] text-secondary-500">
                          Credit Limit
                        </label>
                        <input
                          type="number"
                          min="1"
                          step="0.01"
                          value={draft.creditLimit}
                          onFocus={() => updateDraft(account)}
                          onChange={(event) => updateDraft(account, { creditLimit: event.target.value })}
                          className="w-full rounded-xl border border-secondary-200 bg-white px-3 py-2 text-sm focus:border-primary-500 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-bold uppercase tracking-[0.16em] text-secondary-500">
                          Owner Note
                        </label>
                        <textarea
                          rows="3"
                          value={draft.notes}
                          onFocus={() => updateDraft(account)}
                          onChange={(event) => updateDraft(account, { notes: event.target.value })}
                          className="w-full rounded-xl border border-secondary-200 bg-white px-3 py-2 text-sm focus:border-primary-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-3">
                      {account.status !== CREDIT_ACCOUNT_STATUS.APPROVED && (
                        <button
                          type="button"
                          onClick={() => handleApprove(account)}
                          disabled={processingId === account._id}
                          className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                        >
                          {account.status === CREDIT_ACCOUNT_STATUS.SUSPENDED ? 'Reactivate' : 'Approve'}
                        </button>
                      )}

                      {account.status === CREDIT_ACCOUNT_STATUS.REQUESTED && (
                        <button
                          type="button"
                          onClick={() => handleReasonAction(account, 'reject')}
                          disabled={processingId === account._id}
                          className="rounded-xl border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 disabled:opacity-50"
                        >
                          Reject
                        </button>
                      )}

                      {account.status === CREDIT_ACCOUNT_STATUS.APPROVED && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleUpdate(account)}
                            disabled={processingId === account._id}
                            className="rounded-xl border border-primary-200 px-4 py-2 text-sm font-semibold text-primary-700 disabled:opacity-50"
                          >
                            Save Changes
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReasonAction(account, 'suspend')}
                            disabled={processingId === account._id}
                            className="rounded-xl border border-amber-200 px-4 py-2 text-sm font-semibold text-amber-700 disabled:opacity-50"
                          >
                            Suspend
                          </button>
                        </>
                      )}

                      <Link
                        to={`/dashboard/shop/${shopId}/orders`}
                        className="rounded-xl border border-secondary-200 px-4 py-2 text-sm font-semibold text-secondary-700"
                      >
                        View Orders
                      </Link>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ShopCreditAccounts;

