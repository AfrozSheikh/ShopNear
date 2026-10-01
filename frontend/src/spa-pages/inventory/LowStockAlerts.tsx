// @ts-nocheck
import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowPathIcon,
  ExclamationTriangleIcon,
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { shopInventoryV2Api } from '../../api/shopInventoryV2';
import { shopsApi } from '../../api/shops';
import { formatCurrency } from '../../utils/helpers';
import SmartImage from '../../components/ui/SmartImage';
import {
  formatAttributes,
  getCatalogItemImage,
  getCatalogItemName,
  getCatalogItemUnitLabel,
  getInventoryDisplayPrice,
} from '../../utils/catalogInventory';

const LowStockAlerts = () => {
  const { shopId } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [shop, setShop] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    outOfStock: 0,
    lowStock: 0,
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [shopResponse, alertsResponse] = await Promise.all([
        shopsApi.getShopById(shopId),
        shopInventoryV2Api.getLowStockAlerts(shopId),
      ]);

      const nextAlerts = alertsResponse.data.alerts || [];
      const nextStats = nextAlerts.reduce(
        (acc, item) => {
          acc.total += 1;
          if ((item.stock?.availableQuantity || 0) <= 0) {
            acc.outOfStock += 1;
          } else {
            acc.lowStock += 1;
          }
          return acc;
        },
        { total: 0, outOfStock: 0, lowStock: 0 }
      );

      setShop(shopResponse.data.shop);
      setAlerts(nextAlerts);
      setStats(nextStats);
    } catch (error) {
      toast.error('Failed to load low stock alerts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [shopId]);

  if (loading) {
    return (
      <div className="space-y-4 sm:space-y-6">
        <div className="animate-pulse space-y-4 sm:space-y-6">
          <div className="h-8 w-64 rounded bg-secondary-200" />
          <div className="grid gap-4 md:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div key={item} className="h-28 rounded-2xl bg-secondary-200" />
            ))}
          </div>
          <div className="space-y-4">
            {[1, 2, 3].map((item) => (
              <div key={item} className="h-40 rounded-2xl bg-secondary-200" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 sm:space-y-8 pb-10">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-bold text-secondary-900 sm:text-2xl">
            Low Stock
          </h1>
          {shop?.name && (
            <p className="truncate text-xs text-secondary-500">{shop.name}</p>
          )}
        </div>
        <button
          type="button"
          onClick={fetchData}
          className="inline-flex items-center justify-center rounded-xl border border-secondary-200 bg-white px-4 py-2.5 text-sm font-semibold text-secondary-700 transition-colors hover:bg-secondary-50"
        >
          <ArrowPathIcon className="mr-2 h-4 w-4" />
          Refresh
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-secondary-100 bg-white p-4 sm:p-6 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-secondary-500">
            Total Alerts
          </p>
          <p className="mt-3 text-2xl sm:text-3xl font-extrabold text-secondary-900">
            {stats.total}
          </p>
        </div>
        <div className="rounded-2xl border border-amber-100 bg-amber-50 p-4 sm:p-6 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-600">
            Low Stock
          </p>
          <p className="mt-3 text-2xl sm:text-3xl font-extrabold text-amber-800">
            {stats.lowStock}
          </p>
        </div>
        <div className="rounded-2xl border border-red-100 bg-red-50 p-4 sm:p-6 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-red-600">
            Out of Stock
          </p>
          <p className="mt-3 text-2xl sm:text-3xl font-extrabold text-red-800">
            {stats.outOfStock}
          </p>
        </div>
      </div>

      {alerts.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-secondary-200 bg-white p-14 text-center shadow-sm"
        >
          <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100">
            <ExclamationTriangleIcon className="h-10 w-10 text-emerald-600" />
          </div>
          <h3 className="text-2xl font-bold text-secondary-900">
            No low stock alerts
          </h3>
          <p className="mt-3 text-sm text-secondary-500">
            Every inventory item is currently above its alert threshold.
          </p>
        </motion.div>
      ) : (
        <div className="space-y-4">
          {alerts.map((item, index) => {
            const availableQuantity = item.stock?.availableQuantity || 0;
            const isOutOfStock = availableQuantity <= 0;

            return (
              <motion.div
                key={item._id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.04 }}
                className={`rounded-2xl border bg-white p-3.5 sm:p-5 shadow-sm ${
                  isOutOfStock ? 'border-red-200' : 'border-amber-200'
                }`}
              >
                <div className="grid gap-5 xl:grid-cols-[1.6fr_0.8fr_0.8fr_auto] xl:items-center">
                  <div className="flex gap-4">
                    <SmartImage
                      src={getCatalogItemImage(item.masterProduct, item.productVariant)}
                      alt={getCatalogItemName(item.masterProduct, item.productVariant)}
                      className="h-20 w-20 rounded-2xl border border-secondary-100"
                      backdrop={false}
                    />
                    <div>
                      <h3 className="text-lg font-bold text-secondary-900">
                        {getCatalogItemName(item.masterProduct, item.productVariant)}
                      </h3>
                      <p className="mt-1 text-sm text-secondary-500">
                        {[getCatalogItemUnitLabel(item.masterProduct, item.productVariant)]
                          .filter(Boolean)
                          .join(' • ')}
                      </p>
                      {[
                        formatAttributes(item.masterProduct?.attributes),
                        formatAttributes(item.productVariant?.attributes),
                      ].filter(Boolean).length > 0 && (
                        <p className="mt-1 line-clamp-1 text-xs text-secondary-400">
                          {[
                            formatAttributes(item.masterProduct?.attributes),
                            formatAttributes(item.productVariant?.attributes),
                          ]
                            .filter(Boolean)
                            .join(' / ')}
                        </p>
                      )}
                      <p className="mt-1 text-sm text-secondary-500">
                        {formatCurrency(getInventoryDisplayPrice(item))}
                      </p>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-secondary-500">
                      Available
                    </p>
                    <p
                      className={`mt-2 text-2xl sm:text-3xl font-extrabold ${
                        isOutOfStock ? 'text-red-700' : 'text-amber-700'
                      }`}
                    >
                      {availableQuantity}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-secondary-500">
                      Alert Threshold
                    </p>
                    <p className="mt-2 text-2xl sm:text-3xl font-extrabold text-secondary-900">
                      {item.stock?.minimumStockAlert ?? 5}
                    </p>
                    <p className="mt-1 text-sm text-secondary-500">
                      Reorder at {item.stock?.reorderPoint ?? 10}
                    </p>
                  </div>

                  <div className="flex justify-start xl:justify-end">
                    <button
                      type="button"
                      onClick={() =>
                        navigate(`/dashboard/shop/${shopId}/inventory/${item._id}`)
                      }
                      className="inline-flex items-center justify-center rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-700"
                    >
                      Update inventory
                    </button>
                  </div>
                </div>

                <div
                  className={`mt-4 rounded-2xl px-4 py-3 text-sm font-medium ${
                    isOutOfStock
                      ? 'bg-red-50 text-red-800'
                      : 'bg-amber-50 text-amber-800'
                  }`}
                >
                  {isOutOfStock
                    ? 'This item is out of stock and should be restocked immediately.'
                    : 'This item is below its alert threshold and should be replenished soon.'}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <Link
          to={`/dashboard/shop/${shopId}/inventory`}
          className="rounded-xl border border-secondary-200 bg-white px-4 py-2.5 text-sm font-semibold text-secondary-700 transition-colors hover:bg-secondary-50"
        >
          View all inventory
        </Link>
      </div>
    </div>
  );
};

export default LowStockAlerts;

