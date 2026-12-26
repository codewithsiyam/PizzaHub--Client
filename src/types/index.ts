export type UserRole = "customer" | "vendor" | "admin";
export type SubscriptionPlan = "free" | "premium";
export type MenuItemStatus = "pending" | "approved" | "rejected" | "inactive";
export type OrderStatus = "pending" | "accepted" | "rejected" | "cancelled";
export type PrepStage = "queued" | "baking" | "packed" | "out_for_delivery";
export type TransactionStatus = "pending" | "paid" | "failed" | "refunded" | "cancelled";

export const PREP_STAGES: PrepStage[] = ["queued", "baking", "packed", "out_for_delivery"];
export const PREP_STAGE_LABELS: Record<PrepStage, string> = {
  queued: "Queued in kitchen",
  baking: "Baking in the oven",
  packed: "Packed & sealed",
  out_for_delivery: "Out for delivery",
};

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

export interface MenuOptionChoice {
  id: string;
  label: string;
  priceDelta: number;
}

export interface MenuOptionGroup {
  id: string;
  name: string;
  required?: boolean;
  maxSelections?: number;
  choices: MenuOptionChoice[];
}

export interface VendorOffer {
  id: string;
  code: string;
  title: string;
  description?: string;
  kind: "percent" | "flat";
  value: number;
  minSubtotal?: number;
  active: boolean;
  expiresAt?: string | null;
}

export interface VendorStorefront {
  tagline?: string;
  story?: string;
  coverImage?: string;
  openTime?: string;
  closeTime?: string;
  closedDays?: number[];
  deliveryZones?: string[];
  instagram?: string;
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
  loyaltyPoints?: number;
  storefront?: VendorStorefront;
  offers?: VendorOffer[];
  autoAcceptOrders?: boolean;
  subscriptionPlan: SubscriptionPlan;
  subscriptionExpiresAt?: string | null;
  createdAt?: string | null;
}

export interface MenuItemReview {
  id: string;
  customerId: string;
  customerName: string;
  rating: number;
  comment: string;
  verified?: boolean;
  createdAt: string;
  vendorReply?: {
    text: string;
    createdAt: string;
  } | null;
}

export interface MenuModerationEvent {
  status: MenuItemStatus;
  note?: string;
  timestamp: string;
  actorRole: UserRole | "system";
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
  moderationHistory?: MenuModerationEvent[];
  options?: MenuOptionGroup[];
  calories?: number;
  allergens?: string[];
  ingredients?: string[];
  soldOutDates?: string[];
  createdAt: string;
  updatedAt: string;
  vendor?: {
    id: string;
    name: string;
    businessName: string;
    subscriptionPlan: SubscriptionPlan;
    image?: string;
    isOpen?: boolean;
    tagline?: string;
    offers?: VendorOffer[];
  };
}

export interface OrderStatusHistoryEntry {
  status: OrderStatus;
  timestamp: string;
  actorRole: UserRole | "system";
  note?: string;
}

export interface OrderSelectedOption {
  groupName: string;
  choiceLabel: string;
  priceDelta: number;
}

export interface OrderItemSnapshot {
  itemId: string;
  itemName: string;
  image?: string;
  quantity: number;
  unitPrice: number;
  lineSubtotal: number;
  selectedOptions?: OrderSelectedOption[];
}

export interface OrderGiftInfo {
  recipientName?: string;
  recipientPhone?: string;
  note?: string;
  hidePrices?: boolean;
}

export interface PrepStageHistoryEntry {
  stage: PrepStage;
  timestamp: string;
  actorRole: UserRole | "system";
}

export interface OrderMessage {
  id: string;
  senderRole: UserRole;
  senderName: string;
  text: string;
  createdAt: string;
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
  total?: number;
  itemsSubtotal?: number;
  discount?: number;
  offerDiscount?: number;
  offerCode?: string;
  offerTitle?: string;
  pointsRedeemed?: number;
  pointsDiscount?: number;
  pointsEarned?: number;
  pointsRefunded?: boolean;
  loyaltyAwarded?: boolean;
  paymentMethod?: "cod" | "stripe";
  paymentStatus?: "unpaid" | "collected" | "paid";
  deliveryDate: string;
  deliverySlot?: string;
  deliveryAddress: string;
  message: string;
  gift?: OrderGiftInfo;
  status: OrderStatus;
  prepStage?: PrepStage;
  prepStageHistory?: PrepStageHistoryEntry[];
  messages?: OrderMessage[];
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
