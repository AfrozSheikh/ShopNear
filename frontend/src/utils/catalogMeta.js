import {
  FaCartShopping, FaMicrochip, FaShirt, FaHeartPulse, FaBaby,
  FaUtensils, FaScissors, FaBookOpen, FaHammer, FaStore,
  FaWrench, FaBolt, FaDroplet, FaBroom, FaBook, FaDumbbell,
  FaCamera, FaScrewdriverWrench,
} from 'react-icons/fa6';
import { BUSINESS_CATEGORIES } from './constants';

export const getCategoryLabel = (cat) =>
  BUSINESS_CATEGORIES.find((c) => c.value === cat)?.label || cat || '';

export const CATEGORY_GROUP_ICONS = {
  essentials: FaCartShopping,
  electronics_mobile: FaMicrochip,
  fashion_lifestyle: FaShirt,
  health_wellness: FaHeartPulse,
  baby_kids: FaBaby,
  food_drink: FaUtensils,
  beauty_salon: FaScissors,
  books_stationery: FaBookOpen,
  home_hardware: FaHammer,
  speciality: FaStore,
};

export const CATEGORY_GROUP_STYLES = {
  essentials: {
    tile: 'bg-emerald-50 text-emerald-700 border-emerald-100 hover:border-emerald-300',
    iconBg: '#ecfdf5',
    iconColor: '#059669',
    badge: 'bg-emerald-100 text-emerald-800',
  },
  electronics_mobile: {
    tile: 'bg-blue-50 text-blue-700 border-blue-100 hover:border-blue-300',
    iconBg: '#eff6ff',
    iconColor: '#1d4ed8',
    badge: 'bg-blue-100 text-blue-800',
  },
  fashion_lifestyle: {
    tile: 'bg-rose-50 text-rose-700 border-rose-100 hover:border-rose-300',
    iconBg: '#fff1f2',
    iconColor: '#be123c',
    badge: 'bg-rose-100 text-rose-800',
  },
  health_wellness: {
    tile: 'bg-teal-50 text-teal-700 border-teal-100 hover:border-teal-300',
    iconBg: '#f0fdfa',
    iconColor: '#0f766e',
    badge: 'bg-teal-100 text-teal-800',
  },
  baby_kids: {
    tile: 'bg-pink-50 text-pink-700 border-pink-100 hover:border-pink-300',
    iconBg: '#fdf2f8',
    iconColor: '#be185d',
    badge: 'bg-pink-100 text-pink-800',
  },
  food_drink: {
    tile: 'bg-orange-50 text-orange-700 border-orange-100 hover:border-orange-300',
    iconBg: '#fff7ed',
    iconColor: '#c2410c',
    badge: 'bg-orange-100 text-orange-800',
  },
  beauty_salon: {
    tile: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-100 hover:border-fuchsia-300',
    iconBg: '#fdf4ff',
    iconColor: '#a21caf',
    badge: 'bg-fuchsia-100 text-fuchsia-800',
  },
  books_stationery: {
    tile: 'bg-indigo-50 text-indigo-700 border-indigo-100 hover:border-indigo-300',
    iconBg: '#eef2ff',
    iconColor: '#4338ca',
    badge: 'bg-indigo-100 text-indigo-800',
  },
  home_hardware: {
    tile: 'bg-amber-50 text-amber-800 border-amber-100 hover:border-amber-300',
    iconBg: '#fffbeb',
    iconColor: '#b45309',
    badge: 'bg-amber-100 text-amber-900',
  },
  speciality: {
    tile: 'bg-slate-100 text-slate-700 border-slate-200 hover:border-slate-300',
    iconBg: '#f1f5f9',
    iconColor: '#334155',
    badge: 'bg-slate-200 text-slate-800',
  },
};

export const SERVICE_META = {
  salon: { Icon: FaScissors, bg: '#fdf4ff', text: '#a21caf', label: 'Salon' },
  repair: { Icon: FaWrench, bg: '#fffbeb', text: '#b45309', label: 'Repair' },
  tailoring: { Icon: FaShirt, bg: '#faf5ff', text: '#7e22ce', label: 'Tailoring' },
  electrical: { Icon: FaBolt, bg: '#fefce8', text: '#854d0e', label: 'Electrical' },
  plumbing: { Icon: FaDroplet, bg: '#fff7ed', text: '#c2410c', label: 'Plumbing' },
  cleaning: { Icon: FaBroom, bg: '#f0fdfa', text: '#0f766e', label: 'Cleaning' },
  tutoring: { Icon: FaBook, bg: '#eef2ff', text: '#4338ca', label: 'Tutoring' },
  healthcare: { Icon: FaHeartPulse, bg: '#fff1f2', text: '#be123c', label: 'Healthcare' },
  fitness: { Icon: FaDumbbell, bg: '#fff7ed', text: '#c2410c', label: 'Fitness' },
  photography: { Icon: FaCamera, bg: '#ecfdf5', text: '#047857', label: 'Photography' },
  other: { Icon: FaScrewdriverWrench, bg: '#f8fafc', text: '#475569', label: 'Other' },
};

export const getServiceMeta = (serviceOrKey) => {
  const key =
    typeof serviceOrKey === 'string'
      ? serviceOrKey
      : serviceOrKey?.categoryDetails?.icon || serviceOrKey?.category;
  return SERVICE_META[key] || SERVICE_META.other;
};
