import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  DocumentArrowUpIcon,
  CheckCircleIcon,
  XCircleIcon,
  ArrowDownTrayIcon,
  InformationCircleIcon,
} from '@heroicons/react/24/outline';
import { inventoryApi } from '../../api/inventory';
import { productsApi } from '../../api/products';
import Papa from 'papaparse';
import toast from 'react-hot-toast';

const BulkUpdateInventory = () => {
  const { shopId } = useParams();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(false);
  const [inventory, setInventory] = useState([]);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState([]);
  const [results, setResults] = useState(null);
  const [errors, setErrors] = useState([]);

  useEffect(() => {
    fetchInventory();
  }, [shopId]);

  const fetchInventory = async () => {
    try {
      const response = await inventoryApi.getShopInventory(shopId, { limit: 1000 });
      setInventory(response.data.inventory);
    } catch (error) {
      toast.error('Failed to load inventory data');
    }
  };

  const downloadTemplate = () => {
    const headers = ['productId', 'productName', 'currentStock', 'newStock'];
    const sampleRows = inventory.slice(0, 5).map(item => [
      item.product,
      item.productDetails?.name || 'Unknown',
      item.quantity,
      item.quantity, // Default to current stock
    ]);

    const csv = Papa.unparse({
      fields: headers,
      data: sampleRows,
    });

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'inventory-update-template.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  const downloadCurrentInventory = () => {
    const headers = ['productId', 'productName', 'sku', 'category', 'currentStock', 'unit'];
    const data = inventory.map(item => [
      item.product,
      item.productDetails?.name || 'Unknown',
      item.productDetails?.sku || 'N/A',
      item.productDetails?.category || 'N/A',
      item.quantity,
      item.productDetails?.unit || 'N/A',
    ]);

    const csv = Papa.unparse({
      fields: headers,
      data,
    });

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `inventory-${shopId}-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.type !== 'text/csv' && !file.name.endsWith('.csv')) {
      toast.error('Please upload a CSV file');
      return;
    }

    setFile(file);
    parseCSV(file);
  };

  const parseCSV = (file) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        validateData(results.data);
      },
      error: (error) => {
        toast.error('Failed to parse CSV file');
        console.error(error);
      },
    });
  };

  const validateData = (data) => {
    const validationErrors = [];
    const validUpdates = [];
    const productMap = new Map(inventory.map(item => [item.product, item]));

    data.forEach((row, index) => {
      const rowErrors = [];

      // Check required fields
      if (!row.productId) {
        rowErrors.push('Missing productId');
      }
      if (!row.newStock && row.newStock !== 0) {
        rowErrors.push('Missing newStock');
      }

      // Validate product exists
      const inventoryItem = productMap.get(row.productId);
      if (!inventoryItem) {
        rowErrors.push('Product not found in inventory');
      }

      // Validate newStock is a number
      if (row.newStock && isNaN(parseInt(row.newStock))) {
        rowErrors.push('newStock must be a number');
      }

      if (rowErrors.length > 0) {
        validationErrors.push({
          row: index + 2,
          errors: rowErrors,
          data: row,
        });
      } else {
        validUpdates.push({
          productId: row.productId,
          quantity: parseInt(row.newStock),
          productName: inventoryItem?.productDetails?.name || row.productName,
          currentStock: inventoryItem?.quantity,
        });
      }
    });

    setErrors(validationErrors);
    setPreview(validUpdates.slice(0, 10)); // Show first 10 valid updates
  };

  const handleUpload = async () => {
    if (errors.length > 0) {
      toast.error('Please fix errors before uploading');
      return;
    }

    if (preview.length === 0) {
      toast.error('No valid updates to process');
      return;
    }

    try {
      setLoading(true);
      
      // Parse the full valid data again
      const result = await new Promise((resolve) => {
        Papa.parse(file, {
          header: true,
          skipEmptyLines: true,
          complete: resolve,
        });
      });

      const updates = result.data
        .filter(row => row.productId && row.newStock)
        .map(row => ({
          productId: row.productId,
          quantity: parseInt(row.newStock),
        }));

      const response = await inventoryApi.bulkUpdateInventory(shopId, updates);
      setResults(response.data);
      
      toast.success(`Successfully updated ${response.data.successful.length} products`);
    } catch (error) {
      toast.error('Failed to update inventory');
    } finally {
      setLoading(false);
    }
  };

  const resetUpload = () => {
    setFile(null);
    setPreview([]);
    setResults(null);
    setErrors([]);
  };

  return (
    <div className="min-h-screen bg-secondary-50 py-12">
      <div className="container-custom">
        <div className="max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="card p-8"
          >
            {/* Header */}
            <div className="text-center mb-8">
              <div className="bg-primary-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                <DocumentArrowUpIcon className="h-10 w-10 text-primary-600" />
              </div>
              <h1 className="text-3xl font-bold mb-2">Bulk Inventory Update</h1>
              <p className="text-secondary-600">
                Update multiple product stock levels at once using a CSV file
              </p>
            </div>

            {!results ? (
              <>
                {/* Template Download */}
                <div className="mb-8 p-4 bg-primary-50 rounded-lg">
                  <div className="flex items-start space-x-3">
                    <InformationCircleIcon className="h-5 w-5 text-primary-600 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-sm text-primary-800 mb-3">
                        Download templates or export current inventory to get started
                      </p>
                      <div className="flex flex-wrap gap-3">
                        <button
                          onClick={downloadTemplate}
                          className="inline-flex items-center px-3 py-1 bg-primary-600 text-white text-sm rounded hover:bg-primary-700"
                        >
                          <ArrowDownTrayIcon className="h-4 w-4 mr-1" />
                          Download Template
                        </button>
                        <button
                          onClick={downloadCurrentInventory}
                          className="inline-flex items-center px-3 py-1 border border-primary-600 text-primary-600 text-sm rounded hover:bg-primary-50"
                        >
                          <ArrowDownTrayIcon className="h-4 w-4 mr-1" />
                          Export Current Inventory
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* File Upload */}
                <div className="mb-8">
                  <div className="flex items-center justify-center w-full">
                    <label className="flex flex-col items-center justify-center w-full h-40 border-2 border-dashed border-secondary-300 rounded-lg cursor-pointer hover:bg-secondary-50">
                      <div className="flex flex-col items-center justify-center pt-5 pb-6">
                        <DocumentArrowUpIcon className="h-10 w-10 text-secondary-400 mb-3" />
                        <p className="text-sm text-secondary-600 mb-1">
                          <span className="font-semibold">Click to upload</span> or drag and drop
                        </p>
                        <p className="text-xs text-secondary-500">
                          CSV file with productId and newStock columns
                        </p>
                      </div>
                      <input
                        type="file"
                        accept=".csv"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                {/* Validation Errors */}
                {errors.length > 0 && (
                  <div className="mb-8 p-4 bg-red-50 rounded-lg">
                    <h3 className="font-semibold text-red-800 mb-2 flex items-center">
                      <XCircleIcon className="h-5 w-5 mr-2" />
                      Found {errors.length} error(s) in your CSV
                    </h3>
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {errors.map((error, index) => (
                        <div key={index} className="text-sm">
                          <span className="font-medium text-red-700">Row {error.row}:</span>
                          <span className="text-red-600 ml-2">{error.errors.join(', ')}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Preview */}
                {preview.length > 0 && (
                  <div className="mb-8">
                    <h3 className="font-semibold mb-4">Preview (First {preview.length} updates)</h3>
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-secondary-200">
                        <thead className="bg-secondary-50">
                          <tr>
                            <th className="px-4 py-2 text-left text-xs font-medium text-secondary-500 uppercase">Product</th>
                            <th className="px-4 py-2 text-right text-xs font-medium text-secondary-500 uppercase">Current Stock</th>
                            <th className="px-4 py-2 text-right text-xs font-medium text-secondary-500 uppercase">New Stock</th>
                            <th className="px-4 py-2 text-right text-xs font-medium text-secondary-500 uppercase">Change</th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-secondary-200">
                          {preview.map((item, index) => {
                            const change = item.quantity - item.currentStock;
                            return (
                              <tr key={index}>
                                <td className="px-4 py-2 text-sm">{item.productName}</td>
                                <td className="px-4 py-2 text-sm text-right">{item.currentStock}</td>
                                <td className="px-4 py-2 text-sm text-right font-semibold">
                                  {item.quantity}
                                </td>
                                <td className={`px-4 py-2 text-sm text-right font-medium ${
                                  change > 0 ? 'text-green-600' : change < 0 ? 'text-red-600' : 'text-secondary-500'
                                }`}>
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

                {/* Action Buttons */}
                {file && (
                  <div className="flex space-x-4">
                    <button
                      onClick={resetUpload}
                      className="flex-1 btn-secondary"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleUpload}
                      disabled={loading || errors.length > 0}
                      className="flex-1 btn-primary"
                    >
                      {loading ? (
                        <div className="flex items-center justify-center">
                          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                          Updating...
                        </div>
                      ) : (
                        'Update Inventory'
                      )}
                    </button>
                  </div>
                )}
              </>
            ) : (
              /* Results */
              <div className="text-center">
                <div className="bg-green-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircleIcon className="h-10 w-10 text-green-600" />
                </div>
                <h2 className="text-2xl font-bold mb-4">Update Complete!</h2>
                
                <div className="grid grid-cols-2 gap-4 mb-8">
                  <div className="p-4 bg-green-50 rounded-lg">
                    <p className="text-3xl font-bold text-green-600">{results.successful.length}</p>
                    <p className="text-sm text-green-700">Products Updated</p>
                  </div>
                  <div className="p-4 bg-red-50 rounded-lg">
                    <p className="text-3xl font-bold text-red-600">{results.failed.length}</p>
                    <p className="text-sm text-red-700">Failed</p>
                  </div>
                </div>

                {results.failed.length > 0 && (
                  <div className="mb-8 p-4 bg-yellow-50 rounded-lg text-left">
                    <p className="font-semibold text-yellow-800 mb-2">Failed Updates:</p>
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                      {results.failed.map((fail, index) => (
                        <div key={index} className="text-sm text-yellow-700">
                          Product {fail.productId}: {fail.error}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex space-x-4">
                  <button
                    onClick={resetUpload}
                    className="flex-1 btn-secondary"
                  >
                    Update More
                  </button>
                  <button
                    onClick={() => navigate(`/dashboard/shop/${shopId}/inventory`)}
                    className="flex-1 btn-primary"
                  >
                    View Inventory
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default BulkUpdateInventory;