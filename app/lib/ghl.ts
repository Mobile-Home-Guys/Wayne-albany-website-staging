/**
 * The one place a lead leaves this site — server only (imported by the
 * quote route and the designer's Server Actions, never by a client
 * component).
 *
 * Same shape as the agency's other dealer sites (Honey Bee, Korte, Waycross):
 *
 *   1. GoHighLevel, when a token and the location are set. The contact is
 *      upserted with no tags (on an existing contact the upsert would replace
 *      every tag it already has), then the tags are added through the tag
 *      endpoint: `website`, `website-<form>` and whatever the form adds (the
 *      designer's `customizer-lead`, `tier-…`, `home-…`…). The lead tag is
 *      removed and re-added on a finished lead, because GHL fires "Contact
 *      Tag Added" on the change, not the state, so a returning visitor would
 *      otherwise start no workflow. The request is written as a note.
 *   2. `LEAD_WEBHOOK_URL`, when set: the JSON the site has always posted
 *      there. A second copy.
 *   3. Neither, or both failed: the lead is written to the server log and the
 *      visitor is told it failed and given the phone number — never a
 *      success nobody will follow up.
 *
 * Configuration:
 *   GHL_API_TOKEN     Private Integration Token (`pit-...`) for Wayne Frier
 *   (or GHL_API_KEY)  Albany's sub-account, contacts read/write.
 *   GHL_LOCATION_ID   That sub-account's location id. Required: none is
 *                     hard-coded here.
 *   GHL_LEAD_TAG      Defaults to `MHG_WEBSITE_LEAD`; empty switches it off.
 *   LEAD_WEBHOOK_URL  Optional second copy (e.g. a Zapier hook).
 */

const API = "https://services.leadconnectorhq.com";
const VERSION = "2021-07-28";

export type SiteLead = {
  /** Short form id; becomes the `website-<form>` tag. */
  form: string;
  /** Human label for the contact's source in GHL. */
  source: string;
  name: string;
  email?: string;
  phone?: string;
  /** Lines written into the contact note, label → value. Empty values are skipped. */
  details: Record<string, string | undefined>;
  /** Tags on top of `website` and `website-<form>`. */
  tags?: string[];
  /**
   * False for a submission that is not yet the finished lead (a saved
   * build): tagged, but the lead tag is not cycled, so the workflow fires
   * once, when the buyer sends it.
   */
  final?: boolean;
  /** The JSON posted to LEAD_WEBHOOK_URL; defaults to the lead itself. */
  webhookBody?: Record<string, unknown>;
};

export type DeliveryResult = { ok: boolean; delivered: string[]; contactId?: string };

const token = () => (process.env.GHL_API_TOKEN ?? process.env.GHL_API_KEY)?.trim();
const locationId = () => process.env.GHL_LOCATION_ID?.trim();
export const ghlConfigured = () => Boolean(token() && locationId());

const leadTag = () =>
  process.env.GHL_LEAD_TAG === undefined ? "MHG_WEBSITE_LEAD" : process.env.GHL_LEAD_TAG.trim();

type Json = Record<string, unknown>;

