// @ts-nocheck
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';
import toast from 'react-hot-toast';
import {
  PlusIcon,
  PencilIcon,
  TrashIcon,
  MagnifyingGlassIcon,
  XMarkIcon,
  PhotoIcon,
  CurrencyRupeeIcon,
  TagIcon,
  ArchiveBoxIcon,
  CubeTransparentIcon,
} from '@heroicons/react/24/outline';
import { PRODUCT_CATEGORIES } from '../../utils/constants';

function ShopProducts() {
  const { shopId } = useParams();
  const navigate = useNavigate();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const queryClient = useQueryClient();

  // Redirect if no shopId (they probably meant to go to their shops list)
  useEffect(() => {
    if (!shopId) {
      navigate('/dashboard/my-shops');
    }
  }, [shopId, navigate]);

  const { data: products, isLoading } = useQuery({
    queryKey: ['shop-products', shopId],
    queryFn: async () => {
      if (!shopId) return [];
      const response = await api.get(`/products/shop/${shopId}`);
      return response.data;
    },
    enabled: !!shopId,
  });

  const deleteMutation = useMutation({
    mutationFn: async (productId) => {
      await api.delete(`/products/${productId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['shop-products', shopId]);
      toast.success('Product deleted successfully');
    },
    onError: () => toast.error('Failed to delete product')
  });

  const handleDelete = (product) => {
    if (window.confirm(`Are you sure you want to delete ${product.name}?`)) {
      deleteMutation.mutate(product._id);
    }
  };

  const handleEdit = (product) => {
    setEditingProduct(product);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setEditingProduct(null);
    setIsModalOpen(false);
  };

  const normalizedSearch = searchTerm.toLowerCase();
  const filteredProducts = products?.filter((p) =>
    (p.name || '').toLowerCase().includes(normalizedSearch) ||
    (p.category || '').toLowerCase().includes(normalizedSearch)
  ) || [];

  if (isLoading) {
    return (
      <div className="min-h-screen bg-secondary-50">
        <div className="hero-gradient h-48" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-24 pb-12">
          <div className="animate-pulse space-y-6">
             <div className="h-12 bg-white/20 rounded-xl w-1/3 mb-10"></div>
             <div className="flex justify-between items-center mb-6">
                <div className="h-12 w-64 bg-white/50 rounded-xl"></div>
                <div className="h-12 w-32 bg-primary-200 rounded-xl"></div>
             </div>
             <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {[1, 2, 3, 4, 5, 6].map(i => <div key={i} className="h-72 bg-white rounded-3xl border border-secondary-100 shadow-sm" />)}
             </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-secondary-50 pb-10">
      
      {/* ═══════════════════════════════════════════════════════════
           HERO HEADER
         ═══════════════════════════════════════════════════════════ */}
      <div className="hero-gradient relative border-b border-white/10 pb-28 pt-10">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-0 left-[20%] w-72 h-72 bg-primary-500/20 rounded-full blur-3xl animate-float" />
          <div className="absolute bottom-[-10%] right-[10%] w-64 h-64 bg-primary-500/20 rounded-full blur-3xl animate-float-slow" />
          <div className="absolute inset-0 opacity-[0.05]" style={{ backgroundImage: 'radial-gradient(circle, white 1.5px, transparent 1.5px)', backgroundSize: '24px 24px' }} />
        </div>
        
        <div className="relative z-10 px-4 sm:px-6 lg:px-8">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white/95 text-xs font-bold uppercase tracking-wider mb-4 shadow-sm">
              <CubeTransparentIcon className="h-4 w-4 text-primary-300" />
              <span>Catalog Management</span>
            </div>
            <h1 className="text-3xl md:text-5xl font-extrabold text-white tracking-tight mb-2">Product Inventory</h1>
            <p className="text-white/80 text-sm max-w-xl font-medium mb-8">
              Maintain your listings, adjust pricing, and track stock across your digital storefront.
            </p>
          </motion.div>
        </div>
      </div>

      <div className="px-4 sm:px-6 lg:px-8 -mt-16 relative z-20 space-y-8">

        {/* ═══════════════════════════════════════════════════════════
             ACTION BAR / SEARCH
           ═══════════════════════════════════════════════════════════ */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white/90 backdrop-blur-xl p-4 rounded-2xl shadow-lg border border-white/40">
           <div className="relative w-full sm:w-96">
             <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
               <MagnifyingGlassIcon className="h-5 w-5 text-secondary-400" />
             </div>
             <input
               type="text"
               placeholder="Search by SKU, Name, or Category..."
               value={searchTerm}
               onChange={(e) => setSearchTerm(e.target.value)}
               className="block w-full pl-10 pr-3 py-3 border-secondary-200 rounded-xl leading-5 bg-secondary-50 placeholder-secondary-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors sm:text-sm font-bold shadow-inner"
             />
           </div>
           <button
             onClick={() => setIsModalOpen(true)}
             className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3 border border-transparent text-sm font-extrabold rounded-xl text-white bg-gradient-to-r from-primary-600 to-primary-600 hover:from-primary-500 hover:to-primary-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all"
           >
             <PlusIcon className="-ml-1 mr-2 h-5 w-5" />
             Register New Item
           </button>
        </motion.div>

        {/* ═══════════════════════════════════════════════════════════
             PRODUCT GRID
           ═══════════════════════════════════════════════════════════ */}
        {filteredProducts.length === 0 ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-24 bg-white rounded-3xl border border-secondary-200 shadow-sm relative overflow-hidden">
             <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-5 pointer-events-none mix-blend-multiply"></div>
             <div className="relative z-10 w-24 h-24 mx-auto bg-primary-50 rounded-full border border-primary-100 flex items-center justify-center mb-6 shadow-inner">
                <CubeTransparentIcon className="mx-auto h-12 w-12 text-primary-400" />
             </div>
             <h3 className="mt-2 text-xl font-extrabold text-secondary-900">No Listings Found</h3>
             <p className="mt-2 text-sm text-secondary-500 font-medium">Your digital shelves are looking empty. Add a product to begin.</p>
             <div className="mt-8 relative z-10">
               <button onClick={() => setIsModalOpen(true)} className="inline-flex items-center px-6 py-3 border border-transparent shadow-sm text-sm font-extrabold rounded-xl text-white bg-primary-600 hover:bg-primary-700 focus:outline-none transition-colors">
                 <PlusIcon className="-ml-1 mr-2 h-5 w-5" />
                 Launch First Product
               </button>
             </div>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-6">
            {filteredProducts.map((product, index) => (
              <motion.div
                key={product._id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.05 }}
                className="bg-white rounded-[2rem] border border-secondary-200 shadow-sm overflow-hidden hover:shadow-xl hover:border-primary-300 transition-all duration-300 group flex flex-col"
              >
                {/* Image Area */}
                <div className="aspect-[4/3] bg-secondary-100 relative overflow-hidden flex-shrink-0">
                  {product.images?.[0] ? (
                    <img src={product.images[0].url} alt={product.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-secondary-50">
                      <PhotoIcon className="h-12 w-12 text-secondary-300" />
                    </div>
                  )}
                  {/* Category Accent */}
                  <div className="absolute top-3 left-3 px-2 py-1 bg-white/90 backdrop-blur border border-white/50 rounded-lg text-[10px] font-black text-secondary-900 uppercase tracking-widest shadow-sm">
                    {product.category}
                  </div>
                  {/* Action Overlay */}
                  <div className="absolute inset-0 bg-primary-900/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-3 backdrop-blur-[2px]">
                    <button onClick={() => handleEdit(product)} className="w-10 h-10 bg-white text-primary-600 rounded-full flex items-center justify-center hover:bg-primary-50 transition-colors shadow-lg hover:scale-110">
                      <PencilIcon className="h-5 w-5" />
                    </button>
                    <button onClick={() => handleDelete(product)} className="w-10 h-10 bg-white text-red-600 rounded-full flex items-center justify-center hover:bg-red-50 transition-colors shadow-lg hover:scale-110">
                      <TrashIcon className="h-5 w-5" />
                    </button>
                  </div>
                </div>
                
                {/* Details */}
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-base font-extrabold text-secondary-900 mb-1 leading-tight group-hover:text-primary-700 transition-colors line-clamp-2">{product.name}</h3>
                    {product.isVegetarian !== undefined && (
                      <span className={`inline-block w-3 h-3 border-2 rounded-sm ${product.isVegetarian ? 'border-emerald-500 bg-emerald-100' : 'border-red-500 bg-red-100'} mb-2`}>
                        <div className={`w-1.5 h-1.5 rounded-full mx-auto mt-0.5 ${product.isVegetarian ? 'bg-emerald-500' : 'bg-red-500'}`} />
                      </span>
                    )}
                  </div>
                  
                  <div className="mt-4 pt-4 border-t border-secondary-100 flex items-end justify-between">
                    <div>
                      <p className="text-[10px] font-extrabold text-secondary-400 uppercase tracking-widest mb-0.5">Asset Value</p>
                      <p className="text-lg font-black text-primary-700 flex items-center">
                        ₹{product.price}
                      </p>
                    </div>
                    <div>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-widest ${
                        product.stock > 10 ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                        product.stock > 0 ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                        'bg-red-50 text-red-700 border border-red-200'
                      }`}>
                        {product.stock > 0 ? `${product.stock} Left` : 'Out of Stock'}
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}

      </div>

      {/* ═══════════════════════════════════════════════════════════
           MODAL PORTAL
         ═══════════════════════════════════════════════════════════ */}
      <AnimatePresence>
        {isModalOpen && (
          <AddEditProductModal
             isOpen={isModalOpen}
             onClose={handleCloseModal}
             shopId={shopId}
             product={editingProduct}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function AddEditProductModal({ isOpen, onClose, shopId, product }) {
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(false);
  const [images, setImages] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  
  const [formData, setFormData] = useState({
    name: product?.name || '',
    description: product?.description || '',
    price: product?.price || '',
    category: product?.category || '',
    stock: product?.stock || '',
    isVegetarian: product?.isVegetarian ?? true,
    ingredients: product?.ingredients?.join(', ') || ''
  });

  useEffect(() => {
    if (product?.images) {
      setImagePreviews(product.images.map(img => img.url));
    }
  }, [product]);

  const saveMutation = useMutation({
    mutationFn: async (data) => {
      const formPayload = new FormData();
      Object.keys(data).forEach(key => {
        if (key === 'ingredients' && data[key]) {
          data[key].split(',').forEach(item => formPayload.append('ingredients[]', item.trim()));
        } else if (key !== 'ingredients') {
          formPayload.append(key, data[key]);
        }
      });
      formPayload.append('shopId', shopId);
      images.forEach(image => formPayload.append('images', image));

      if (product) return api.put(`/products/${product._id}`, formPayload);
      return api.post('/products', formPayload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['shop-products', shopId]);
      toast.success(product ? 'Product updated successfully' : 'Product created successfully');
      onClose();
    },
    onError: (error) => toast.error(error.response?.data?.error || 'Failed to save product')
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!product && images.length === 0) return toast.error('At least 1 product image is required');
    saveMutation.mutate(formData);
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length + images.length + imagePreviews.length > 5) return toast.error('Max 5 images allowed');
    setImages([...images, ...files]);
    files.forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => setImagePreviews(prev => [...prev, reader.result]);
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (index) => {
    const isExistingImage = index < (product?.images?.length || 0);
    if (isExistingImage) return toast.error('Cannot remove existing images while editing yet.');
    const newIdx = index - (product?.images?.length || 0);
    setImages(images.filter((_, i) => i !== newIdx));
    setImagePreviews(imagePreviews.filter((_, i) => i !== index));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-secondary-900/60 backdrop-blur-sm" onClick={onClose} />
      
      <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="bg-secondary-50 rounded-3xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl relative z-10 border border-secondary-200">
        
        <div className="px-8 py-5 border-b border-secondary-200 bg-white flex justify-between items-center sticky top-0 z-20">
          <div>
            <h3 className="text-2xl font-black text-secondary-900">
              {product ? 'Edit Commodity' : 'Register New Commodity'}
            </h3>
            <p className="text-xs font-bold text-secondary-500 uppercase tracking-widest mt-1">Product Data Entry Terminal</p>
          </div>
          <button onClick={onClose} className="text-secondary-400 hover:bg-secondary-100 hover:text-secondary-900 p-2 rounded-full transition-colors border border-secondary-200 bg-secondary-50">
            <XMarkIcon className="h-6 w-6" />
          </button>
        </div>

        <div className="overflow-y-auto flex-1 p-8">
          <form id="product-form" onSubmit={handleSubmit} className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
               
               {/* Column 1: Core Details */}
               <div className="space-y-6">
                 <div className="bg-white p-6 rounded-2xl border border-secondary-200 shadow-sm relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-1.5 h-full bg-primary-500 rounded-full"></div>
                    <label className="block text-xs font-extrabold text-secondary-500 uppercase tracking-widest mb-4 flex items-center">
                       <TagIcon className="h-4 w-4 mr-2" /> Core Identifier
                    </label>
                    <div className="space-y-4">
                       <div>
                         <label className="block text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1">Commodity Name *</label>
                         <input type="text" required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="input-field bg-secondary-50 border-secondary-200 focus:bg-white text-secondary-900 font-bold" />
                       </div>
                       <div>
                         <label className="block text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1">Catalog Classification *</label>
                         <select required value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} className="input-field bg-secondary-50 border-secondary-200 focus:bg-white text-secondary-900 font-bold">
                           <option value="">-- Select --</option>
                           {PRODUCT_CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                         </select>
                       </div>
                    </div>
                 </div>

                 <div className="bg-white p-6 rounded-2xl border border-secondary-200 shadow-sm relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-1.5 h-full bg-emerald-500 rounded-full"></div>
                    <label className="block text-xs font-extrabold text-secondary-500 uppercase tracking-widest mb-4 flex items-center">
                       <CurrencyRupeeIcon className="h-4 w-4 mr-2" /> Metrics & Stock
                    </label>
                    <div className="grid grid-cols-2 gap-4">
                       <div>
                         <label className="block text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1">Price (₹) *</label>
                         <input type="number" min="0" required value={formData.price} onChange={e => setFormData({...formData, price: e.target.value})} className="input-field bg-secondary-50 border-secondary-200 focus:bg-white text-secondary-900 font-bold" />
                       </div>
                       <div>
                         <label className="block text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1">Initial Stock *</label>
                         <input type="number" min="0" required value={formData.stock} onChange={e => setFormData({...formData, stock: e.target.value})} className="input-field bg-secondary-50 border-secondary-200 focus:bg-white text-secondary-900 font-bold" />
                       </div>
                    </div>
                    <div className="mt-5 flex items-center justify-between p-3 bg-secondary-50 border border-secondary-100 rounded-xl">
                       <span className="text-sm font-bold text-secondary-700">Edible Configuration</span>
                       <label className="relative inline-flex items-center cursor-pointer">
                         <input type="checkbox" checked={formData.isVegetarian} onChange={e => setFormData({...formData, isVegetarian: e.target.checked})} className="sr-only peer" />
                         <div className="w-11 h-6 bg-red-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500 shadow-inner"></div>
                         <span className={`ml-3 text-[10px] font-black uppercase tracking-widest ${formData.isVegetarian ? 'text-emerald-600' : 'text-red-500'}`}>{formData.isVegetarian ? 'Veg' : 'Non-Veg'}</span>
                       </label>
                    </div>
                 </div>
               </div>

               {/* Column 2: Media & Extra */}
               <div className="space-y-6">
                 <div className="bg-white p-6 rounded-2xl border border-secondary-200 shadow-sm relative overflow-hidden h-[280px] flex flex-col">
                    <div className="absolute top-0 left-0 w-1.5 h-full bg-primary-500 rounded-full"></div>
                    <label className="block text-xs font-extrabold text-secondary-500 uppercase tracking-widest mb-4 flex items-center flex-shrink-0">
                       <PhotoIcon className="h-4 w-4 mr-2" /> Visual Assets
                    </label>
                    <div className="flex-1 overflow-y-auto custom-scrollbar pr-2">
                       <div className="grid grid-cols-3 gap-2 mb-3">
                         {imagePreviews.map((preview, index) => (
                           <div key={index} className="relative aspect-square border border-secondary-200 rounded-xl overflow-hidden group">
                             <img src={preview} alt="Preview" className="w-full h-full object-cover" />
                             <button type="button" onClick={() => removeImage(index)} className="absolute top-1 right-1 bg-red-500 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-lg">
                               <XMarkIcon className="h-3 w-3" />
                             </button>
                             <span className="absolute bottom-1 right-1 bg-black/60 text-white text-[8px] font-bold px-1 rounded">{index + 1}</span>
                           </div>
                         ))}
                         {imagePreviews.length < 5 && (
                           <label className="aspect-square border-2 border-dashed border-primary-200 bg-primary-50 rounded-xl flex items-center justify-center cursor-pointer hover:bg-primary-100 hover:border-primary-300 transition-colors">
                             <PhotoIcon className="h-6 w-6 text-primary-400" />
                             <input type="file" multiple accept="image/*" className="hidden" onChange={handleImageChange} />
                           </label>
                         )}
                       </div>
                       {!product && imagePreviews.length === 0 && <p className="text-[10px] font-black text-red-500 uppercase tracking-widest">* Required: 1+ Photo</p>}
                    </div>
                 </div>

                 <div className="bg-white p-6 rounded-2xl border border-secondary-200 shadow-sm relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-1.5 h-full bg-amber-500 rounded-full"></div>
                    <label className="block text-xs font-extrabold text-secondary-500 uppercase tracking-widest mb-4 flex items-center">
                       <ArchiveBoxIcon className="h-4 w-4 mr-2" /> Supplementary Data
                    </label>
                    <div className="space-y-4">
                       <div>
                         <label className="block text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1">Description Brief</label>
                         <textarea rows="2" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} className="input-field bg-secondary-50 border-secondary-200 focus:bg-white resize-none text-secondary-900 text-sm font-medium" placeholder="Short description..."></textarea>
                       </div>
                       <div>
                         <label className="block text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1">Ingredients (Comma Separated)</label>
                         <input type="text" value={formData.ingredients} onChange={e => setFormData({...formData, ingredients: e.target.value})} className="input-field bg-secondary-50 border-secondary-200 focus:bg-white text-secondary-900 font-bold" placeholder="Sugar, Milk, Cocoa..." />
                       </div>
                    </div>
                 </div>
               </div>

            </div>
          </form>
        </div>

        <div className="px-8 py-5 border-t border-secondary-200 bg-white flex justify-end items-center sticky bottom-0 z-20 shadow-[0_-10px_20px_-5px_rgba(0,0,0,0.05)]">
          <button type="button" onClick={onClose} className="mr-4 px-6 py-2.5 text-sm font-bold text-secondary-600 hover:bg-secondary-50 rounded-xl transition-colors">
            Discard Entry
          </button>
          <button type="submit" form="product-form" disabled={saveMutation.isLoading || (!product && imagePreviews.length === 0)} className="px-8 py-2.5 bg-gradient-to-r from-primary-600 to-primary-600 text-white text-sm font-extrabold rounded-xl shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all disabled:opacity-50 border border-primary-500">
            {saveMutation.isLoading ? 'Processing...' : 'Write to Database'}
          </button>
        </div>

      </motion.div>
    </div>
  );
}

export default ShopProducts;

