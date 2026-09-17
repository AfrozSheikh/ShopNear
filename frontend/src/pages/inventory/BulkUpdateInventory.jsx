import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowDownTrayIcon,
  CheckCircleIcon,
  DocumentArrowUpIcon,
  InformationCircleIcon,
  XCircleIcon,
} from '@heroicons/react/24/outline';
import Papa from 'papaparse';
import toast from 'react-hot-toast';
import { shopInventoryV2Api } from '../../api/shopInventoryV2';

const BulkUpdateInventory = () => {
  const { shopId } = useParams();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [loading, setLoading] = useState(false);
  const [inventory, setInventory] = useState([]);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState([]);
  const [results, setResults] = useState(null);
  const [errors, setErrors] = useState([]);

  useEffect(() => {
    const fetchInventory = async () => {
      try {
        const response = await shopInventoryV2Api.getInventory(shopId, { limit: 100 });
        setInventory(response.data.inventory || []);
      } catch (error) {
        toast.error('Failed to load inventory data');
      }
    };

    fetchInventory();
  }, [shopId]);

  const downloadTemplate = () => {
    const headers = ['inventoryId', 'productName', 'currentStock', 'newStock'];
    const data = inventory.slice(0, 5).map((item) => [
      item._id,
      item.masterProduct?.productName || 'Unknown',
      item.stock?.stockQuantity || 0,
      item.stock?.stockQuantity || 0,
    ]);

    const csv = Papa.unparse({ fields: headers, data });
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'inventory-v2-update-template.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  };

  const downloadCurrentInventory = () => {
    const headers = [
      'inventoryId',
      'masterProductId',
      'productName',
      'sku',
      'currentStock',
      'availableStock',
    ];
    const data = inventory.map((item) => [
      item._id,
      item.masterProductId,
      item.masterProduct?.productName || 'Unknown',
      item.masterProduct?.identifiers?.sku || '',
      item.stock?.stockQuantity || 0,
      item.stock?.availableQuantity || 0,
    ]);

    const csv = Papa.unparse({ fields: headers, data });
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `inventory-v2-${shopId}-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  };

  const validateData = (rows) => {
    const nextErrors = [];
    const validUpdates = [];
    const inventoryMap = new Map(inventory.map((item) => [item._id, item]));

    rows.forEach((row, index) => {
      const rowErrors = [];
      const inventoryId = row.inventoryId?.trim();
      const inventoryItem = inventoryMap.get(inventoryId);
      const parsedStock = Number(row.newStock);

      if (!inventoryId) {
        rowErrors.push('Missing inventoryId');
      } else if (!inventoryItem) {
        rowErrors.push('Inventory item not found');
      }

      if (row.newStock === undefined || row.newStock === '') {
        rowErrors.push('Missing newStock');
      } else if (Number.isNaN(parsedStock) || parsedStock < 0) {
        rowErrors.push('newStock must be 0 or more');
      }

      if (rowErrors.length > 0) {
        nextErrors.push({
          row: index + 2,
          errors: rowErrors,
        });
        return;
      }

      validUpdates.push({
        inventoryId,
        productName: inventoryItem.masterProduct?.productName || row.productName,
        currentStock: inventoryItem.stock?.stockQuantity || 0,
        newStock: parsedStock,
      });
    });

    setErrors(nextErrors);
    setPreview(validUpdates.slice(0, 10));
  };

  const handleFileChange = (event) => {
    const nextFile = event.target.files?.[0];
    if (!nextFile) return;

    if (nextFile.type !== 'text/csv' && !nextFile.name.endsWith('.csv')) {
      toast.error('Please upload a CSV file');
      return;
    }

    setFile(nextFile);

    Papa.parse(nextFile, {
      header: true,
      skipEmptyLines: true,
      complete: (result) => validateData(result.data || []),
      error: () => toast.error('Failed to parse CSV file'),
    });
  };

  const handleUpload = async () => {
    if (errors.length > 0) {
      toast.error('Please fix CSV errors before uploading');
      return;
    }

    if (preview.length === 0) {
      toast.error('No valid updates found');
      return;
    }

    try {
      setLoading(true);

      const parsed = await new Promise((resolve) => {
        Papa.parse(file, {
          header: true,
          skipEmptyLines: true,
          complete: resolve,
        });
      });

      const items = (parsed.data || [])
        .filter((row) => row.inventoryId && row.newStock !== undefined && row.newStock !== '')
        .map((row) => ({
          inventoryId: row.inventoryId.trim(),
          stockQuantity: Number(row.newStock),
          reason: 'Bulk inventory update',
        }));

      const response = await shopInventoryV2Api.bulkUpsertInventory(shopId, items);
      setResults(response.data);
      toast.success(`Updated ${response.data.updated.length} inventory items`);
    } catch (error) {
      toast.error('Failed to process bulk inventory update');
    } finally {
      setLoading(false);
    }
  };

  const resetUpload = () => {
    setFile(null);
    setPreview([]);
    setResults(null);
    setErrors([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  if (inventory.length === 0 && !results) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="max-w-xl rounded-2xl border border-secondary-200 bg-white p-10 text-center shadow-sm">
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-secondary-900">
            Bulk stock updates need existing inventory
          </h1>
          <p className="mt-3 text-sm text-secondary-600">
            Add products from the master catalog first, then use this screen to
            update stock in bulk.
          </p>
          <button
            type="button"
            onClick={() => navigate(`/dashboard/shop/${shopId}/create-product`)}
            className="mt-6 rounded-xl bg-primary-600 px-5 py-3 font-semibold text-white transition-colors hover:bg-primary-700"
          >
            Add inventory from catalog
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 sm:space-y-8 pb-10">
      <div>
        <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight text-secondary-900">
          Bulk Inventory Update
        </h1>
        <p className="mt-2 text-sm text-secondary-500">
          Upload a CSV to update stock quantities for existing `v2` inventory items.
        </p>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-secondary-200 bg-white p-3.5 sm:p-5 sm:p-8 shadow-sm"
      >
        {!results ? (
          <>
            <div className="mb-5 sm:mb-8 rounded-2xl bg-primary-50 p-3.5 sm:p-5">
              <div className="flex items-start gap-3">
                <InformationCircleIcon className="mt-0.5 h-5 w-5 text-primary-700" />
                <div className="flex-1">
                  <p className="text-sm text-primary-800">
                    Use the export to get real `inventoryId` values, then upload a CSV with the new stock quantities.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={downloadTemplate}
                      className="inline-flex items-center rounded-lg bg-primary-600 px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary-700"
                    >
                      <ArrowDownTrayIcon className="mr-2 h-4 w-4" />
                      Download Template
                    </button>
                    <button
                      type="button"
                      onClick={downloadCurrentInventory}
                      className="inline-flex items-center rounded-lg border border-primary-300 bg-white px-3 py-2 text-sm font-semibold text-primary-700 transition-colors hover:bg-primary-100"
                    >
                      <ArrowDownTrayIcon className="mr-2 h-4 w-4" />
                      Export Current Inventory
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="mb-5 sm:mb-8">
              <label className="flex h-44 w-full cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-secondary-300 bg-secondary-50 transition-colors hover:bg-secondary-100">
                <DocumentArrowUpIcon className="mb-3 h-10 w-10 text-secondary-400" />
                <p className="text-sm font-semibold text-secondary-700">
                  Click to upload CSV
                </p>
                <p className="mt-1 text-xs text-secondary-500">
                  Required columns: `inventoryId`, `newStock`
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>

            {errors.length > 0 && (
              <div className="mb-5 sm:mb-8 rounded-2xl border border-red-200 bg-red-50 p-3.5 sm:p-5">
                <h3 className="mb-3 flex items-center text-sm font-semibold text-red-800">
                  <XCircleIcon className="mr-2 h-5 w-5" />
                  Found {errors.length} CSV error(s)
                </h3>
                <div className="max-h-60 space-y-2 overflow-y-auto text-sm text-red-700">
                  {errors.map((error, index) => (
                    <p key={index}>
                      Row {error.row}: {error.errors.join(', ')}
                    </p>
                  ))}
                </div>
              </div>
            )}

            {preview.length > 0 && (
              <div className="mb-5 sm:mb-8">
                <h3 className="mb-4 text-lg font-bold text-secondary-900">
                  Preview ({preview.length} rows)
                </h3>
                <div className="overflow-x-auto rounded-2xl border border-secondary-200">
                  <table className="min-w-full divide-y divide-secondary-200 text-sm">
                    <thead className="bg-secondary-50">
                      <tr>
                        <th className="px-4 py-3 text-left font-semibold text-secondary-500">
                          Product
                        </th>
                        <th className="px-4 py-3 text-right font-semibold text-secondary-500">
                          Current Stock
                        </th>
                        <th className="px-4 py-3 text-right font-semibold text-secondary-500">
                          New Stock
                        </th>
                        <th className="px-4 py-3 text-right font-semibold text-secondary-500">
                          Change
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-secondary-100 bg-white">
                      {preview.map((item, index) => {
                        const change = item.newStock - item.currentStock;
                        return (
                          <tr key={index}>
                            <td className="px-4 py-3">{item.productName}</td>
                            <td className="px-4 py-3 text-right">{item.currentStock}</td>
                            <td className="px-4 py-3 text-right font-semibold">
                              {item.newStock}
                            </td>
                            <td
                              className={`px-4 py-3 text-right font-semibold ${
                                change > 0
                                  ? 'text-emerald-700'
                                  : change < 0
                                    ? 'text-red-700'
                                    : 'text-secondary-500'
                              }`}
                            >
                              {change > 0 ? `+${change}` : change}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {file && (
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={resetUpload}
                  className="flex-1 rounded-xl border border-secondary-200 bg-white px-4 py-3 font-semibold text-secondary-700 transition-colors hover:bg-secondary-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleUpload}
                  disabled={loading || errors.length > 0}
                  className="flex-1 rounded-xl bg-primary-600 px-4 py-3 font-semibold text-white transition-colors hover:bg-primary-700 disabled:cursor-not-allowed disabled:bg-primary-300"
                >
                  {loading ? 'Updating inventory...' : 'Process bulk update'}
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100">
              <CheckCircleIcon className="h-10 w-10 text-emerald-700" />
            </div>
            <h2 className="text-2xl font-bold text-secondary-900">
              Bulk update complete
            </h2>

            <div className="mt-8 grid gap-4 md:grid-cols-3">
              <div className="rounded-2xl bg-emerald-50 p-3.5 sm:p-5">
                <p className="text-2xl sm:text-3xl font-extrabold text-emerald-700">
                  {results.updated.length}
                </p>
                <p className="mt-1 text-sm font-semibold text-emerald-800">
                  Updated
                </p>
              </div>
              <div className="rounded-2xl bg-primary-50 p-3.5 sm:p-5">
                <p className="text-2xl sm:text-3xl font-extrabold text-primary-700">
                  {results.created.length}
                </p>
                <p className="mt-1 text-sm font-semibold text-primary-800">
                  Created
                </p>
              </div>
              <div className="rounded-2xl bg-red-50 p-3.5 sm:p-5">
                <p className="text-2xl sm:text-3xl font-extrabold text-red-700">
                  {results.failed.length}
                </p>
                <p className="mt-1 text-sm font-semibold text-red-800">
                  Failed
                </p>
              </div>
            </div>

            {results.failed.length > 0 && (
              <div className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 sm:p-5 text-left">
                <p className="font-semibold text-amber-800">Failed rows</p>
                <div className="mt-3 space-y-2 text-sm text-amber-700">
                  {results.failed.map((item, index) => (
                    <p key={index}>
                      {item.masterProductId || item.inventoryId || 'Unknown item'}: {item.error}
                    </p>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-8 flex gap-3">
              <button
                type="button"
                onClick={resetUpload}
                className="flex-1 rounded-xl border border-secondary-200 bg-white px-4 py-3 font-semibold text-secondary-700 transition-colors hover:bg-secondary-50"
              >
                Upload another file
              </button>
              <button
                type="button"
                onClick={() => navigate(`/dashboard/shop/${shopId}/inventory`)}
                className="flex-1 rounded-xl bg-primary-600 px-4 py-3 font-semibold text-white transition-colors hover:bg-primary-700"
              >
                View inventory
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default BulkUpdateInventory;
