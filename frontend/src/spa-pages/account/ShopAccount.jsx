import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import {
  BanknotesIcon,
  BuildingLibraryIcon,
  DocumentArrowUpIcon,
  ArrowPathIcon,
  CheckBadgeIcon,
  ExclamationTriangleIcon,
  ClockIcon,
  ShieldCheckIcon,
} from '@heroicons/react/24/outline';
import { accountApi } from '../../api/account';
import { shopsApi } from '../../api/shops';
import { Skeleton, SkeletonScreen, FormSkeleton } from '../../components/ui/Skeleton';
import { formatCurrency, formatDate, parseError } from '../../utils/helpers';

// Razorpay business types (matches their /v2/accounts `business_type` enum).
const BUSINESS_TYPES = [
  { value: 'individual', label: 'Individual' },
  { value: 'proprietorship', label: 'Proprietorship' },
  { value: 'partnership', label: 'Partnership' },
  { value: 'private_limited', label: 'Private Limited' },
  { value: 'public_limited', label: 'Public Limited' },
  { value: 'llp', label: 'LLP' },
  { value: 'trust', label: 'Trust' },
  { value: 'society', label: 'Society' },
  { value: 'ngo', label: 'NGO' },
  { value: 'not_yet_registered', label: 'Not yet registered' },
  { value: 'huf', label: 'HUF' },
];

// PAN 4th-letter requirement per business type (P=individual, F=firm, C=company…)
const PAN_LETTER_BY_TYPE = {
  individual: 'P',
  proprietorship: 'P',
  not_yet_registered: 'P',
  partnership: 'F',
  llp: 'F',
  private_limited: 'C',
  public_limited: 'C',
  trust: 'T',
  society: 'A',
  ngo: 'A',
  huf: 'H',
};
const PAN_LETTER_MEANING = { P: 'individual', F: 'firm/partnership', C: 'company', T: 'trust', A: 'association', H: 'HUF' };

// Exact Razorpay document_type values. The server decides which endpoint each goes
// to. Address proof (Aadhaar / Voter ID / Passport) needs BOTH front and back.
const DOCUMENT_TYPES = [
  { value: 'personal_pan', label: 'Owner PAN card' },
  { value: 'aadhar_front', label: 'Aadhaar (front)' },
  { value: 'aadhar_back', label: 'Aadhaar (back)' },
  { value: 'cancelled_cheque', label: 'Cancelled cheque' },
  { value: 'shop_establishment_certificate', label: 'Shop establishment certificate' },
  { value: 'gst_certificate', label: 'GST certificate' },
  { value: 'msme_certificate', label: 'MSME / Udyam certificate' },
  { value: 'business_proof_url', label: 'Other business proof' },
  { value: 'business_pan_url', label: 'Business PAN card' },
  { value: 'voter_id_front', label: 'Voter ID (front)' },
  { value: 'voter_id_back', label: 'Voter ID (back)' },
  { value: 'passport_front', label: 'Passport (front)' },
  { value: 'passport_back', label: 'Passport (back)' },
];

// activationStatus -> how we present it
const STATUS_META = {
  not_onboarded: { label: 'Not set up', tone: 'slate', icon: ClockIcon, blurb: 'Set up direct payouts so customer payments land in your bank account.' },
  created: { label: 'Details needed', tone: 'amber', icon: ExclamationTriangleIcon, blurb: 'Account created. Add your bank details to continue.' },
  requested: { label: 'Submitted', tone: 'blue', icon: ClockIcon, blurb: 'Submitted to Razorpay. Verification is in progress.' },
  under_review: { label: 'Under review', tone: 'blue', icon: ClockIcon, blurb: 'Razorpay is reviewing your details. This can take a little while.' },
  needs_clarification: { label: 'Action needed', tone: 'amber', icon: ExclamationTriangleIcon, blurb: 'Razorpay needs a few corrections before activating payouts.' },
  activated: { label: 'Active', tone: 'green', icon: CheckBadgeIcon, blurb: 'Direct payouts are active. Payments settle to your bank account.' },
  suspended: { label: 'Suspended', tone: 'red', icon: ExclamationTriangleIcon, blurb: 'Payouts are suspended. Contact support for help.' },
  rejected: { label: 'Rejected', tone: 'red', icon: ExclamationTriangleIcon, blurb: 'Onboarding was rejected. Review the details and try again.' },
};

