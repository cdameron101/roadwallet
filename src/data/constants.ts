/**
 * @file src/data/constants.ts
 * @description Domain constants including category metadata, currency definitions,
 * traveler avatar palette, and the starter Pacific Coast trip dataset loaded
 * only when no prior RoadWallet record exists in localStorage.
 */

import { CurrencyOption, Expense, ExpenseCategory, Traveler, TripMeta } from '../types/roadwallet';

/**
 * Metadata and cohesive chart colors for every expense category.
 * Colors are tuned around RoadWallet's emerald, navy, and slate design language
 * while maintaining clear visual distinction across pie/donut slices and bars.
 */
export interface CategoryMeta {
  id: ExpenseCategory;
  label: string;
  shortLabel: string;
  description: string;
  color: string;
  /** Subtle tint used strictly for icon tiles / interactive filter accents */
  softBgClass: string;
  textClass: string;
}

export const CATEGORY_LIST: CategoryMeta[] = [
  {
    id: ExpenseCategory.Transportation,
    label: 'Transportation',
    shortLabel: 'Transit',
    description: 'Flights, fuel, rental cars, parking, and tolls',
    color: '#0f1e36', // Deep Navy
    softBgClass: 'bg-slate-100',
    textClass: 'text-[#0f1e36]',
  },
  {
    id: ExpenseCategory.Lodging,
    label: 'Lodging',
    shortLabel: 'Lodging',
    description: 'Hotels, cabins, vacation rentals, and campsites',
    color: '#059669', // Emerald 600
    softBgClass: 'bg-emerald-50',
    textClass: 'text-emerald-700',
  },
  {
    id: ExpenseCategory.Food,
    label: 'Food',
    shortLabel: 'Food',
    description: 'Restaurants, groceries, coffee stops, and snacks',
    color: '#0d9488', // Teal 600
    softBgClass: 'bg-teal-50',
    textClass: 'text-teal-700',
  },
  {
    id: ExpenseCategory.Entertainment,
    label: 'Entertainment',
    shortLabel: 'Activities',
    description: 'Tours, museum tickets, parks, and excursions',
    color: '#2b4f82', // Mid Navy
    softBgClass: 'bg-sky-50',
    textClass: 'text-[#1e3a63]',
  },
  {
    id: ExpenseCategory.Shopping,
    label: 'Shopping',
    shortLabel: 'Shopping',
    description: 'Souvenirs, travel gear, and essentials',
    color: '#34d399', // Emerald 400
    softBgClass: 'bg-emerald-50/70',
    textClass: 'text-emerald-800',
  },
  {
    id: ExpenseCategory.Miscellaneous,
    label: 'Miscellaneous',
    shortLabel: 'Misc',
    description: 'Tips, laundry, pharmacy, and unexpected fees',
    color: '#64748b', // Slate 500
    softBgClass: 'bg-slate-100',
    textClass: 'text-slate-600',
  },
];

export const CATEGORY_MAP: Record<ExpenseCategory, CategoryMeta> = CATEGORY_LIST.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<ExpenseCategory, CategoryMeta>,
);

/**
 * Curated currency choices formatted cleanly via Intl.NumberFormat.
 */
export const CURRENCY_OPTIONS: CurrencyOption[] = [
  { code: 'USD', symbol: '$', label: 'US Dollar (USD)', decimals: 2 },
  { code: 'EUR', symbol: '€', label: 'Euro (EUR)', decimals: 2 },
  { code: 'GBP', symbol: '£', label: 'British Pound (GBP)', decimals: 2 },
  { code: 'CAD', symbol: 'CA$', label: 'Canadian Dollar (CAD)', decimals: 2 },
  { code: 'AUD', symbol: 'A$', label: 'Australian Dollar (AUD)', decimals: 2 },
  { code: 'JPY', symbol: '¥', label: 'Japanese Yen (JPY)', decimals: 0 },
];

/**
 * Accessible, high-contrast swatch palette assigned sequentially to new travelers.
 */
export const TRAVELER_COLORS: string[] = [
  '#0f1e36', // Deep Navy
  '#059669', // Emerald
  '#1e3a63', // Royal Navy
  '#0d9488', // Deep Teal
  '#334155', // Slate 700
  '#047857', // Dark Emerald
  '#2563eb', // Cobalt Navy
  '#475569', // Cool Slate
];

/**
 * Default trip configuration used on first launch or after loading sample data.
 */
export const DEFAULT_TRIP_META: TripMeta = {
  name: 'Pacific Coast Drive',
  route: 'San Francisco to Santa Barbara',
  currencyCode: 'USD',
};

/**
 * Empty trip configuration restored after a confirmed Reset Trip action.
 */
