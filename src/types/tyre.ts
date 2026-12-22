export type VehicleType = "bike" | "scooty";

export type VehicleFilter = "all" | VehicleType;

export type TyreCondition = "new" | "used" | "remold";

export type TyrePosition = "front" | "rear" | "front_rear";

/** Dynamic Vapi service area name from `/api/shop/config` (with bundled defaults). */
export type VapiArea = string;

export type PaymentMethod = "cash" | "upi";

export type FulfillmentMode = "shop" | "deliver";

export interface CustomerOrderDetails {
  fulfillment: FulfillmentMode;
  area: VapiArea | null;
  address: string;
  name: string;
  paymentMethod: PaymentMethod | null;
}

export interface TyreSpecs {
  dotCode?: string;
  cpkmEstimate?: string;
  loadSpeedIndex?: string;
  warranty?: string;
  rimDiameterInch?: number;
}

export interface Tyre {
  id: string;
  brand: "MRF" | "TVS Eurogrip" | "CEAT" | "Apollo" | string;
  model: string;
  size: string;
  vehicleType: VehicleType;
  position: TyrePosition;
  tubeless: boolean;
  condition: TyreCondition;
  /** Price in INR. Null or 0 triggers the "Ask Price" quote badge. */
  price: number | null;
  /** Optional MRP / original price in INR used to compute real savings. */
  mrp?: number | null;
  /** Optional short offer badge text from the shop (e.g., "Free fitting in Vapi"). */
  offerText?: string | null;
  inStock: boolean;
  /** Optional product photo URL; cards gracefully fall back to a tread emblem. */
  imageUrl?: string | null;
  /** Short popular vehicle compatibility hint (e.g., "Activa · Jupiter · Access"). */
  popularFitment?: string;
  /** Optional fitting charge in INR if the user toggles fitting add-on. */
  fittingFee?: number;
  specs?: TyreSpecs;
  updatedAt?: string;
}

export interface InquiryItem {
  tyre: Tyre;
  quantity: number;
  includeFitting: boolean;
}

export type TyreDataSource = "api" | "cache" | "empty";

export interface CatalogMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  counts?: {
    all: number;
    bike: number;
    scooty: number;
  };
  lastCatalogUpdate?: string;
}

export interface FetchTyresResult {
  tyres: Tyre[];
  source: TyreDataSource;
  cachedAt: string | null;
  error?: string | null;
}

export interface ShopHoursBlock {
  daysLabel: string;
  isClosed: boolean;
  openMinutes: number;
  closeMinutes: number;
  openLabel: string;
  closeLabel: string;
  rangeLabel: string;
}

export interface ShopHolidayOverride {
  date: string;
  isClosed?: boolean;
  label?: string;
  openMinutes?: number;
  closeMinutes?: number;
  openLabel?: string;
  closeLabel?: string;
}

export interface ShopOpeningHours {
  timeZone: string;
  summary: string;
  isPlaceholder?: boolean;
  monSat: ShopHoursBlock;
  sunday: ShopHoursBlock;
  holidayOverrides: ShopHolidayOverride[];
}

export interface ShopPerksConfig {
  defaultFittingFeeInr: number;
  freeFittingTyreThreshold: number | null;
}

export interface ShopCopyConfig {
  bagPaymentNote: string;
}

export interface ShopConfig {
  name: string;
  city: string;
  whatsappDigits: string;
  phoneDigits: string;
  displayPhone: string;
  address: string;
  mapUrl: string;
  googleReviewUrl: string;
  openingHours: ShopOpeningHours;
  serviceAreas: string[];
  perks: ShopPerksConfig;
  copy: ShopCopyConfig;
  updatedAt?: string;
}

export interface ShopOpenStatus {
  isOpen: boolean;
  label: string;
  reason?: "outside_hours" | "scheduled_closed" | "holiday" | null;
  serverTime?: string;
  nextChangeAt?: string | null;
}

export interface BagValidationItem {
  tyreId: string;
  exists: boolean;
  inStock: boolean;
  priceChanged: boolean;
  previousPrice: number | null;
  currentPrice: number | null;
  currentMrp: number | null;
  currentFittingFee: number | null;
  tyre: Tyre | null;
}

export interface BagValidationResult {
  valid: boolean;
  items: BagValidationItem[];
  warnings: string[];
}

export interface CreateInquiryResponse {
  id: string;
  inquiryCode: string;
  status: string;
  whatsappMessage: string;
  createdAt: string;
}

export type QuoteInquiryType = "ask_price" | "size_help";

export type QuoteSourceScreen =
  | "catalog_card"
  | "tyre_detail_sheet"
  | "shop_screen";
