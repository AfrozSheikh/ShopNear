import { computeDeliveryCharge } from '../../utils/deliveryCharge';
import { formatCurrency } from '../../utils/helpers';

const labelClass = 'block text-xs font-extrabold text-secondary-500 uppercase tracking-widest mb-2';
const errorClass = 'mt-1.5 text-xs font-bold text-red-600';

// The shop form only asks for a per-km rate, so these pricing fields are fixed:
// no base charge, and the per-km rate applies from the first km.
export const SIMPLE_DELIVERY_PRICING = { deliveryCharge: 0, deliveryBaseDistance: 0 };

const Field = ({ name, label, hint, placeholder, register, errors, rules }) => (
  <div>
    <label htmlFor={name} className={labelClass}>
      {label} <span className="text-red-500">*</span>
    </label>
    <input
      id={name}
      type="number"
      min="0"
      step="1"
      {...register(name, {
        required: 'This field is required',
        min: { value: 1, message: 'Must be at least ₹1' },
        ...rules,
      })}
      className={`input-field bg-white font-bold ${errors[name] ? 'border-red-500 ring-1 ring-red-500' : ''}`}
      placeholder={placeholder}
    />
    {errors[name] && <p className={errorClass}>{errors[name].message}</p>}
    {hint && <p className="mt-1.5 text-xs text-secondary-500">{hint}</p>}
  </div>
);

// What a customer at a few sample distances would pay, up to the delivery radius.
const sampleDistances = (radius) => {
  const max = Number(radius) > 0 ? Number(radius) : 5;
  return [...new Set([1, 3, 5, 10, max].filter((km) => km <= max))];
};

// Delivery pricing inputs for the shop create/edit forms (react-hook-form).
const DeliveryPricingFields = ({ register, errors, watch }) => {
  const shop = {
    ...SIMPLE_DELIVERY_PRICING,
    deliveryChargePerKm: watch('deliveryChargePerKm'),
    maxDeliveryCharge: watch('maxDeliveryCharge'),
    freeDeliveryAbove: watch('freeDeliveryAbove'),
  };
  const radius = watch('deliveryRadius');
  const ready = Number(shop.deliveryChargePerKm) > 0;
  const freeAbove = Number(shop.freeDeliveryAbove) || 0;

  return (
    <div className="mt-4 sm:mt-6 border-t border-secondary-200 pt-4 sm:pt-6">
      <p className="text-sm font-extrabold text-secondary-900">Delivery charge</p>
      <p className="text-xs text-secondary-500 mt-1 mb-4">
        Customers pay a fixed amount for every km between your shop and their address.
      </p>

      <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-6">
        <Field name="deliveryChargePerKm" label="Charge per km (₹)" placeholder="e.g. 10" register={register} errors={errors}
          hint="e.g. ₹10 per km: a 3 km delivery costs ₹30." />
        <Field name="maxDeliveryCharge" label="Maximum charge (₹)" placeholder="e.g. 60" register={register} errors={errors}
          hint="A delivery never costs more than this."
          rules={{ validate: (v) => !ready || Number(v) >= Number(shop.deliveryChargePerKm) || 'Must be at least the charge per km' }} />
        <Field name="freeDeliveryAbove" label="Free delivery above (₹)" placeholder="e.g. 499" register={register} errors={errors}
          hint="Orders worth at least this get free delivery." />
      </div>

      {ready && (
        <div className="mt-4 rounded-xl border border-emerald-100 bg-white px-4 py-3">
          <p className="text-xs font-bold text-secondary-700 mb-2">What customers pay</p>
          <div className="flex flex-wrap gap-2">
            {sampleDistances(radius).map((km) => {
              const { charge } = computeDeliveryCharge(shop, { distanceKm: km });
              return (
                <span key={km} className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                  {km} km: {charge > 0 ? formatCurrency(charge) : 'Free'}
                </span>
              );
            })}
          </div>
          {freeAbove > 0 && (
            <p className="mt-2 text-xs text-secondary-500">Free at any distance for orders of {formatCurrency(freeAbove)} or more.</p>
          )}
        </div>
      )}
    </div>
  );
};

export default DeliveryPricingFields;
