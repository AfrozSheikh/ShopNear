import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PageHeader } from '../../components/ui/Page';
import {
  PlusIcon,
  PencilIcon,
  TrashIcon,
  CheckCircleIcon,
  XCircleIcon,
  Squares2X2Icon,
} from '@heroicons/react/24/outline';
import { adminApi } from '../../api/admin';
import toast from 'react-hot-toast';
import { Skeleton, SkeletonScreen } from '../../components/ui/Skeleton';
import {
  FaScissors, FaWrench, FaShirt, FaBolt, FaDroplet, FaBroom,
  FaBook, FaHeartPulse, FaDumbbell, FaCamera, FaScrewdriverWrench
} from 'react-icons/fa6';

const CATEGORY_ICONS = {
  salon: FaScissors,
  repair: FaWrench,
  tailoring: FaShirt,
  electrical: FaBolt,
  plumbing: FaDroplet,
  cleaning: FaBroom,
  tutoring: FaBook,
  healthcare: FaHeartPulse,
  fitness: FaDumbbell,
  photography: FaCamera,
  other: FaScrewdriverWrench
};

const CategoriesManagement = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null);

  // Form State
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('other');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const res = await adminApi.getServiceCategories();
      setCategories(res.data.categories || []);
    } catch (error) {
      toast.error('Failed to load categories');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (category = null) => {
    if (category) {
      setSelectedCategory(category);
      setName(category.name);
      setDescription(category.description || '');
      setIcon(category.icon || 'other');
      setIsActive(category.isActive);
    } else {
      setSelectedCategory(null);
      setName('');
      setDescription('');
      setIcon('other');
      setIsActive(true);
    }
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Category name is required');
      return;
    }

    try {
      setSaving(true);
      const data = { name, description, icon, isActive };

      if (selectedCategory) {
        await adminApi.updateServiceCategory(selectedCategory._id, data);
        toast.success('Category updated successfully');
      } else {
        await adminApi.createServiceCategory(data);
        toast.success('Category created successfully');
      }
      
      fetchCategories();
      setShowModal(false);
    } catch (error) {
      const msg = error.response?.data?.message || 'Failed to save category';
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to deactivate this category? New services won\'t be able to select it.')) {
      return;
    }
    try {
      await adminApi.deleteServiceCategory(id);
      toast.success('Category deactivated successfully');
      fetchCategories();
    } catch (error) {
      toast.error('Failed to deactivate category');
    }
  };

  if (loading) return <CategoriesSkeleton />;

  return (
    <div className="pb-8">
      {/* Hero Header */}
      <PageHeader
        title="Service Categories"
        actions={
          <button
            onClick={() => handleOpenModal()}
            className="inline-flex items-center rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-700"
          >
            <PlusIcon className="mr-1.5 h-4 w-4" />
            Add
          </button>
        }
      />

      <div className="max-w-7xl mx-auto">
        <div className="bg-white rounded-2xl border border-secondary-200 shadow-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-secondary-50/70 border-b border-secondary-100">
                  <th className="px-6 py-4 text-xs font-bold text-secondary-500 uppercase tracking-widest">Icon</th>
                  <th className="px-6 py-4 text-xs font-bold text-secondary-500 uppercase tracking-widest">Name</th>
                  <th className="px-6 py-4 text-xs font-bold text-secondary-500 uppercase tracking-widest">Slug</th>
                  <th className="px-6 py-4 text-xs font-bold text-secondary-500 uppercase tracking-widest">Description</th>
                  <th className="px-6 py-4 text-xs font-bold text-secondary-500 uppercase tracking-widest">Status</th>
                  <th className="px-6 py-4 text-xs font-bold text-secondary-500 uppercase tracking-widest text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-secondary-100">
                {categories.map((category) => {
                  const IconComponent = CATEGORY_ICONS[category.icon] || FaScrewdriverWrench;
                  return (
                    <tr key={category._id} className="hover:bg-secondary-50/30 transition-colors">
                      <td className="px-6 py-4">
                        <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center text-primary-600 border border-primary-100">
                          <IconComponent size={18} />
                        </div>
                      </td>
                      <td className="px-6 py-4 font-bold text-secondary-900">{category.name}</td>
                      <td className="px-6 py-4 text-sm text-secondary-500 font-mono">{category.slug}</td>
                      <td className="px-6 py-4 text-sm text-secondary-600 max-w-xs truncate">{category.description || '-'}</td>
                      <td className="px-6 py-4">
                        {category.isActive ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-100">
                            <CheckCircleIcon className="h-4 w-4" /> Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-secondary-100 text-secondary-600 border border-secondary-200">
                            <XCircleIcon className="h-4 w-4" /> Inactive
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end space-x-2">
                          <button
                            onClick={() => handleOpenModal(category)}
                            className="p-2 text-secondary-500 hover:text-primary-600 hover:bg-primary-50 rounded-xl transition-all"
                            title="Edit Category"
                          >
                            <PencilIcon className="h-4 w-4" />
                          </button>
                          {category.isActive && (
                            <button
                              onClick={() => handleDelete(category._id)}
                              className="p-2 text-secondary-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all"
                              title="Deactivate Category"
                            >
                              <TrashIcon className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Create/Edit Modal */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-secondary-900/60 backdrop-blur-sm"
              onClick={() => setShowModal(false)}
            />

            {/* Content */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white rounded-2xl border border-secondary-100 shadow-2xl w-full max-w-lg overflow-hidden z-10"
            >
              <div className="px-6 py-5 border-b border-secondary-100 flex items-center justify-between bg-secondary-50/50">
                <h3 className="text-lg font-bold text-secondary-950">
                  {selectedCategory ? 'Edit Category' : 'Create New Category'}
                </h3>
                <button
                  onClick={() => setShowModal(false)}
                  className="text-secondary-400 hover:text-secondary-600 font-bold text-sm"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleSave} className="p-4 sm:p-6 space-y-4">
                {/* Category Name */}
                <div>
                  <label className="block text-xs font-bold text-secondary-500 uppercase tracking-widest mb-1.5">
                    Category Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Hairdressing, Pest Control, Plumber"
                    className="w-full px-4 py-2.5 rounded-xl border border-secondary-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 text-secondary-900 text-sm font-semibold outline-none"
                  />
                </div>

                {/* Description */}
                <div>
                  <label className="block text-xs font-bold text-secondary-500 uppercase tracking-widest mb-1.5">
                    Description
                  </label>
                  <textarea
                    rows="3"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Brief description of the services in this category"
                    className="w-full px-4 py-2.5 rounded-xl border border-secondary-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 text-secondary-900 text-sm font-semibold outline-none resize-none"
                  />
                </div>

                {/* Icon Selection */}
                <div>
                  <label className="block text-xs font-bold text-secondary-500 uppercase tracking-widest mb-1.5">
                    Visual Icon Group
                  </label>
                  <div className="grid grid-cols-4 gap-2.5 max-h-36 overflow-y-auto p-1 border border-secondary-100 rounded-xl bg-secondary-50/30">
                    {Object.keys(CATEGORY_ICONS).map((iconKey) => {
                      const IconComponent = CATEGORY_ICONS[iconKey];
                      return (
                        <button
                          key={iconKey}
                          type="button"
                          onClick={() => setIcon(iconKey)}
                          className={`flex flex-col items-center justify-center p-2 rounded-lg border text-xs font-bold capitalize transition-all ${
                            icon === iconKey
                              ? 'border-primary-500 bg-primary-50 text-primary-600 shadow-sm'
                              : 'border-secondary-100 bg-white text-secondary-600 hover:bg-secondary-50'
                          }`}
                        >
                          <IconComponent size={16} className="mb-1" />
                          <span>{iconKey}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Toggle Status */}
                <div className="flex items-center justify-between pt-2">
                  <div>
                    <span className="block text-xs font-bold text-secondary-500 uppercase tracking-widest">
                      Active Status
                    </span>
                    <span className="text-xs text-secondary-400">
                      Determine if users can see this in dropdown lists.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsActive(!isActive)}
                    className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors ${
                      isActive ? 'bg-emerald-500 justify-end' : 'bg-secondary-300 justify-start'
                    }`}
                  >
                    <motion.div layout className="bg-white w-4 h-4 rounded-full shadow-md" />
                  </button>
                </div>

                <div className="flex space-x-3 pt-4 border-t border-secondary-100">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="flex-1 py-3 border-2 border-secondary-200 hover:border-secondary-300 text-secondary-700 font-bold rounded-xl transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 py-3 bg-gradient-to-r from-primary-600 to-primary-600 text-white font-extrabold rounded-xl hover:shadow-lg transition-all disabled:opacity-50"
                  >
                    {saving ? 'Saving...' : 'Save Category'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

const CategoriesSkeleton = () => (
  <SkeletonScreen label="Loading categories">
    <div className="pb-8">
      <div className="mb-4 flex items-center gap-2 sm:mb-5">
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-bold text-secondary-900 sm:text-2xl">Service Categories</h1>
        </div>
        <Skeleton rounded="rounded-xl" className="h-10 w-20" />
      </div>
      <div className="max-w-7xl mx-auto">
        <div className="bg-white rounded-2xl border border-secondary-200 shadow-xl overflow-hidden">
          <div className="grid grid-cols-[3.5rem_1fr_auto] md:grid-cols-[4rem_1fr_1fr_1.5fr_1fr_6rem] gap-4 bg-secondary-50/70 border-b border-secondary-100 px-6 py-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className={`h-3 w-14 ${i > 1 && i < 5 ? 'hidden md:block' : ''}`} />
            ))}
          </div>
          <div className="divide-y divide-secondary-100">
            {Array.from({ length: 6 }).map((_, r) => (
              <div key={r} className="grid grid-cols-[3.5rem_1fr_auto] md:grid-cols-[4rem_1fr_1fr_1.5fr_1fr_6rem] items-center gap-4 px-6 py-4">
                <Skeleton rounded="rounded-xl" className="h-10 w-10" />
                <Skeleton className="h-4 w-28" />
                <Skeleton className="hidden md:block h-3.5 w-24" />
                <Skeleton className="hidden md:block h-3.5 w-4/5" />
                <Skeleton rounded="rounded-full" className="hidden md:block h-6 w-20" />
                <div className="flex justify-end gap-2">
                  <Skeleton rounded="rounded-xl" className="h-8 w-8" />
                  <Skeleton rounded="rounded-xl" className="h-8 w-8" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  </SkeletonScreen>
);

export default CategoriesManagement;
