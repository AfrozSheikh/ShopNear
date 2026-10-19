import { computeDeliveryCharge } from '../../utils/deliveryCharge';
import { formatCurrency } from '../../utils/helpers';

const labelClass = 'block text-xs font-extrabold text-secondary-500 uppercase tracking-widest mb-2';
const errorClass = 'mt-1.5 text-xs font-bold text-red-600';

const Field = ({ name, label, hint, step = '1', placeholder, register, errors, rules }) => (
  <div>
    <label htmlFor={name} className={labelClass}>{label}</label>
    <input
      id={name}
      type="number"
      min="0"
      step={step}
      {...register(name, { min: { value: 0, message: 'Cannot be negative' }, ...rules })}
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
    deliveryCharge: watch('deliveryCharge'),
    deliveryBaseDistance: watch('deliveryBaseDistance'),
    deliveryChargePerKm: watch('deliveryChargePerKm'),
    maxDeliveryCharge: watch('maxDeliveryCharge'),
    freeDeliveryAbove: watch('freeDeliveryAbove'),
  };
  const radius = watch('deliveryRadius');
  const perKm = Number(shop.deliveryChargePerKm) > 0;
  const freeAbove = Number(shop.freeDeliveryAbove) || 0;

  return (
    <div className="mt-4 sm:mt-6 border-t border-secondary-200 pt-4 sm:pt-6">
      <p className="text-sm font-extrabold text-secondary-900">Delivery charge</p>
      <p className="text-xs text-secondary-500 mt-1 mb-4">
        Charge more for customers who are farther away. Leave &quot;extra per km&quot; at 0 for one flat charge everywhere.
      </p>

      <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-6">
        <Field name="deliveryCharge" label="Base charge (₹)" placeholder="e.g. 20" register={register} errors={errors}
          hint={perKm ? 'Covers the first few km below.' : 'Charged on every delivery order.'} />
        <Field name="deliveryBaseDistance" label="Base covers first (km)" step="0.5" placeholder="e.g. 2" register={register} errors={errors}
          rules={{ max: { value: 25, message: 'Cannot exceed 25 km' } }} />
        <Field name="deliveryChargePerKm" label="Extra per km (₹)" placeholder="0 = flat charge" register={register} errors={errors}
          hint="Added for every started km beyond the base distance." />
        <Field name="maxDeliveryCharge" label="Maximum charge (₹)" placeholder="No limit" register={register} errors={errors}
          hint="Optional. A delivery never costs more than this." />
        <Field name="freeDeliveryAbove" label="Free delivery above (₹)" placeholder="Never free" register={register} errors={errors}
          hint="Optional. Orders worth at least this get free delivery." />
      </div>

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
    </div>
  );
};

export default DeliveryPricingFields;
