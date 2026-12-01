import { site } from "../lib/site";
import { PhoneIcon, ShieldIcon } from "./Icons";

/** Full-width red band right under the hero so "Home of the Lifetime Warranty" is the first thing below the photo. */
export default function WarrantyBanner() {
  return (
    <section aria-label={site.warranty} className="bg-clay px-4 py-10 text-white sm:px-6 sm:py-12">
      <div className="mx-auto flex max-w-[1300px] flex-col items-center gap-6 text-center md:flex-row md:justify-between md:text-left">
        <div className="flex flex-col items-center gap-4 md:flex-row md:gap-6">
          <ShieldIcon className="h-14 w-14 shrink-0 text-gold sm:h-16 sm:w-16" />
          <p className="display text-[clamp(2rem,5.5vw,4rem)] leading-none">{site.warranty}</p>
        </div>
        <a
          href={site.phoneHref}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-md bg-white px-7 py-3.5 font-[family-name:var(--font-oswald)] tracking-[0.06em] text-ink uppercase transition-colors hover:bg-ink hover:text-white"
        >
          <PhoneIcon className="h-4 w-4" />
          Ask about it: {site.phone}
        </a>
      </div>
    </section>
  );
}