const TONE_CLASSES = {
  slate: 'bg-secondary-100 text-secondary-700',
  amber: 'bg-amber-100 text-amber-700',
  blue: 'bg-blue-100 text-blue-700',
  green: 'bg-emerald-100 text-emerald-700',
  red: 'bg-rose-100 text-rose-700',
};

const Card = ({ children, className = '' }) => (
  <div className={`rounded-2xl border border-secondary-200 bg-white p-5 sm:p-6 shadow-sm ${className}`}>
    {children}
  </div>
);

const ShopAccountSkeleton = () => (
  <SkeletonScreen label="Loading account">
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Skeleton rounded="rounded-2xl" className="h-11 w-11" />
          <div className="space-y-1.5">
            <Skeleton className="h-5 w-44 sm:h-6" />
            <Skeleton className="h-3.5 w-28" />
          </div>
        </div>
        <Skeleton rounded="rounded-xl" className="h-9 w-36" />
      </div>
      <Card>
        <div className="flex items-start gap-4">
          <Skeleton rounded="rounded-xl" className="h-11 w-11 shrink-0" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton rounded="rounded-full" className="h-5 w-24" />
            <Skeleton className="h-3.5 w-full max-w-md" />
            <Skeleton className="h-3 w-32" />
          </div>
        </div>
      </Card>
      <Card>
        <div className="mb-5 flex items-center gap-2">
          <Skeleton rounded="rounded-full" className="h-5 w-5" />
          <Skeleton className="h-4 w-44" />
        </div>
        <FormSkeleton sections={1} fields={6} columns={2} />
      </Card>
    </div>
  </SkeletonScreen>
);

const Field = ({ label, children, hint }) => (
  <label className="block">
    <span className="mb-1 block text-sm font-medium text-secondary-700">{label}</span>
    {children}
    {hint && <span className="mt-1 block text-xs text-secondary-400">{hint}</span>}
  </label>
);

const inputClass =
  'w-full rounded-xl border border-secondary-300 px-3.5 py-2.5 text-sm text-secondary-900 outline-none transition focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20';

