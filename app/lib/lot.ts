/**
 * Models shown as "On our lot" across the site, from Leon's live lot map dated 11-23-2026, in lot-number order.
 *
 * Homes on the map with no photos or specs on the site yet (Sawgrass, Defender, Daytona, Texan, Flex, Escalade)
 * are left out until their listings are added. Trade-ins on the map aren't listed here either.
 */
import { getHome, type Home } from "./homes";

export const LOT_UPDATED = "November 2026";

const LOT_SLUGS = [
  "flash", // #4
  "trenton", // #5
  "spark", // #6
  "curry", // #7
  "mj", // #8
  "rock", // #9
  "messi", // #10
  "boulder", // #13
  "monster-mansion", // #14
  "horizon", // #16
  "tremor", // #19
  "quail-ridge", // #20
  "mahomes", // #21
  "cedar-river", // #22
  "buck-creek", // #23
  "ace", // #25
  "tswift", // #26
  "slugger", // #29
];

export const lot: Home[] = LOT_SLUGS.flatMap((slug) => getHome(slug) ?? []);

export const isOnLot = (slug: string) => LOT_SLUGS.includes(slug);
