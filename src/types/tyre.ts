export type VehicleType = "bike" | "scooty";

export type VehicleFilter = "all" | VehicleType;

export type TyreCondition = "new" | "used";

export type TyrePosition = "front" | "rear" | "front_rear";

export type VapiArea = "Chala" | "GIDC" | "Gunjan" | "NH-48" | "Other";

export type PaymentMethod = "cash" | "upi";

export interface CustomerOrderDetails {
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
}

export interface InquiryItem {
  tyre: Tyre;
  quantity: number;
  includeFitting: boolean;
}

export type TyreDataSource = "api" | "cache" | "seed";

export interface FetchTyresResult {
  tyres: Tyre[];
  source: TyreDataSource;
  cachedAt: string | null;
}
