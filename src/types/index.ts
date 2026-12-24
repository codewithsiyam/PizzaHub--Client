export type UserRole = "customer" | "vendor" | "admin";
export type SubscriptionPlan = "free" | "premium";
export type MenuItemStatus = "pending" | "approved" | "rejected" | "inactive";
export type OrderStatus = "pending" | "accepted" | "rejected" | "cancelled";
export type TransactionStatus = "pending" | "paid" | "failed" | "refunded" | "cancelled";

export const PIZZA_CATEGORIES = [
  "Classic Pizzas",
  "Vegetarian Pizzas",
  "Meat Lovers",
  "Specialty / Gourmet Pizzas",
  "Sides & Appetizers",
  "Beverages & Desserts",
] as const;

export type PizzaCategory = (typeof PIZZA_CATEGORIES)[number];

export interface AddressEntry {
  id: string;
  label: string;
  line: string;
  phone?: string;
  isDefault?: boolean;
}

export interface AppUser {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  role: UserRole;
  isBlocked: boolean;
  businessName?: string | null;
  phone?: string | null;
  addresses?: AddressEntry[];
  subscriptionPlan: SubscriptionPlan;
  subscriptionExpiresAt?: string | null;
}

export interface MenuItemReview {
  id: string;
  customerId: string;
  customerName: string;
  rating: number;
  comment: string;
  verified?: boolean;
  createdAt: string;
}

export interface MenuItem {
  id: string;
  vendorId: string;
  itemName: string;
  category: PizzaCategory;
  description: string;
  price: number;
  location: string;
  images: string[];
  status: MenuItemStatus;
  prepTimeMinutes?: number;
  isVegetarian?: boolean;
  isSpicy?: boolean;
  rating?: number;
  ratingCount?: number;
  reviews?: MenuItemReview[];
  moderationNote?: string;
  createdAt: string;
  updatedAt: string;
  vendor?: {
    id: string;
    name: string;
    businessName: string;
    subscriptionPlan: SubscriptionPlan;
    image?: string;
  };
}

export interface OrderStatusHistoryEntry {
  status: OrderStatus;
  timestamp: string;
  actorRole: UserRole | "system";
  note?: string;
}

export interface OrderItemSnapshot {
  itemId: string;
  itemName: string;
  image?: string;
  quantity: number;
  unitPrice: number;
  lineSubtotal: number;
}

export interface Order {
  id: string;
  itemId: string;
  vendorId: string;
  customerId: string;
  items?: OrderItemSnapshot[];
  quantity?: number;
  unitPrice?: number;
  subtotal?: number;
  paymentMethod?: "cod";
  paymentStatus?: "unpaid" | "collected";
  deliveryDate: string;
  deliveryAddress: string;
  message: string;
  status: OrderStatus;
  statusHistory: OrderStatusHistoryEntry[];
  createdAt: string;
  updatedAt: string;
  item?: {
    id: string;
    itemName: string;
    price: number;
    category: PizzaCategory;
    images: string[];
    location?: string;
  } | null;
  vendor?: {
    id: string;
    name: string;
    businessName: string;
    subscriptionPlan: SubscriptionPlan;
  } | null;
  customer?: {
    id: string;
    name: string;
    email: string;
    image?: string;
  } | null;
}

export interface Transaction {
  id: string;
  vendorId: string;
  plan: "premium";
  amount: number;
  currency: string;
  stripeSessionId: string;
  stripeSubscriptionId?: string | null;
  status: TransactionStatus;
  createdAt: string;
  updatedAt: string;
  vendor?: {
    id: string;
    name: string;
    email: string;
    businessName: string;
  } | null;
}
