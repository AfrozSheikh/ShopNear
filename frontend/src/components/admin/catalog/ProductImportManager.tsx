// @ts-nocheck
import React, { useEffect, useMemo, useState } from 'react';
import Papa from 'papaparse';
import {
  ArrowDownTrayIcon,
  ArrowUpTrayIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { adminCatalogApi } from '../../../api/adminCatalog';
import { downloadFile, parseError } from '../../../utils/helpers';
import { CATALOG_UNIT_TYPES } from '../../../utils/catalogConstants';
import { Spinner } from '../../ui/Loader';

const normalizeLookupValue = (value) =>
  value?.toString().trim().toLowerCase().replace(/\s+/g, ' ') || '';

const truthyValues = new Set(['true', '1', 'yes', 'y']);

const csvTemplate = `productName,category,subcategory,brand,unitType,unitValue,defaultPrice,mrp,sku,barcode,tags,aliases,searchKeywords,description,primaryImageUrl,galleryUrls,taxInclusive,currency
Coca Cola 500ml,Beverages,Soft Drinks,Coca Cola,ml,500,40,40,COKE-500,,soft drink,coke,"beverage, cola, soda",Aerated cola drink,https://example.com/coke.jpg,"https://example.com/coke-1.jpg,https://example.com/coke-2.jpg",true,INR
Amul Butter 100g,Dairy,Butter,Amul,g,100,55,60,AMUL-BUTTER-100,,dairy,butter,"amul, spread",Salted butter,https://example.com/amul-butter.jpg,,true,INR`;

const ProductImportManager = () => {
  const [lookupsReady, setLookupsReady] = useState(false);
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [parsedRows, setParsedRows] = useState([]);
  const [fileName, setFileName] = useState('');
  const [importMode, setImportMode] = useState('upsert');
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    const loadLookups = async () => {
      try {
        const [categoryResponse, subcategoryResponse, brandResponse] =
          await Promise.all([
            adminCatalogApi.getCategories({
              page: 1,
              limit: 100,
              isActive: true,
              parentId: 'root',
            }),
            adminCatalogApi.getSubcategories({ page: 1, limit: 100, isActive: true }),
            adminCatalogApi.getBrands({ page: 1, limit: 100, isActive: true }),
          ]);

        setCategories(categoryResponse.data?.categories || []);
        setSubcategories(subcategoryResponse.data?.subcategories || []);
        setBrands(brandResponse.data?.brands || []);
        setLookupsReady(true);
      } catch (error) {
        toast.error(parseError(error));
      }
    };

    loadLookups();
  }, []);

  const categoryMap = useMemo(() => {
    const map = new Map();
    categories.forEach((category) => {
      map.set(String(category._id), category);
      map.set(normalizeLookupValue(category.name), category);
      map.set(normalizeLookupValue(category.slug), category);
    });
    return map;
  }, [categories]);

  const brandMap = useMemo(() => {
    const map = new Map();
    brands.forEach((brand) => {
      map.set(String(brand._id), brand);
      map.set(normalizeLookupValue(brand.name), brand);
      map.set(normalizeLookupValue(brand.slug), brand);
    });
    return map;
  }, [brands]);

  const subcategoryMap = useMemo(() => {
    const map = new Map();
    subcategories.forEach((subcategory) => {
      const categoryId = String(subcategory.categoryId?._id || subcategory.categoryId);
      const keys = [
        String(subcategory._id),
        normalizeLookupValue(subcategory.name),
        normalizeLookupValue(subcategory.slug),
      ];

      keys.forEach((key) => {
        if (!map.has(key)) {
          map.set(key, []);
        }
        map.get(key).push({ ...subcategory, categoryId });
      });
    });
    return map;
  }, [subcategories]);

  const resolveRow = (rawRow, index) => {
    const errors = [];
    const productName = rawRow.productName || rawRow.name || '';
    const categoryRef =
      rawRow.categoryId || rawRow.categorySlug || rawRow.categoryName || rawRow.category || '';
    const subcategoryRef =
      rawRow.subcategoryId ||
      rawRow.subcategorySlug ||
      rawRow.subcategoryName ||
      rawRow.subcategory ||
      '';
    const brandRef =
      rawRow.brandId || rawRow.brandSlug || rawRow.brandName || rawRow.brand || '';
    const unitType = rawRow.unitType || '';
    const unitValue = rawRow.unitValue || '';
    const defaultPrice = rawRow.defaultPrice || rawRow.price || '';
    const mrp = rawRow.mrp || '';

    const category = categoryMap.get(categoryRef) || categoryMap.get(normalizeLookupValue(categoryRef));
    if (!category) {
      errors.push(`Unknown category: ${categoryRef || 'blank'}`);
    }

    const subcategoryCandidates =
      subcategoryMap.get(subcategoryRef) ||
      subcategoryMap.get(normalizeLookupValue(subcategoryRef)) ||
      [];
    const subcategory = subcategoryCandidates.find(
      (candidate) => candidate.categoryId === String(category?._id || '')
    );
    if (!subcategory) {
      errors.push(`Unknown subcategory for category: ${subcategoryRef || 'blank'}`);
    }

    const brand = brandRef
      ? brandMap.get(brandRef) || brandMap.get(normalizeLookupValue(brandRef))
      : null;
    if (brandRef && !brand) {
      errors.push(`Unknown brand: ${brandRef}`);
    }

    if (!productName.trim()) errors.push('Product name is required');
    if (!unitType.trim()) {
      errors.push('unitType is required');
    } else if (!CATALOG_UNIT_TYPES.includes(unitType.trim())) {
      errors.push(`Unsupported unitType: ${unitType}`);
    }
    if (!unitValue.toString().trim()) errors.push('unitValue is required');
    if (!defaultPrice.toString().trim()) errors.push('defaultPrice is required');

    const taxInclusiveValue =
      rawRow.taxInclusive === undefined || rawRow.taxInclusive === ''
        ? true
        : truthyValues.has(normalizeLookupValue(rawRow.taxInclusive));

    return {
      rowNumber: index + 2,
      rawRow,
      errors,
      payload:
        errors.length > 0
          ? null
          : {
              productName: productName.trim(),
              categoryId: category._id,
              subcategoryId: subcategory._id,
              brandId: brand?._id || '',
              description: rawRow.description || '',
              unitType: unitType.trim(),
              unitValue: String(unitValue).trim(),
              unitLabel: rawRow.unitLabel || '',
              defaultPrice: String(defaultPrice).trim(),
              mrp: mrp === '' ? '' : String(mrp).trim(),
              currency: (rawRow.currency || 'INR').toString().trim().toUpperCase(),
              taxInclusive: taxInclusiveValue,
              barcode: rawRow.barcode || '',
              sku: rawRow.sku || '',
              tags: rawRow.tags || '',
              aliases: rawRow.aliases || '',
              searchKeywords: rawRow.searchKeywords || '',
              primaryImageUrl: rawRow.primaryImageUrl || rawRow.imageUrl || '',
              galleryUrls: rawRow.galleryUrls || '',
            },
    };
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    setResult(null);

    if (!file) {
      setParsedRows([]);
      setFileName('');
      return;
    }

    setFileName(file.name);

    Papa.parse(file, {
      header: true,
      skipEmptyLines: 'greedy',
      transformHeader: (header) => header.trim(),
      complete: ({ data, errors }) => {
        if (errors.length > 0) {
          toast.error('CSV parsing failed. Check the file format.');
          setParsedRows([]);
          return;
        }

        const rows = data
          .filter((row) => Object.values(row).some((value) => `${value || ''}`.trim()))
          .map(resolveRow);

        setParsedRows(rows);
        toast.success(`Parsed ${rows.length} rows from ${file.name}`);
      },
      error: () => {
        toast.error('CSV parsing failed. Try another file.');
      },
    });
  };

  const validRows = useMemo(
    () => parsedRows.filter((row) => row.errors.length === 0),
    [parsedRows]
  );
  const invalidRows = useMemo(
    () => parsedRows.filter((row) => row.errors.length > 0),
    [parsedRows]
  );

  const handleDownloadTemplate = () => {
    downloadFile(csvTemplate, 'master-products-template.csv');
  };

  const handleImport = async () => {
    if (!validRows.length) {
      toast.error('No valid rows available to import');
      return;
    }

    try {
      setImporting(true);
      const response = await adminCatalogApi.importMasterProducts({
        mode: importMode,
        rows: validRows.map((row) => row.payload),
      });

      setResult(response.data);
      toast.success('Master product import completed');
    } catch (error) {
      toast.error(parseError(error));
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="rounded-2xl border border-secondary-200 bg-white p-4 sm:p-6 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-2xl font-black text-secondary-900">
              Bulk CSV Import
            </h2>
            <p className="mt-2 max-w-3xl text-sm text-secondary-500">
              Upload a CSV, map rows to the admin-managed categories and
              subcategories, and create or upsert master catalog products in bulk.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-secondary-200 bg-secondary-50 px-5 py-3 text-sm font-bold text-secondary-700 transition hover:bg-secondary-100"
          >
            <ArrowDownTrayIcon className="h-5 w-5" />
            Download Template
          </button>
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_280px]">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-primary-200 bg-primary-50/60 px-6 py-10 text-center transition hover:border-primary-400 hover:bg-primary-50">
            <ArrowUpTrayIcon className="h-8 w-8 text-primary-600" />
            <span className="mt-3 text-base font-bold text-secondary-900">
              {fileName || 'Choose a CSV file'}
            </span>
            <span className="mt-1 text-sm text-secondary-500">
              Required columns: productName, category, subcategory, unitType,
              unitValue, defaultPrice
            </span>
            <input
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={handleFileChange}
              disabled={!lookupsReady}
            />
          </label>

          <div className="rounded-2xl border border-secondary-200 bg-secondary-50 p-3.5 sm:p-5">
            <label className="text-xs font-bold uppercase tracking-widest text-secondary-500">
              Import mode
            </label>
            <select
              value={importMode}
              onChange={(event) => setImportMode(event.target.value)}
              className="mt-2 block w-full rounded-2xl border border-secondary-200 bg-white px-4 py-3 text-sm text-secondary-900 shadow-sm outline-none transition focus:border-primary-500"
            >
              <option value="upsert">Upsert by SKU, barcode, or duplicate key</option>
              <option value="create_only">Create only</option>
            </select>

            <div className="mt-5 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-secondary-500">Valid rows</span>
                <span className="font-bold text-emerald-700">{validRows.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-secondary-500">Invalid rows</span>
                <span className="font-bold text-red-700">{invalidRows.length}</span>
              </div>
              <button
                type="button"
                onClick={handleImport}
                disabled={importing || !validRows.length}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-primary-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {importing ? <Spinner size="sm" /> : <ArrowUpTrayIcon className="h-5 w-5" />}
                {importing ? 'Importing...' : 'Start Import'}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 sm:p-5">
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
            Valid
          </p>
          <p className="mt-3 text-3xl font-black text-emerald-800">{validRows.length}</p>
          <p className="mt-1 text-sm text-emerald-700">Rows ready for import</p>
        </div>
        <div className="rounded-2xl border border-red-200 bg-red-50 p-3.5 sm:p-5">
          <p className="text-xs font-bold uppercase tracking-widest text-red-700">
            Invalid
          </p>
          <p className="mt-3 text-3xl font-black text-red-800">{invalidRows.length}</p>
          <p className="mt-1 text-sm text-red-700">Rows that need lookup fixes</p>
        </div>
        <div className="rounded-2xl border border-secondary-200 bg-white p-3.5 sm:p-5">
          <p className="text-xs font-bold uppercase tracking-widest text-secondary-500">
            Parsed File
          </p>
          <p className="mt-3 truncate text-lg font-black text-secondary-900">
            {fileName || 'No file selected'}
          </p>
          <p className="mt-1 text-sm text-secondary-500">
            {parsedRows.length} total rows parsed
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-secondary-200 bg-white shadow-sm">
        <div className="border-b border-secondary-100 px-6 py-4">
          <h3 className="text-lg font-black text-secondary-900">Preview</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-secondary-100">
            <thead className="bg-secondary-50">
              <tr>
                <th className="px-6 py-4 text-left text-[11px] font-bold uppercase tracking-widest text-secondary-400">Row</th>
                <th className="px-6 py-4 text-left text-[11px] font-bold uppercase tracking-widest text-secondary-400">Product</th>
                <th className="px-6 py-4 text-left text-[11px] font-bold uppercase tracking-widest text-secondary-400">Category</th>
                <th className="px-6 py-4 text-left text-[11px] font-bold uppercase tracking-widest text-secondary-400">Pricing</th>
                <th className="px-6 py-4 text-left text-[11px] font-bold uppercase tracking-widest text-secondary-400">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-secondary-100 bg-white">
              {parsedRows.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-6 py-8 sm:py-12 text-center text-sm text-secondary-500">
                    Upload a CSV to preview rows here.
                  </td>
                </tr>
              ) : (
                parsedRows.slice(0, 20).map((row) => (
                  <tr key={row.rowNumber} className="hover:bg-secondary-50/80">
                    <td className="px-6 py-4 text-sm font-semibold text-secondary-700">
                      {row.rowNumber}
                    </td>
                    <td className="px-6 py-4 text-sm text-secondary-700">
                      <p className="font-bold text-secondary-900">
                        {row.rawRow.productName || row.rawRow.name || '-'}
                      </p>
                      <p className="mt-1 text-secondary-500">
                        {row.rawRow.sku || '-'}
                      </p>
                    </td>
                    <td className="px-6 py-4 text-sm text-secondary-700">
                      <p>{row.rawRow.category || row.rawRow.categoryName || row.rawRow.categoryId || '-'}</p>
                      <p className="mt-1 text-secondary-500">
                        {row.rawRow.subcategory || row.rawRow.subcategoryName || row.rawRow.subcategoryId || '-'}
                      </p>
                    </td>
                    <td className="px-6 py-4 text-sm text-secondary-700">
                      {row.rawRow.defaultPrice || row.rawRow.price || '-'}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      {row.errors.length === 0 ? (
                        <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold uppercase tracking-widest text-emerald-700">
                          <CheckCircleIcon className="h-4 w-4" />
                          Ready
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="inline-flex items-center gap-2 rounded-full bg-red-50 px-3 py-1 text-xs font-bold uppercase tracking-widest text-red-700">
                            <ExclamationTriangleIcon className="h-4 w-4" />
                            Invalid
                          </div>
                          <p className="max-w-md text-xs text-red-600">
                            {row.errors.join(' | ')}
                          </p>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {result && (
        <div className="rounded-2xl border border-secondary-200 bg-white p-4 sm:p-6 shadow-sm">
          <h3 className="text-lg font-black text-secondary-900">Import Result</h3>
          <div className="mt-5 grid gap-4 md:grid-cols-4">
            <div className="rounded-2xl bg-secondary-50 p-4">
              <p className="text-xs font-bold uppercase tracking-widest text-secondary-500">Total</p>
              <p className="mt-2 text-2xl font-black text-secondary-900">{result.summary?.totalRows || 0}</p>
            </div>
            <div className="rounded-2xl bg-emerald-50 p-4">
              <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">Created</p>
              <p className="mt-2 text-2xl font-black text-emerald-800">{result.summary?.createdCount || 0}</p>
            </div>
            <div className="rounded-2xl bg-primary-50 p-4">
              <p className="text-xs font-bold uppercase tracking-widest text-primary-700">Updated</p>
              <p className="mt-2 text-2xl font-black text-primary-800">{result.summary?.updatedCount || 0}</p>
            </div>
            <div className="rounded-2xl bg-red-50 p-4">
              <p className="text-xs font-bold uppercase tracking-widest text-red-700">Failed</p>
              <p className="mt-2 text-2xl font-black text-red-800">{result.summary?.failedCount || 0}</p>
            </div>
          </div>

          {result.failed?.length > 0 && (
            <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4">
              <p className="text-sm font-bold text-red-800">Failed rows</p>
              <div className="mt-3 space-y-2">
                {result.failed.slice(0, 10).map((failure) => (
                  <p key={`${failure.rowNumber}-${failure.productName || 'item'}`} className="text-sm text-red-700">
                    Row {failure.rowNumber}: {failure.productName || 'Unknown product'} - {failure.error}
                  </p>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ProductImportManager;

