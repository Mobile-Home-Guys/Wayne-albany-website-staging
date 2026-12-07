import { deliverLead } from "@/app/lib/ghl";

/**
 * The designer's consent box, as a version string for the CRM's record of
 * the SMS opt-in. Bump it whenever `CONSENT_TEXT` in `./journey.ts` changes.
 */
export const CUSTOMIZER_CONSENT_VERSION = "2026-11-designer-v1";

/**
 * Send a build the same way the site's quote form sends a lead
 * (`app/lib/ghl.ts`): to GHL, tagged `website` + `website-home-designer`
 * (`website-saved-build` for a saved build) plus the designer's own tags,
 * and as the same JSON as before to LEAD_WEBHOOK_URL when that is set. A
 * saved build does not cycle the lead tag: the buyer is still designing, and
 * the workflow fires when they send it. With neither sink set, or both
 * failing, the lead is logged and the buyer is told to call. Returns null
 * when the lead got through, and the message to show when it did not.
 */
export async function forwardLead(
  lead: {
    name: string;
    phone: string;
    email?: string;
    source: "customizer" | "customizer-save";
    summary: string;
    tags: string[];
    submittedAt: string;
  },
  payload: Record<string, unknown>,
): Promise<string | null> {
  const body = {
    name: lead.name,
    phone: lead.phone,
    email: lead.email || undefined,
    buyerType: "Home designer",
    formSource: lead.source,
    details: lead.summary,
    tags: lead.tags,
    smsConsent: CUSTOMIZER_CONSENT_VERSION,
    source: "waynefrierhomesalbany.com",
    submittedAt: lead.submittedAt,
  };
  const saved = lead.source === "customizer-save";
  const attribution = payload.attribution as Record<string, string> | undefined;
  const result = await deliverLead(
    {
      form: saved ? "saved-build" : "home-designer",
      source: saved ? "Website – Home Designer (saved build)" : "Website – Home Designer",
      name: lead.name,
      email: lead.email,
      phone: lead.phone,
      tags: lead.tags,
      final: !saved,
      details: {
        "SMS consent": `${CUSTOMIZER_CONSENT_VERSION} (submitted ${lead.submittedAt})`,
        "Came from":
          attribution && Object.keys(attribution).length
            ? Object.entries(attribution).map(([k, v]) => `${k}=${v}`).join(", ")
            : undefined,
        Build: lead.summary,
      },
      webhookBody: body,
    },
    lead.source,
  );
  if (!result.ok) {
    console.error(`[${lead.source}] lead not delivered`, payload);
    return "Something broke on our end.";
  }
  return null;
}