export const EMPTY_TRIP_META: TripMeta = {
  name: 'New Trip',
  route: 'Add travelers and log your first expense',
  currencyCode: 'USD',
};

/**
 * Generates a realistic starter trip so first-time users immediately see charts,
 * balances, and minimum-transfer settlement instructions in action.
 */
export function createSampleTripData(): {
  tripMeta: TripMeta;
  travelers: Traveler[];
  expenses: Expense[];
} {
  const travelers: Traveler[] = [
    {
      id: 'trv-maya',
      name: 'Maya Patel',
      accentColor: TRAVELER_COLORS[0],
      createdAt: '2026-08-12T08:00:00.000Z',
    },
    {
      id: 'trv-daniel',
      name: 'Daniel Brooks',
      accentColor: TRAVELER_COLORS[1],
      createdAt: '2026-08-12T08:01:00.000Z',
    },
    {
      id: 'trv-claire',
      name: 'Claire Bennett',
      accentColor: TRAVELER_COLORS[2],
      createdAt: '2026-08-12T08:02:00.000Z',
    },
    {
      id: 'trv-noah',
      name: 'Noah Rivera',
      accentColor: TRAVELER_COLORS[3],
      createdAt: '2026-08-12T08:03:00.000Z',
    },
  ];

  const expenses: Expense[] = [
    {
      id: 'exp-1',
      title: 'Big Sur cliffside cabin (2 nights)',
      amount: 684.0,
      category: ExpenseCategory.Lodging,
      date: '2026-08-14',
      paidById: 'trv-maya',
      notes: 'Cleaning fee and ocean view deck included',
      createdAt: '2026-08-14T16:10:00.000Z',
    },
    {
      id: 'exp-2',
      title: 'SUV rental & insurance',
      amount: 412.5,
      category: ExpenseCategory.Transportation,
      date: '2026-08-14',
      paidById: 'trv-daniel',
      notes: 'Mid-size AWD pickup at SFO',
      createdAt: '2026-08-14T09:30:00.000Z',
    },
    {
      id: 'exp-3',
      title: 'Monterey harbor seafood dinner',
      amount: 218.4,
      category: ExpenseCategory.Food,
      date: '2026-08-14',
      paidById: 'trv-claire',
      notes: 'Shared starters and tip',
      createdAt: '2026-08-14T21:15:00.000Z',
    },
    {
      id: 'exp-4',
      title: 'Carmel grocery & road snacks',
      amount: 96.85,
      category: ExpenseCategory.Food,
      date: '2026-08-15',
      paidById: 'trv-noah',
      notes: 'Breakfast supplies, water, and trail mix',
      createdAt: '2026-08-15T10:00:00.000Z',
    },
    {
      id: 'exp-5',
      title: 'Coastal highway fuel refill',
      amount: 84.2,
      category: ExpenseCategory.Transportation,
      date: '2026-08-15',
      paidById: 'trv-daniel',
      notes: 'Full tank before Big Sur stretch',
      createdAt: '2026-08-15T13:20:00.000Z',
    },
    {
      id: 'exp-6',
      title: 'Monterey Bay Aquarium tickets',
      amount: 239.8,
      category: ExpenseCategory.Entertainment,
      date: '2026-08-15',
      paidById: 'trv-claire',
      notes: '4 adult general admission passes',
      createdAt: '2026-08-15T14:40:00.000Z',
    },
    {
      id: 'exp-7',
      title: 'Santa Barbara boutique hotel',
      amount: 468.0,
      category: ExpenseCategory.Lodging,
      date: '2026-08-16',
      paidById: 'trv-maya',
      notes: 'Two queen suites near State Street',
      createdAt: '2026-08-16T15:00:00.000Z',
    },
    {
      id: 'exp-8',
      title: 'Local ceramics & postcards',
      amount: 72.6,
      category: ExpenseCategory.Shopping,
      date: '2026-08-16',
      paidById: 'trv-noah',
      notes: 'Shared host gift and keepsakes',
      createdAt: '2026-08-16T17:30:00.000Z',
    },
    {
      id: 'exp-9',
      title: 'National park pass & parking',
      amount: 55.0,
      category: ExpenseCategory.Miscellaneous,
      date: '2026-08-16',
      paidById: 'trv-daniel',
      notes: 'Point Lobos entry and beach lot',
      createdAt: '2026-08-16T11:45:00.000Z',
    },
    {
      id: 'exp-10',
      title: 'Sunset patio brunch',
      amount: 146.25,
      category: ExpenseCategory.Food,
      date: '2026-08-17',
      paidById: 'trv-claire',
      notes: 'Coffee, pastries, and coastal plates',
      createdAt: '2026-08-17T10:35:00.000Z',
    },
  ];

  return {
    tripMeta: { ...DEFAULT_TRIP_META },
    travelers,
    expenses,
  };
}
