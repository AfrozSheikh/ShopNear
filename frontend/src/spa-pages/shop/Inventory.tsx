// @ts-nocheck
import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { PencilIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import SmartImage from '../../components/ui/SmartImage';
import { resolveImageUrl } from '../../utils/imageUrl';

function ShopInventory() {
  const [editingProduct, setEditingProduct] = useState(null);
  const [bulkEdit, setBulkEdit] = useState(false);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['shop-inventory'],
    queryFn: async () => {
      const response = await api.get('/products/shop');
      return response.data;
    },
  });

  const updateInventoryMutation = useMutation({
    mutationFn: async ({ productId, quantity }) => {
      const response = await api.patch(`/inventory/${productId}`, {
        quantity,
        adjustmentType: 'set',
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shop-inventory'] });
      queryClient.invalidateQueries({ queryKey: ['low-stock'] });
      toast.success('Inventory updated successfully');
      setEditingProduct(null);
    },
    onError: (error) => {
      toast.error(error.response?.data?.error || 'Failed to update inventory');
    },
  });

  const bulkUpdateMutation = useMutation({
    mutationFn: async (items) => {
      const response = await api.post('/inventory/bulk', { items });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shop-inventory'] });
      queryClient.invalidateQueries({ queryKey: ['low-stock'] });
      toast.success('Bulk update completed');
      setBulkEdit(false);
    },
    onError: (error) => {
      toast.error(error.response?.data?.error || 'Failed to update inventory');
    },
  });

  const { data: lowStock } = useQuery({
    queryKey: ['low-stock'],
    queryFn: async () => {
      const response = await api.get('/inventory/low-stock');
      return response.data;
    },
    refetchInterval: 300000, // Refresh every 5 minutes
  });

  const handleUpdateInventory = (productId, quantity) => {
    updateInventoryMutation.mutate({ productId, quantity });
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-8 sm:py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Inventory Management</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage your product stock levels
          </p>
        </div>
        <button
          onClick={() => setBulkEdit(!bulkEdit)}
          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
        >
          {bulkEdit ? 'Cancel Bulk Edit' : 'Bulk Edit'}
        </button>
      </div>

      {/* Low Stock Alert */}
      {lowStock?.items?.length > 0 && (
        <div className="rounded-md bg-yellow-50 p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <ExclamationTriangleIcon className="h-5 w-5 text-yellow-400" aria-hidden="true" />
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-yellow-800">
                Low Stock Alert ({lowStock.count} products)
              </h3>
              <div className="mt-2 text-sm text-yellow-700">
                <ul className="list-disc pl-5 space-y-1">
                  {lowStock.items.slice(0, 5).map((item) => (
                    <li key={item._id}>
                      {item.productId?.name} - Only {item.availableQuantity} left
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Inventory Table */}
      <div className="bg-white shadow overflow-hidden overflow-x-auto sm:rounded-lg">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Product
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                SKU
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Price
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Current Stock
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Reserved
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Available
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {data?.products?.map((item) => (
              <tr key={item._id}>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    {item.images?.[0] && (
                      <div className="flex-shrink-0 h-10 w-10">
                        <SmartImage
                          className="h-10 w-10 rounded-full"
                          src={resolveImageUrl(item.images[0].url)}
                          alt=""
                          backdrop={false}
                        />
                      </div>
                    )}
                    <div className="ml-4">
                      <div className="text-sm font-medium text-gray-900">
                        {item.name}
                      </div>
                      <div className="text-sm text-gray-500">{item.category}</div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {item.sku || '-'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  ₹{item.price}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {editingProduct === item._id ? (
                    <input
                      type="number"
                      min="0"
                      defaultValue={item.inventory?.quantity || 0}
                      onBlur={(e) => handleUpdateInventory(item._id, parseInt(e.target.value))}
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          handleUpdateInventory(item._id, parseInt(e.target.value));
                        }
                      }}
                      className="w-20 px-2 py-1 border border-gray-300 rounded-md text-sm"
                      autoFocus
                    />
                  ) : (
                    <span className="text-sm text-gray-900">
                      {item.inventory?.quantity || 0}
                    </span>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {item.inventory?.reservedQuantity || 0}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span
                    className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                      item.inventory?.availableQuantity > 0
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {item.inventory?.availableQuantity || 0}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {item.inventory?.isLowStock ? (
                    <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-yellow-100 text-yellow-800">
                      Low Stock
                    </span>
                  ) : (
                    <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                      In Stock
                    </span>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <button
                    onClick={() => setEditingProduct(item._id)}
                    className="text-primary-600 hover:text-primary-900"
                  >
                    <PencilIcon className="h-5 w-5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default ShopInventory;

