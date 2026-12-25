/**
 * @file src/components/CategoryIcon.tsx
 * @description Maps each ExpenseCategory enum value to a crisp Lucide icon.
 */

import {
  BedDouble,
  Car,
  MoreHorizontal,
  ShoppingBag,
  Ticket,
  Utensils,
} from 'lucide-react';
import { ExpenseCategory } from '../types/roadwallet';

interface CategoryIconProps {
  category: ExpenseCategory;
  className?: string;
}

export function CategoryIcon({ category, className = 'w-4 h-4' }: CategoryIconProps) {
  switch (category) {
    case ExpenseCategory.Transportation:
      return <Car className={className} aria-hidden="true" />;
    case ExpenseCategory.Lodging:
      return <BedDouble className={className} aria-hidden="true" />;
    case ExpenseCategory.Food:
      return <Utensils className={className} aria-hidden="true" />;
    case ExpenseCategory.Entertainment:
      return <Ticket className={className} aria-hidden="true" />;
    case ExpenseCategory.Shopping:
      return <ShoppingBag className={className} aria-hidden="true" />;
    case ExpenseCategory.Miscellaneous:
    default:
      return <MoreHorizontal className={className} aria-hidden="true" />;
  }
}
