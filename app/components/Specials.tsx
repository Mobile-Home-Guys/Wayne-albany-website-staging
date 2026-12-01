import Link from "next/link";
import { clearance } from "../lib/homes";
import { site } from "../lib/site";
import HomeCard from "./HomeCard";
import { ArrowRight, PhoneIcon } from "./Icons";
import Reveal from "./Reveal";

/** Home-page Clearance Sale: the homes the dealership has put on clearance, with a call for pricing. */
export default function Specials() {
  if (!clearance.length) return null;
  return (
    <section id="specials" className="scroll-mt-28 bg-band px-4 py-28 sm:px-6">
      <div className="mx-auto flex max-w-[1300px] flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <Reveal as="p" className="kicker">
            Santa Specials
          </Reveal>
          <Reveal as="h2" delay={80} className="display mt-4 text-[clamp(2.4rem,5vw,3.8rem)]">
            Clearance Sale
          </Reveal>
          <Reveal as="p" delay={160} className="mt-4 max-w-2xl text-lg text-muted">
            {`These ${clearance.length} homes are on clearance at ${site.address.street}.`} Call {site.phone} for
            clearance pricing, or stop by and walk through them.
          </Reveal>
        </div>
        <Reveal delay={200} className="flex flex-col gap-3 sm:flex-row">
          <a
            href={site.phoneHref}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-clay px-6 py-3.5 font-[family-name:var(--font-oswald)] tracking-[0.06em] text-white uppercase transition-colors hover:bg-clay-dark"
          >
            <PhoneIcon className="h-4 w-4" />
            {site.phone}
          </a>
          <Link
            href="/specials"
            className="group inline-flex items-center justify-center gap-2 rounded-md border-2 border-ink px-6 py-3 font-[family-name:var(--font-oswald)] tracking-[0.06em] text-ink uppercase transition-colors hover:bg-ink hover:text-white"
          >
            All specials
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </Reveal>
      </div>

      <div className="mx-auto mt-14 grid max-w-[1300px] gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {clearance.map((h, i) => (
          <Reveal key={h.slug} delay={(i % 4) * 90}>
            <HomeCard home={h} sizes="(min-width: 1024px) 310px, (min-width: 640px) 50vw, 100vw" />
          </Reveal>
        ))}
      </div>
    </section>
  );
}