const ShopAccount = () => {
  const { shopId } = useParams();
  const [account, setAccount] = useState(null);
  const [shopName, setShopName] = useState('Your Shop');
  const [shop, setShop] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [onboardForm, setOnboardForm] = useState({
    legalBusinessName: '',
    businessType: 'proprietorship',
    contactName: '',
    email: '',
    phone: '',
    pan: '',
    ownerPan: '',
    gst: '',
    street1: '',
    street2: '',
    city: '',
    state: '',
    postalCode: '',
  });
  const [onboarding, setOnboarding] = useState(false);

  const [bankForm, setBankForm] = useState({ accountNumber: '', ifsc: '', beneficiaryName: '' });
  const [savingBank, setSavingBank] = useState(false);

  const [docType, setDocType] = useState(DOCUMENT_TYPES[0].value);
  const [docFile, setDocFile] = useState(null);
  const [uploadingDoc, setUploadingDoc] = useState(false);

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shopId]);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [acc, shopRes] = await Promise.all([
        accountApi.getAccount(shopId),
        shopsApi.getShopById(shopId).catch(() => null),
      ]);
      const accountData = acc.data.account;
      setAccount(accountData);
      const shopData = shopRes?.data?.shop;
      if (shopData) {
        setShop(shopData);
        setShopName(shopData.name || 'Your Shop');
        // Prefill onboarding form from the shop where possible
        setOnboardForm((f) => ({
          ...f,
          legalBusinessName: f.legalBusinessName || shopData.name || '',
          email: f.email || shopData.email || '',
          phone: f.phone || shopData.contactNumber || '',
          street1: f.street1 || shopData.address?.street || '',
          city: f.city || shopData.address?.city || '',
          state: f.state || shopData.address?.state || '',
          postalCode: f.postalCode || shopData.address?.pincode || '',
        }));
      }
      if (accountData?.hasAccount) {
        loadTransactions();
      }
    } catch (error) {
      toast.error(parseError(error) || 'Failed to load account');
    } finally {
      setLoading(false);
    }
  };

  const loadTransactions = async () => {
    try {
      const res = await accountApi.getTransactions(shopId);
      setTransactions(res.data.transactions || []);
    } catch {
      /* non-fatal */
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const res = await accountApi.refresh(shopId);
      setAccount(res.data.account);
      toast.success('Status updated');
    } catch (error) {
      toast.error(parseError(error) || 'Could not refresh status');
    } finally {
      setRefreshing(false);
    }
  };

  const handleOnboard = async (e) => {
    e.preventDefault();
    setOnboarding(true);
    try {
      const res = await accountApi.onboard(shopId, onboardForm);
      setAccount(res.data.account);
      toast.success('Onboarding started. Add your bank details next.');
    } catch (error) {
      toast.error(parseError(error) || 'Could not start onboarding');
    } finally {
      setOnboarding(false);
    }
  };

  const handleSaveBank = async (e) => {
    e.preventDefault();
    setSavingBank(true);
    try {
      const res = await accountApi.updateBank(shopId, bankForm);
      setAccount(res.data.account);
      setBankForm({ accountNumber: '', ifsc: '', beneficiaryName: '' });
      toast.success('Bank account submitted for verification');
    } catch (error) {
      toast.error(parseError(error) || 'Could not save bank account');
    } finally {
      setSavingBank(false);
    }
  };

  const handleUploadDoc = async (e) => {
    e.preventDefault();
    if (!docFile) {
      toast.error('Choose a file to upload');
      return;
    }
    const formData = new FormData();
    formData.append('document', docFile);
    formData.append('documentType', docType);

    setUploadingDoc(true);
    try {
      const res = await accountApi.uploadDocument(shopId, formData);
      setAccount(res.data.account);
      setDocFile(null);
      e.target.reset?.();
      toast.success('Document uploaded');
    } catch (error) {
      toast.error(parseError(error) || 'Could not upload document');
    } finally {
      setUploadingDoc(false);
    }
  };

  if (loading) return <ShopAccountSkeleton />;

  const status = account?.activationStatus || 'not_onboarded';
  const meta = STATUS_META[status] || STATUS_META.not_onboarded;
  const StatusIcon = meta.icon;
  const isActive = account?.isActive;
  const requirements = account?.requirements || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-500 to-primary-700 shadow-lg shadow-primary-500/25">
            <BanknotesIcon className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-secondary-900 sm:text-xl">Account &amp; Payouts</h1>
            <p className="text-sm text-secondary-400">{shopName}</p>
          </div>
        </div>
        {account?.hasAccount && (
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-xl border border-secondary-200 px-3.5 py-2 text-sm font-semibold text-secondary-700 transition hover:bg-secondary-50 disabled:opacity-60"
          >
            <ArrowPathIcon className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh status
          </button>
        )}
      </div>

      {/* Status banner */}
      <Card>
        <div className="flex items-start gap-4">
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${TONE_CLASSES[meta.tone]}`}>
            <StatusIcon className="h-6 w-6" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${TONE_CLASSES[meta.tone]}`}>
                {meta.label}
              </span>
              {account?.commissionPercent > 0 && (
                <span className="text-xs text-secondary-400">
                  Platform fee: {account.commissionPercent}%
                </span>
              )}
            </div>
            <p className="mt-2 text-sm text-secondary-600">{meta.blurb}</p>
            {account?.lastSyncedAt && (
              <p className="mt-1 text-xs text-secondary-400">
                Last checked {formatDate(account.lastSyncedAt)}
              </p>
            )}
          </div>
        </div>

        {/* Requirements to resolve */}
        {status === 'needs_clarification' && requirements.length > 0 && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p className="mb-2 text-sm font-semibold text-amber-800">Razorpay needs the following:</p>
            <ul className="space-y-1.5">
              {requirements.map((req, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-amber-700">
                  <ExclamationTriangleIcon className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    {req.field_reference || req.field || 'Requirement'}
                    {req.reason_code ? ` — ${req.reason_code}` : ''}
                    {req.resolution_url && (
                      <>
                        {' '}
                        <a href={req.resolution_url} target="_blank" rel="noreferrer" className="font-semibold underline">
                          resolve
                        </a>
                      </>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>

      {/* Step 1: Business onboarding — before an account exists, or to resume a setup
          whose owner / payout step didn't complete */}
      {(!account?.hasAccount || account?.needsSetupResume) && (
        <Card>
          <div className="mb-4 flex items-center gap-2">
            <ShieldCheckIcon className="h-5 w-5 text-primary-600" />
            <h2 className="text-base font-bold text-secondary-900">Business details (KYC)</h2>
          </div>
          {account?.needsSetupResume ? (
            <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              <p className="font-semibold">Your setup is incomplete.</p>
              <p className="mt-1">
                Your Razorpay account was created, but a later step didn't finish. Re-enter your
                details below and submit to complete it.
              </p>
              {account.setupError && <p className="mt-2 text-amber-700">Reason: {account.setupError}</p>}
            </div>
          ) : (
            <p className="mb-5 text-sm text-secondary-500">
              These are sent to Razorpay to create your linked account. Payments then settle directly
              to your bank.
            </p>
          )}
          <form onSubmit={handleOnboard} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Legal business name">
              <input
                className={inputClass}
                value={onboardForm.legalBusinessName}
                onChange={(e) => setOnboardForm({ ...onboardForm, legalBusinessName: e.target.value })}
                required
              />
            </Field>
            <Field label="Business type">
              <select
                className={inputClass}
                value={onboardForm.businessType}
                onChange={(e) => setOnboardForm({ ...onboardForm, businessType: e.target.value })}
              >
                {BUSINESS_TYPES.map((b) => (
                  <option key={b.value} value={b.value}>
                    {b.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Contact / owner name" hint="Letters, digits and spaces only — no dots or symbols (min 4 characters)">
              <input
                className={inputClass}
                value={onboardForm.contactName}
                onChange={(e) =>
                  setOnboardForm({
                    ...onboardForm,
                    contactName: e.target.value.replace(/[^a-zA-Z0-9 ]/g, ''),
                  })
                }
                minLength={4}
                required
              />
            </Field>
            <Field label="Email">
              <input
                type="email"
                className={inputClass}
                value={onboardForm.email}
                onChange={(e) => setOnboardForm({ ...onboardForm, email: e.target.value })}
                required
              />
            </Field>
            <Field label="Phone" hint="10-digit mobile number">
              <input
                className={inputClass}
                value={onboardForm.phone}
                onChange={(e) => setOnboardForm({ ...onboardForm, phone: e.target.value })}
                required
              />
            </Field>
            <Field
              label={
                ['individual', 'proprietorship', 'not_yet_registered'].includes(onboardForm.businessType)
                  ? 'PAN (your personal PAN)'
                  : 'Business PAN'
              }
              hint={(() => {
                const needed = PAN_LETTER_BY_TYPE[onboardForm.businessType];
                const entered = onboardForm.pan?.[3];
                if (needed && entered && entered !== needed) {
                  return `⚠ 4th letter should be "${needed}" for ${onboardForm.businessType} — yours is "${entered}" (${PAN_LETTER_MEANING[entered] || 'unknown'} PAN).`;
                }
                return needed
                  ? `4th letter must be "${needed}" (${PAN_LETTER_MEANING[needed]}) for this business type. e.g. AAAAA0000A`
                  : 'e.g. AAAAA0000A';
              })()}
            >
              <input
                className={`${inputClass} uppercase`}
                value={onboardForm.pan}
                onChange={(e) =>
                  setOnboardForm({ ...onboardForm, pan: e.target.value.toUpperCase().slice(0, 10) })
                }
                maxLength={10}
                required
              />
            </Field>
            {/* Registered entities: the primary PAN is the business PAN, so the
                owner's personal PAN (4th letter P) is captured separately. */}
            {!['individual', 'proprietorship', 'not_yet_registered'].includes(onboardForm.businessType) && (
              <Field label="Owner's personal PAN" hint="Personal PAN of a partner/director (4th letter P)">
                <input
                  className={`${inputClass} uppercase`}
                  value={onboardForm.ownerPan}
                  onChange={(e) =>
                    setOnboardForm({ ...onboardForm, ownerPan: e.target.value.toUpperCase().slice(0, 10) })
                  }
                  maxLength={10}
                />
              </Field>
            )}
            <Field label="GST number (optional)">
              <input
                className={`${inputClass} uppercase`}
                value={onboardForm.gst}
                onChange={(e) => setOnboardForm({ ...onboardForm, gst: e.target.value.toUpperCase() })}
              />
            </Field>

            <div className="sm:col-span-2 mt-1 border-t border-secondary-100 pt-4">
              <h3 className="text-sm font-bold text-secondary-800">Registered business address</h3>
            </div>
            <Field label="Address line 1">
              <input
                className={inputClass}
                value={onboardForm.street1}
                onChange={(e) => setOnboardForm({ ...onboardForm, street1: e.target.value })}
                maxLength={100}
                required
              />
            </Field>
            <Field label="Address line 2" hint="Area / locality / landmark">
              <input
                className={inputClass}
                value={onboardForm.street2}
                onChange={(e) => setOnboardForm({ ...onboardForm, street2: e.target.value })}
                maxLength={100}
              />
            </Field>
            <Field label="City">
              <input
                className={inputClass}
                value={onboardForm.city}
                onChange={(e) => setOnboardForm({ ...onboardForm, city: e.target.value })}
                required
              />
            </Field>
            <Field label="State">
              <input
                className={inputClass}
                value={onboardForm.state}
                onChange={(e) => setOnboardForm({ ...onboardForm, state: e.target.value })}
                required
              />
            </Field>
            <Field label="PIN code" hint="6 digits">
              <input
                className={inputClass}
                value={onboardForm.postalCode}
                onChange={(e) =>
                  setOnboardForm({ ...onboardForm, postalCode: e.target.value.replace(/\D/g, '').slice(0, 6) })
                }
                required
              />
            </Field>

            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={onboarding}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary-500 to-primary-700 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary-500/25 transition hover:shadow-primary-500/40 disabled:opacity-60"
              >
                {onboarding ? 'Submitting…' : account?.needsSetupResume ? 'Resume setup' : 'Start onboarding'}
              </button>
            </div>
          </form>
        </Card>
      )}

      {/* Step 2: Bank account (needs the payout product to exist) */}
      {account?.hasAccount && account?.hasProduct && (
        <Card>
          <div className="mb-4 flex items-center gap-2">
            <BuildingLibraryIcon className="h-5 w-5 text-primary-600" />
            <h2 className="text-base font-bold text-secondary-900">Settlement bank account</h2>
          </div>

          {account.hasBankAccount && account.bankAccount && (
            <div className="mb-5 flex flex-wrap items-center gap-x-6 gap-y-1 rounded-xl bg-secondary-50 p-4 text-sm">
              <div>
                <span className="text-secondary-400">Account</span>
                <p className="font-semibold text-secondary-900">•••• {account.bankAccount.last4}</p>
              </div>
              <div>
                <span className="text-secondary-400">IFSC</span>
                <p className="font-semibold text-secondary-900">{account.bankAccount.ifsc}</p>
              </div>
              <div>
                <span className="text-secondary-400">Beneficiary</span>
                <p className="font-semibold text-secondary-900">{account.bankAccount.beneficiaryName}</p>
              </div>
            </div>
          )}

          <p className="mb-4 text-sm text-secondary-500">
            {account.hasBankAccount
              ? 'Update the bank account where your payouts are settled.'
              : 'Add the bank account where your payouts should be settled.'}
          </p>
          <form onSubmit={handleSaveBank} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Account number">
              <input
                className={inputClass}
                value={bankForm.accountNumber}
                onChange={(e) => setBankForm({ ...bankForm, accountNumber: e.target.value.replace(/\D/g, '') })}
                required
              />
            </Field>
            <Field label="IFSC code">
              <input
                className={`${inputClass} uppercase`}
                value={bankForm.ifsc}
                onChange={(e) => setBankForm({ ...bankForm, ifsc: e.target.value.toUpperCase() })}
                required
              />
            </Field>
            <Field label="Beneficiary name" hint="As per bank records">
              <input
                className={inputClass}
                value={bankForm.beneficiaryName}
                onChange={(e) => setBankForm({ ...bankForm, beneficiaryName: e.target.value })}
                required
              />
            </Field>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={savingBank}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary-500 to-primary-700 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary-500/25 transition hover:shadow-primary-500/40 disabled:opacity-60"
              >
                {savingBank ? 'Saving…' : account.hasBankAccount ? 'Update bank account' : 'Save bank account'}
              </button>
            </div>
          </form>
        </Card>
      )}

      {/* Step 3: Documents (once an account exists) */}
      {account?.hasAccount && (
        <Card>
          <div className="mb-4 flex items-center gap-2">
            <DocumentArrowUpIcon className="h-5 w-5 text-primary-600" />
            <h2 className="text-base font-bold text-secondary-900">KYC documents</h2>
          </div>

          {account.documents?.length > 0 && (
            <ul className="mb-5 space-y-2">
              {account.documents.map((doc, i) => {
                const label = DOCUMENT_TYPES.find((d) => d.value === doc.type)?.label || doc.type;
                return (
                  <li
                    key={i}
                    className="flex items-center justify-between rounded-xl bg-secondary-50 px-4 py-2.5 text-sm"
                  >
                    <span className="flex items-center gap-2 font-medium text-secondary-800">
                      <CheckBadgeIcon className="h-4 w-4 text-emerald-500" />
                      {label}
                      <span className="text-secondary-400">— {doc.fileName}</span>
                    </span>
                    <span className="text-xs text-secondary-400">{formatDate(doc.uploadedAt)}</span>
                  </li>
                );
              })}
            </ul>
          )}

          <form onSubmit={handleUploadDoc} className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field label="Document type">
              <select className={inputClass} value={docType} onChange={(e) => setDocType(e.target.value)}>
                {DOCUMENT_TYPES.map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="File" hint="Image or PDF, up to 5MB">
              <input
                type="file"
                accept="image/*,application/pdf"
                onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                className="block w-full text-sm text-secondary-600 file:mr-3 file:rounded-lg file:border-0 file:bg-primary-50 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-primary-700 hover:file:bg-primary-100"
              />
            </Field>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={uploadingDoc}
                className="inline-flex items-center gap-2 rounded-xl border border-secondary-200 px-5 py-2.5 text-sm font-semibold text-secondary-700 transition hover:bg-secondary-50 disabled:opacity-60"
              >
                {uploadingDoc ? 'Uploading…' : 'Upload'}
              </button>
            </div>
          </form>
        </Card>
      )}

      {/* Transactions / settlements */}
      {account?.hasAccount && (
        <Card>
          <div className="mb-4 flex items-center gap-2">
            <BanknotesIcon className="h-5 w-5 text-primary-600" />
            <h2 className="text-base font-bold text-secondary-900">Payouts &amp; transactions</h2>
          </div>

          {transactions.length === 0 ? (
            <p className="py-8 text-center text-sm text-secondary-400">
              {isActive
                ? 'No routed payments yet. They will appear here once customers pay online.'
                : 'Transactions appear here once payouts are active and customers start paying.'}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead>
                  <tr className="border-b border-secondary-200 text-xs uppercase tracking-wide text-secondary-400">
                    <th className="pb-2 pr-4 font-semibold">Order</th>
                    <th className="pb-2 pr-4 font-semibold">Amount</th>
                    <th className="pb-2 pr-4 font-semibold">To you</th>
                    <th className="pb-2 pr-4 font-semibold">Payout</th>
                    <th className="pb-2 font-semibold">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((t) => (
                    <tr key={t.paymentNumber} className="border-b border-secondary-100 last:border-0">
                      <td className="py-3 pr-4 font-medium text-secondary-800">
                        {t.orderNumber || t.paymentNumber}
                      </td>
                      <td className="py-3 pr-4 text-secondary-700">{formatCurrency(t.amount)}</td>
                      <td className="py-3 pr-4 text-secondary-700">
                        {t.transferredAmount != null ? formatCurrency(t.transferredAmount) : '—'}
                      </td>
                      <td className="py-3 pr-4">
                        <TransferBadge status={t.transferStatus} />
                      </td>
                      <td className="py-3 text-secondary-500">{formatDate(t.date)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}
    </div>
  );
};

const TransferBadge = ({ status }) => {
  const map = {
    held: { label: 'On hold', cls: 'bg-amber-100 text-amber-700' },
    released: { label: 'Settled', cls: 'bg-emerald-100 text-emerald-700' },
    reversed: { label: 'Reversed', cls: 'bg-rose-100 text-rose-700' },
    pending: { label: 'Pending', cls: 'bg-secondary-100 text-secondary-600' },
    failed: { label: 'Failed', cls: 'bg-rose-100 text-rose-700' },
  };
  const s = map[status] || map.pending;
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.cls}`}>
      {s.label}
    </span>
  );
};

export default ShopAccount;
