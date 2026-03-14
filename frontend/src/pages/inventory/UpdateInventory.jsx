import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowPathIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
} from '@heroicons/react/24/outline';
import { inventoryApi } from '../../api/inventory';
import { productsApi } from '../../api/products';
import { formatCurrency } from '../../utils/helpers';
import toast from 'react-hot-toast';

const UpdateInventory = () => {
  const { shopId, productId } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [product, setProduct] = useState(null);
  const [inventory, setInventory] = useState(null);
  const [quantity, setQuantity] = useState('');
  const [adjustment, setAdjustment] = useState('set'); // 'set' or 'add' or 'remove'
  const [reason, setReason] = useState('');

  useEffect(() => {
    fetchData();
  }, [productId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [productRes, inventoryRes] = await Promise.all([
        productsApi.getProductById(productId),
        inventoryApi.getInventory(shopId, productId),
      ]);

      setProduct(productRes.data.product);
      setInventory(inventoryRes.data.inventory);
      setQuantity(inventoryRes.data.inventory.quantity.toString());
    } catch (error) {
      toast.error('Failed to load inventory data');
      navigate(`/dashboard/shop/${shopId}/inventory`);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!quantity || isNaN(parseInt(quantity)) || parseInt(quantity) < 0) {
      toast.error('Please enter a valid quantity');
      return;
    }

    let newQuantity = parseInt(quantity);

    // Calculate new quantity based on adjustment type
    if (adjustment === 'add') {
      newQuantity = inventory.quantity + parseInt(quantity);
    } else if (adjustment === 'remove') {
      newQuantity = inventory.quantity - parseInt(quantity);
      if (newQuantity < 0) {
        toast.error('Cannot remove more than current stock');
        return;
      }
    }

    try {
      setSubmitting(true);
      await inventoryApi.updateInventory(shopId, productId, newQuantity);
      
      toast.success('Inventory updated successfully!');
      
      // Log the adjustment
      console.log({
        action: adjustment,
        oldQuantity: inventory.quantity,
        newQuantity,
        reason,
        timestamp: new Date().toISOString(),
      });

      navigate(`/dashboard/shop/${shopId}/inventory`);
    } catch (error) {
      toast.error('Failed to update inventory');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-secondary-50 py-12">
        <div className="container-custom">
          <div className="max-w-md mx-auto">
            <div className="animate-pulse space-y-6">
              <div className="h-8 bg-secondary-200 rounded w-1/2 mx-auto"></div>
              <div className="h-40 bg-secondary-200 rounded"></div>
              <div className="h-12 bg-secondary-200 rounded"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!product || !inventory) return null;

  const getStockStatus = () => {
    if (inventory.quantity === 0) return { text: 'Out of Stock', color: 'text-red-600' };
    if (inventory.quantity <= (inventory.lowStockThreshold || 5)) {
      return { text: 'Low Stock', color: 'text-yellow-600' };
    }
    return { text: 'In Stock', color: 'text-green-600' };
  };

  const stockStatus = getStockStatus();

  return (
    <div className="min-h-screen bg-secondary-50 py-12">
      <div className="container-custom">
        <div className="max-w-md mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="card p-8"
          >
            {/* Header */}
            <div className="text-center mb-8">
              <div className="bg-primary-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                <ArrowPathIcon className="h-10 w-10 text-primary-600" />
              </div>
              <h1 className="text-3xl font-bold mb-2">Update Inventory</h1>
              <p className="text-secondary-600">
                Adjust stock levels for your product
              </p>
            </div>

            {/* Product Info */}
            <div className="bg-secondary-50 p-4 rounded-lg mb-6">
              <div className="flex items-center space-x-4">
                <img
                  src={product.images?.[0]?.url || '/images/product-placeholder.jpg'}
                  alt={product.name}
                  className="w-16 h-16 object-cover rounded-lg"
                />
                <div className="flex-1">
                  <h3 className="font-semibold">{product.name}</h3>
                  <p className="text-sm text-secondary-600">{product.category}</p>
                  <p className="text-primary-600 font-bold mt-1">
                    {formatCurrency(product.price)} / {product.unit}
                  </p>
                </div>
              </div>
            </div>

            {/* Current Stock */}
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="text-center p-4 bg-secondary-50 rounded-lg">
                <p className="text-sm text-secondary-600 mb-1">Current Stock</p>
                <p className="text-2xl font-bold">{inventory.quantity}</p>
              </div>
              <div className="text-center p-4 bg-secondary-50 rounded-lg">
                <p className="text-sm text-secondary-600 mb-1">Available</p>
                <p className="text-2xl font-bold">{inventory.availableQuantity}</p>
              </div>
            </div>

            {/* Status Badge */}
            <div className={`text-center p-3 rounded-lg mb-6 ${
              stockStatus.color === 'text-red-600' ? 'bg-red-50' :
              stockStatus.color === 'text-yellow-600' ? 'bg-yellow-50' :
              'bg-green-50'
            }`}>
              <p className={`font-semibold ${stockStatus.color}`}>
                {stockStatus.text}
              </p>
            </div>

            {/* Adjustment Form */}
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Adjustment Type */}
              <div>
                <label className="block text-sm font-medium text-secondary-700 mb-3">
                  Adjustment Type
                </label>
                <div className="grid grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => setAdjustment('set')}
                    className={`p-3 border rounded-lg text-center transition-colors ${
                      adjustment === 'set'
                        ? 'border-primary-600 bg-primary-50 text-primary-600'
                        : 'border-secondary-200 hover:border-primary-300'
                    }`}
                  >
                    <span className="block font-semibold">Set</span>
                    <span className="text-xs">Exact quantity</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdjustment('add')}
                    className={`p-3 border rounded-lg text-center transition-colors ${
                      adjustment === 'add'
                        ? 'border-green-600 bg-green-50 text-green-600'
                        : 'border-secondary-200 hover:border-green-300'
                    }`}
                  >
                    <span className="block font-semibold">Add</span>
                    <span className="text-xs">Increase stock</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdjustment('remove')}
                    className={`p-3 border rounded-lg text-center transition-colors ${
                      adjustment === 'remove'
                        ? 'border-red-600 bg-red-50 text-red-600'
                        : 'border-secondary-200 hover:border-red-300'
                    }`}
                  >
                    <span className="block font-semibold">Remove</span>
                    <span className="text-xs">Decrease stock</span>
                  </button>
                </div>
              </div>

              {/* Quantity */}
              <div>
                <label className="block text-sm font-medium text-secondary-700 mb-2">
                  {adjustment === 'set' ? 'New Quantity' : 
                   adjustment === 'add' ? 'Quantity to Add' : 
                   'Quantity to Remove'} *
                </label>
                <input
                  type="number"
                  min="0"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="input-field"
                  placeholder="Enter quantity"
                  required
                />
                {adjustment === 'remove' && (
                  <p className="mt-1 text-xs text-secondary-500">
                    Max: {inventory.quantity}
                  </p>
                )}
              </div>

              {/* Reason */}
              <div>
                <label className="block text-sm font-medium text-secondary-700 mb-2">
                  Reason for Adjustment (Optional)
                </label>
                <select
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="input-field"
                >
                  <option value="">Select a reason</option>
                  <option value="restock">Restock</option>
                  <option value="sale">Sale</option>
                  <option value="damage">Damaged Goods</option>
                  <option value="return">Customer Return</option>
                  <option value="correction">Inventory Correction</option>
                  <option value="other">Other</option>
                </select>
              </div>

              {/* Preview */}
              {quantity && !isNaN(parseInt(quantity)) && (
                <div className="bg-primary-50 p-4 rounded-lg">
                  <h4 className="font-semibold text-primary-800 mb-2">Preview</h4>
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span className="text-primary-700">Current Stock:</span>
                      <span className="font-medium">{inventory.quantity}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-primary-700">Adjustment:</span>
                      <span className="font-medium">
                        {adjustment === 'set' ? 'Set to' :
                         adjustment === 'add' ? 'Add' : 'Remove'} {quantity}
                      </span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-primary-200">
                      <span className="font-semibold text-primary-800">New Stock:</span>
                      <span className="font-bold text-primary-800">
                        {adjustment === 'set' ? parseInt(quantity) :
                         adjustment === 'add' ? inventory.quantity + parseInt(quantity) :
                         inventory.quantity - parseInt(quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Warning for low stock */}
              {inventory.quantity <= (inventory.lowStockThreshold || 5) && (
                <div className="bg-yellow-50 p-4 rounded-lg flex items-start space-x-3">
                  <ExclamationTriangleIcon className="h-5 w-5 text-yellow-600 mt-0.5" />
                  <div className="text-sm text-yellow-700">
                    <p className="font-medium">Low Stock Alert</p>
                    <p>Current stock is below the threshold. Consider restocking soon.</p>
                  </div>
                </div>
              )}

              {/* Form Actions */}
              <div className="flex space-x-4 pt-6">
                <button
                  type="button"
                  onClick={() => navigate(`/dashboard/shop/${shopId}/inventory`)}
                  className="flex-1 btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 btn-primary"
                >
                  {submitting ? (
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                      Updating...
                    </div>
                  ) : (
                    'Update Stock'
                  )}
                </button>
              </div>
            </form>

            {/* Threshold Info */}
            <div className="mt-6 pt-6 border-t">
              <div className="flex items-center justify-between text-sm">
                <span className="text-secondary-600">Low Stock Threshold:</span>
                <span className="font-medium">{inventory.lowStockThreshold || 5} units</span>
              </div>
              <div className="flex items-center justify-between text-sm mt-1">
                <span className="text-secondary-600">Reorder Point:</span>
                <span className="font-medium">{inventory.reorderPoint || 10} units</span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default UpdateInventory;