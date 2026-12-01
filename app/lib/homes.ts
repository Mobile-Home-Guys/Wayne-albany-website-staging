/**
 * Home models offered by Wayne Frier Home Center of Albany, transferred from the New Homes listings on
 * waynefrierhomesalbany.com. Photos are self-hosted under /public/homes/<slug>/.
 */
import raw from "./homes.json";

export type Section = "Single wide" | "Double wide" | "Triple wide";

/** Series and finish categories, as the dealership groups its New Homes listings. */
export const SERIES = [
  "Plantation Series",
  "Signature Oak Series",
  "Classic Oak Series",
  "Suwannee Valley",
  "Runner SS",
  "Runner Series",
  "Deluxe Drywall",
  "Painted Sheetrock",
] as const;

export type Series = (typeof SERIES)[number];

export type Home = {
  slug: string;
  name: string;
  beds: number;
  baths: number;
  sqft: number;
  section: Section | null;
  series: Series[];
  /** Listing photos; the first is the cover. */
  images: string[];
  /** Matterport 3D tour id, when the dealership has one for this model. */
  tour: string | null;
  /** Floor plan drawing with elevation, room sizes and model number. */
  floorPlan: string | null;
  /** Clearance price in dollars, shown only once the dealership confirms it. */
  price?: number;
};

/**
 * Homes in the Clearance Sale, in the order the dealership listed them (Dec 1, 2026). The Gunner sold and
 * came off. Prices aren't published yet, so the section asks buyers to call.
 */
export const CLEARANCE_SALE = ["trenton", "messi", "boulder", "horizon", "monster-mansion", "buck-creek", "tswift"];

/** Confirmed clearance prices by slug. Empty until the dealership signs off on prices for the site. */
const CLEARANCE_PRICES: Record<string, number> = {};

export const homes: Home[] = (raw as Omit<Home, "price">[]).map((h) => ({
  ...h,
  price: CLEARANCE_PRICES[h.slug],
}));

/**
 * The dealership's "Phenomenal Five" Plantation Series showcase, as grouped on the old site.
 * The old list had only four; Blakely is the fifth Plantation Series home in homes.json.
 */
export const PHENOMENAL_FIVE = ["arlington", "biltmore", "saddlebrook", "bradford", "blakely"];

export const getHome = (slug: string) => homes.find((h) => h.slug === slug);

/** Homes in the Clearance Sale, shown on the home page and the Specials page. */
export const clearance: Home[] = CLEARANCE_SALE.flatMap((slug) => getHome(slug) ?? []);

export const isClearance = (slug: string) => CLEARANCE_SALE.includes(slug);

export const cover = (h: Home) => h.images[0];

export const specs = (h: Home) => `${h.beds} bed · ${h.baths} bath · ${h.sqft.toLocaleString("en-US")} sq ft`;

/** Descriptive alt text for a home's listing photo. */
export const homeAlt = (h: Home) =>
  `The ${h.name}, a ${h.beds}-bedroom, ${h.baths}-bath, ${h.sqft.toLocaleString("en-US")} sq ft manufactured home`;