async function call(path: string, method: string, body?: Json): Promise<Json> {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token()}`,
      Version: VERSION,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(10_000),
    cache: "no-store",
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`GHL ${method} ${path} → ${res.status} ${text.slice(0, 500)}`);
  return text ? (JSON.parse(text) as Json) : {};
}

/** GHL wants E.164. Ten digits is a US number; eleven starting with 1 too. */
function e164(phone: string): string | undefined {
  const d = phone.replace(/\D/g, "");
  if (d.length === 10) return `+1${d}`;
  if (d.length === 11 && d.startsWith("1")) return `+${d}`;
  return undefined;
}

function splitName(full: string): { firstName: string; lastName?: string } {
  const parts = full.trim().split(/\s+/);
  const firstName = parts.shift() ?? "";
  return parts.length ? { firstName, lastName: parts.join(" ") } : { firstName };
}

/** Remove, then add, the lead tag so a returning contact still starts a workflow. */
async function cycleLeadTag(contactId: string, isNew: boolean, existing: string[]) {
  const tag = leadTag();
  if (!tag) return;
  const mayHaveIt =
    !isNew && (existing.length === 0 || existing.some((t) => t.toLowerCase() === tag.toLowerCase()));
  if (mayHaveIt) {
    await call(`/contacts/${contactId}/tags`, "DELETE", { tags: [tag] }).catch((err) =>
      console.warn("[ghl] could not remove the lead tag before re-adding it", err),
    );
  }
  await call(`/contacts/${contactId}/tags`, "POST", { tags: [tag] });
}

function noteBody(lead: SiteLead): string {
  const lines = [`Website: ${lead.source}`];
  if (lead.phone) lines.push(`Phone as typed: ${lead.phone}`);
  for (const [label, value] of Object.entries(lead.details)) {
    if (value) lines.push(value.includes("\n") ? `\n${label}:\n${value}` : `${label}: ${value}`);
  }
  return lines.join("\n").slice(0, 5000);
}

/** Upserts the contact, tags it, cycles the lead tag and writes the note. Returns the GHL contact id. */
export async function upsertLead(lead: SiteLead): Promise<string> {
  const phone = lead.phone ? e164(lead.phone) : undefined;
  const body = await call("/contacts/upsert", "POST", {
    locationId: locationId(),
    ...splitName(lead.name),
    name: lead.name,
    ...(lead.email ? { email: lead.email } : {}),
    ...(phone ? { phone } : {}),
    source: lead.source,
    /* No `tags` here: see the top of this file. */
  });
  const contact = (body.contact ?? {}) as { id?: string; tags?: string[] };
  if (!contact.id) throw new Error("GHL upsert answered without a contact id");

  /* Extras: a lead that landed but whose tag or note failed is still a lead. */
  const tags = [...new Set(["website", `website-${lead.form}`, ...(lead.tags ?? [])])];
  await call(`/contacts/${contact.id}/tags`, "POST", { tags }).catch((err) =>
    console.error("[ghl] website tags failed", err),
  );
  if (lead.final !== false) {
    await cycleLeadTag(contact.id, body.new === true, contact.tags ?? []).catch((err) =>
      console.error("[ghl] lead tag failed", err),
    );
  }
  await call(`/contacts/${contact.id}/notes`, "POST", { body: noteBody(lead) }).catch((err) =>
    console.error("[ghl] note failed", err),
  );
  return contact.id;
}

/** Never throws. `ok` is true only when GHL or the webhook took the lead. */
export async function deliverLead(lead: SiteLead, label: string): Promise<DeliveryResult> {
  const delivered: string[] = [];
  const failures: string[] = [];
  const submittedAt = new Date().toISOString();
  const copy = lead.webhookBody ?? { ...lead, submittedAt };
  let contactId: string | undefined;

  if (ghlConfigured()) {
    try {
      contactId = await upsertLead(lead);
      delivered.push("ghl");
    } catch (err) {
      failures.push("ghl");
      console.error(`[${label}] GHL upsert failed`, err);
    }
  }

  const webhook = process.env.LEAD_WEBHOOK_URL?.trim();
  if (webhook) {
    try {
      const res = await fetch(webhook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(copy),
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) throw new Error(`webhook responded ${res.status}`);
      delivered.push("webhook");
    } catch (err) {
      failures.push("webhook");
      console.error(`[${label}] failed to forward to webhook`, err);
    }
  }

  if (!webhook && !ghlConfigured()) {
    console.error(`[${label}] no GHL token/location and no LEAD_WEBHOOK_URL — lead NOT delivered:`, copy);
    return { ok: false, delivered };
  }
  if (delivered.length === 0) {
    console.error(`[${label}] every sink failed (${failures.join(", ")}) — lead lost:`, copy);
  }
  return { ok: delivered.length > 0, delivered, contactId };
}
