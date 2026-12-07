import { deliverLead } from "../../lib/ghl";

const REQUIRED = ["name", "email", "phone", "buyerType"] as const;
const FIELDS = [...REQUIRED, "budget", "location"] as const;

/**
 * Receives quote requests from the closing-section form. Each lead goes to GHL
 * when GHL_API_TOKEN (or GHL_API_KEY) and GHL_LOCATION_ID are set, and as JSON
 * to LEAD_WEBHOOK_URL (e.g. a Zapier hook) when that is set; see
 * app/lib/ghl.ts. When neither took it, the form shows the error with the
 * phone number.
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return Response.json({ error: "Invalid request" }, { status: 400 });

  const lead: Record<string, string> = {};
  for (const k of FIELDS) lead[k] = String(body[k] ?? "").trim().slice(0, 300);
  if (REQUIRED.some((k) => !lead[k]) || !/^\S+@\S+\.\S+$/.test(lead.email)) {
    return Response.json({ error: "Missing required fields" }, { status: 400 });
  }

  const result = await deliverLead(
    {
      form: "quote",
      source: "Website – Quote Form",
      name: lead.name,
      email: lead.email,
      phone: lead.phone,
      details: {
        "What best describes you?": lead.buyerType,
        Budget: lead.budget,
        Location: lead.location,
      },
      /* The webhook copy keeps the shape it has always had. */
      webhookBody: { ...lead, source: "waynefrierhomesalbany.com", submittedAt: new Date().toISOString() },
    },
    "quote",
  );
  if (!result.ok) return Response.json({ error: "Could not deliver lead" }, { status: 502 });
  return Response.json({ ok: true });
}
