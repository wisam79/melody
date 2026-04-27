export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  images?: string[]; // Array of additional image URLs
  stock: number;
  category?: string;
  rating?: number;
  reviewCount?: number;
  isHidden?: boolean; // Added for quick hide/show feature
  createdAt: number | Date | { toDate: () => Date; seconds: number };
}

export interface OrderItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  imageUrl?: string;
  stock?: number;
}

export interface Order {
  id: string;
  customerName: string;
  phoneNumber: string;
  governorate: string;
  address?: string;
  notes?: string;
  totalPrice: number;
  status: 'new' | 'packing' | 'shipped' | 'delivered' | 'cancelled';
  items: OrderItem[];
  createdAt: number | Date | { toDate: () => Date; seconds: number };
}

/** Format a number as Iraqi Dinar */
export function formatPrice(amount: number): string {
  return new Intl.NumberFormat('ar-IQ').format(amount);
}

/** Check if a product was created in the last N days */
export function isNewProduct(createdAt: Product['createdAt'], days = 7): boolean {
  try {
    const date = typeof createdAt === 'object' && 'toDate' in createdAt
      ? (createdAt as { toDate: () => Date }).toDate()
      : new Date(createdAt as number | Date);
    const diff = (Date.now() - date.getTime()) / (1000 * 60 * 60 * 24);
    return diff <= days;
  } catch {
    return false;
  }
}

/** Convert Firestore Timestamp or Date to a JS Date */
export function toDate(val: Product['createdAt']): Date {
  if (typeof val === 'object' && val !== null && 'toDate' in val) {
    return (val as { toDate: () => Date }).toDate();
  }
  return new Date(val as number | Date);
}
