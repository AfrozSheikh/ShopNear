import React, { useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  DocumentArrowUpIcon,
  DocumentTextIcon,
  CheckCircleIcon,
  XCircleIcon,
  ArrowDownTrayIcon,
  InformationCircleIcon,
} from '@heroicons/react/24/outline';
import { productsApi } from '../../api/products';
import { PRODUCT_UNITS } from '../../utils/constants';
import Papa from 'papaparse';
import toast from 'react-hot-toast';

const BulkUpload = () => {
  const { shopId } = useParams();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  
  const [loading, setLoading] = useState(false);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState([]);
  const [results, setResults] = useState(null);
  const [errors, setErrors] = useState([]);

  const requiredColumns = [
    'name',
    'category',
    'price',
    'unit',
    'quantity',
  ];

  const optionalColumns = [
    'description',
    'mrp',
    'sku',
    'brand',
    'taxRate',
    'hsnCode',
    'tags',
  ];

  const downloadTemplate = () => {
    const headers = [...requiredColumns, ...optionalColumns];
    const sampleRow = {
      name: 'Sample Product',
      category: 'Electronics',
      price: '999.99',
      unit: 'piece',
      quantity: '1',
      description: 'Product description here',
      mrp: '1299.99',
      sku: 'SKU123',
      brand: 'BrandName',
      taxRate: '18',
      hsnCode: '8517',
      tags: 'tag1,tag2,tag3',
    };

    const csv = Papa.unparse({
      fields: headers,
      data: [Object.values(sampleRow)],
    });

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'product-upload-template.csv';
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
    const validRows = [];

    data.forEach((row, index) => {
      const rowErrors = [];

      // Check required columns
      requiredColumns.forEach(col => {
        if (!row[col] || row[col].trim() === '') {
          rowErrors.push(`Missing ${col}`);
        }
      });

      // Validate price
      if (row.price && isNaN(parseFloat(row.price))) {
        rowErrors.push('Invalid price');
      }

      // Validate unit
      if (row.unit && !PRODUCT_UNITS.some(u => u.value === row.unit)) {
        rowErrors.push(`Invalid unit. Must be one of: ${PRODUCT_UNITS.map(u => u.value).join(', ')}`);
      }

      if (rowErrors.length > 0) {
        validationErrors.push({
          row: index + 2, // +2 for header row and 1-index
          errors: rowErrors,
          data: row,
        });
      } else {
        validRows.push(row);
      }
    });

    setErrors(validationErrors);
    setPreview(validRows.slice(0, 5)); // Show first 5 valid rows as preview
  };

  const handleUpload = async () => {
    if (errors.length > 0) {
      toast.error('Please fix errors before uploading');
      return;
    }

    if (preview.length === 0) {
      toast.error('No valid data to upload');
      return;
    }

    try {
      setLoading(true);
      
      // Parse the full valid data
      const result = await new Promise((resolve) => {
        Papa.parse(file, {
          header: true,
          skipEmptyLines: true,
          complete: resolve,
        });
      });

      const response = await productsApi.bulkUpsertProducts(shopId, result.data);
      setResults(response.data);
      
      toast.success(`Successfully uploaded ${response.data.created.length + response.data.updated.length} products`);
    } catch (error) {
      toast.error('Failed to upload products');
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
              <h1 className="text-3xl font-bold mb-2">Bulk Product Upload</h1>
              <p className="text-secondary-600">
                Upload multiple products at once using a CSV file
              </p>
            </div>

            {!results ? (
              <>
                {/* Template Download */}
                <div className="mb-8 p-4 bg-primary-50 rounded-lg flex items-start space-x-3">
                  <InformationCircleIcon className="h-5 w-5 text-primary-600 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-sm text-primary-800 mb-2">
                      Download the template CSV file and fill in your product details
                    </p>
                    <button
                      onClick={downloadTemplate}
                      className="inline-flex items-center px-3 py-1 bg-primary-600 text-white text-sm rounded hover:bg-primary-700"
                    >
                      <ArrowDownTrayIcon className="h-4 w-4 mr-1" />
                      Download Template
                    </button>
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
                          CSV file only (max 5MB)
                        </p>
                      </div>
                      <input
                        ref={fileInputRef}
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
                    <h3 className="font-semibold mb-4">Preview (First {preview.length} rows)</h3>
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-secondary-200">
                        <thead className="bg-secondary-50">
                          <tr>
                            <th className="px-4 py-2 text-left text-xs font-medium text-secondary-500 uppercase">Name</th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-secondary-500 uppercase">Category</th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-secondary-500 uppercase">Price</th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-secondary-500 uppercase">Unit</th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-secondary-500 uppercase">Quantity</th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-secondary-200">
                          {preview.map((row, index) => (
                            <tr key={index}>
                              <td className="px-4 py-2 text-sm">{row.name}</td>
                              <td className="px-4 py-2 text-sm">{row.category}</td>
                              <td className="px-4 py-2 text-sm">₹{row.price}</td>
                              <td className="px-4 py-2 text-sm">{row.unit}</td>
                              <td className="px-4 py-2 text-sm">{row.quantity}</td>
                            </tr>
                          ))}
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
                          Uploading...
                        </div>
                      ) : (
                        'Upload Products'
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
                <h2 className="text-2xl font-bold mb-4">Upload Complete!</h2>
                
                <div className="grid grid-cols-2 gap-4 mb-8">
                  <div className="p-4 bg-green-50 rounded-lg">
                    <p className="text-2xl font-bold text-green-600">{results.created.length}</p>
                    <p className="text-sm text-green-700">Products Created</p>
                  </div>
                  <div className="p-4 bg-blue-50 rounded-lg">
                    <p className="text-2xl font-bold text-blue-600">{results.updated.length}</p>
                    <p className="text-sm text-blue-700">Products Updated</p>
                  </div>
                </div>

                {results.failed && results.failed.length > 0 && (
                  <div className="mb-8 p-4 bg-yellow-50 rounded-lg">
                    <p className="font-semibold text-yellow-800 mb-2">
                      {results.failed.length} product(s) failed
                    </p>
                    <div className="text-sm text-yellow-700">
                      {results.failed.map((fail, index) => (
                        <div key={index}>Row {fail.row}: {fail.error}</div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex space-x-4">
                  <button
                    onClick={resetUpload}
                    className="flex-1 btn-secondary"
                  >
                    Upload More
                  </button>
                  <button
                    onClick={() => navigate(`/dashboard/shop/${shopId}/products`)}
                    className="flex-1 btn-primary"
                  >
                    View Products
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

export default BulkUpload;