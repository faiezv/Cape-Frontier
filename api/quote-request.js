// api/quote-request.js
// Private-tour quote request: nothing is charged. Sends one email to the
// customer (receipt) and one to admin (everything needed to prepare a quote).
import { Resend } from "resend";
import { getSite } from "./_lib/site.js";

const resend = new Resend(process.env.RESEND_API_KEY);

const PRIVATE_TOUR_EXTRA_KEY = "Private tour"; // must match CheckoutSummary

const BRAND = {
  name: "Cape Frontier",
  fullName: "Cape Frontier Travel & Tours",
  primary: "#071f4f",
  bg: "#f6f8fb",
  text: "#111827",
  muted: "#64748b",
  border: "#e5e7eb",
};

const WHATSAPP_NUMBER = process.env.BRAND_WHATSAPP_NUMBER || "+27 00 000 0000";
const CONTACT_EMAIL =
  process.env.RESEND_REPLY_TO_EMAIL || "admin@cape-frontier.co.za";

// ─── Helpers ──────────────────────────────────────────────────────────

const esc = (value = "") =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

const clean = (value, fallback = "Not provided") =>
  value === undefined || value === null || value === ""
    ? fallback
    : esc(value);

const arr = (value) => (Array.isArray(value) ? value.filter(Boolean) : []);
const num = (value) => (Number.isFinite(Number(value)) ? Number(value) : 0);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

const formatCoords = (c) => (c?.lat && c?.lng ? `${c.lat}, ${c.lng}` : null);

const getStops = (data) =>
  arr(data.tourStops?.length ? data.tourStops : data.stops)
    .map((s) =>
      typeof s === "string" ? s : s?.name || s?.title || s?.label || null,
    )
    .filter(Boolean);

const getGuests = (data) => {
  const ps = data.pricingSummary || {};
  const bd = data.bookingDetails || {};
  return {
    adults: num(ps.adults ?? bd.adults),
    teens: num(ps.teens ?? bd.teens),
    children: num(ps.children ?? bd.children),
    toddlers: num(ps.toddlers ?? bd.toddlers),
  };
};

const guestBreakdown = ({ adults, teens, children, toddlers }) =>
  [
    adults > 0 && plural(adults, "adult", "adults"),
    teens > 0 && plural(teens, "teen", "teens"),
    children > 0 && plural(children, "child", "children"),
    toddlers > 0 && plural(toddlers, "toddler", "toddlers"),
  ]
    .filter(Boolean)
    .join(", ");

const getExtras = (data) =>
  Object.entries(data.bookingDetails?.selectedExtras || {})
    .filter(
      ([key, value]) =>
        key !== PRIVATE_TOUR_EXTRA_KEY &&
        value !== false &&
        value !== null &&
        value !== undefined &&
        value !== 0,
    )
    .map(([key, value]) => (typeof value === "number" ? `${key} × ${value}` : key));

const getReference = (data) =>
  data.bookingReference || data.bookingRef || "Reference not supplied";

const siteBrand = (req) => {
  const { origin } = getSite(req);
  return { website: origin, logoUrl: `${origin}/assets/brand/logo-cf.webp` };
};

// ─── Email building blocks ────────────────────────────────────────────

const row = (label, value) => `
  <tr>
    <td class="m-label" style="padding:9px 0;color:${BRAND.muted};font-size:14px;vertical-align:top;width:42%;">${esc(label)}</td>
    <td class="m-value" style="padding:9px 0;color:${BRAND.text};font-size:14px;font-weight:700;text-align:right;vertical-align:top;">${clean(value)}</td>
  </tr>`;

const table = (rows) =>
  `<table role="presentation" width="100%" cellspacing="0" cellpadding="0">${rows.join("")}</table>`;

const section = (title, content) => `
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 18px;border-top:1px solid ${BRAND.border};">
    <tr>
      <td style="padding:18px 0 0;">
        <p style="margin:0 0 10px;color:${BRAND.primary};font-size:12px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;">${esc(title)}</p>
        ${content}
      </td>
    </tr>
  </table>`;

const pill = (text, tone = "blue") => {
  const tones = {
    blue: "background:#eef4ff;color:#071f4f;border:1px solid #dbeafe;",
    green: "background:#dcfce7;color:#14532d;border:1px solid #bbf7d0;",
    amber: "background:#fff7ed;color:#9a3412;border:1px solid #fed7aa;",
    dark: "background:#071f4f;color:#ffffff;border:1px solid #071f4f;",
  };
  return `<span style="display:inline-block;margin:0 6px 8px 0;padding:7px 11px;border-radius:999px;font-size:12px;font-weight:800;${tones[tone]}">${esc(text)}</span>`;
};

const bullets = (items, tag = "ul") =>
  arr(items).length
    ? `<${tag} style="margin:0;padding-left:20px;color:${BRAND.text};font-size:14px;line-height:1.8;">${arr(items)
        .map((i) => `<li>${esc(i)}</li>`)
        .join("")}</${tag}>`
    : `<p style="margin:0;color:${BRAND.muted};font-size:14px;">None provided</p>`;

const paragraph = (html, muted = false) =>
  `<p style="margin:0 0 10px;color:${muted ? BRAND.muted : BRAND.text};font-size:${muted ? 13 : 14}px;line-height:1.7;">${html}</p>`;

const referenceBlock = (reference, label) => `
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 16px;border-radius:18px;overflow:hidden;background:${BRAND.primary};">
    <tr>
      <td style="padding:24px 18px;text-align:center;">
        <p style="margin:0;color:rgba(255,255,255,0.65);font-size:11px;font-weight:900;letter-spacing:0.18em;text-transform:uppercase;">${esc(label)}</p>
        <p style="margin:10px 0 0;color:#ffffff;font-size:32px;font-weight:900;line-height:1.1;letter-spacing:0.03em;word-break:break-word;">${clean(reference)}</p>
        <p style="margin:12px 0 0;color:rgba(255,255,255,0.78);font-size:13px;line-height:1.5;">Price on request · nothing has been charged</p>
      </td>
    </tr>
  </table>`;

const layout = ({ preheader, title, intro, badge, children, site }) => `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${esc(title)}</title>
    <style>
      @media only screen and (max-width: 520px) {
        .m-wrap { padding: 10px 6px !important; }
        .m-pad { padding: 14px !important; }
        .m-label, .m-value { font-size: 12px !important; padding-top: 6px !important; padding-bottom: 6px !important; }
        .m-title { font-size: 24px !important; }
      }
    </style>
  </head>
  <body style="margin:0;padding:0;background:${BRAND.bg};font-family:Arial,Helvetica,sans-serif;color:${BRAND.text};">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${esc(preheader)}</div>

    <table class="m-wrap" role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:${BRAND.bg};padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:660px;width:100%;background:#ffffff;border:1px solid ${BRAND.border};border-radius:20px;overflow:hidden;">
            <tr>
              <td style="background:${BRAND.primary};padding:28px 24px 24px;text-align:center;">
                <img src="${site.logoUrl}" alt="${BRAND.name}" width="200" style="display:block;margin:0 auto 16px;max-width:200px;width:60%;height:auto;" />
                <div style="display:inline-block;background:rgba(255,255,255,0.12);border:1px solid rgba(255,255,255,0.18);border-radius:999px;padding:7px 13px;color:#ffffff;font-size:11px;font-weight:800;letter-spacing:0.13em;text-transform:uppercase;">${esc(badge)}</div>
                <h1 class="m-title" style="margin:16px 0 0;color:#ffffff;font-size:28px;line-height:1.1;font-weight:900;">${esc(title)}</h1>
                <p style="margin:10px auto 0;max-width:520px;color:rgba(255,255,255,0.78);font-size:14px;line-height:1.6;">${esc(intro)}</p>
              </td>
            </tr>

            <tr><td class="m-pad" style="padding:24px;">${children}</td></tr>

            <tr>
              <td style="background:#f8fafc;padding:18px 24px;text-align:center;border-top:1px solid ${BRAND.border};">
                <p style="margin:0;color:${BRAND.primary};font-size:14px;font-weight:900;">${BRAND.fullName}</p>
                <p style="margin:7px 0 0;color:${BRAND.muted};font-size:12px;line-height:1.6;">
                  Email: ${CONTACT_EMAIL} · WhatsApp: ${WHATSAPP_NUMBER}<br />
                  <a href="${site.website}" style="color:${BRAND.primary};font-weight:800;text-decoration:none;">${site.website.replace("https://", "")}</a>
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

// Shared tour / pickup / selection sections (same data in both emails)
const detailSections = (data) => {
  const guests = getGuests(data);
  const extras = getExtras(data);
  const bd = data.bookingDetails || {};
  const stops = getStops(data);
  const participants = num(data.participants) || 1;

  return `
    ${section(
      "Tour details",
      table([
        row("Quote reference", getReference(data)),
        row("Tour", data.tourTitle),
        row("Tour ID", data.tourId),
        row("Date", data.date),
        row("Pickup time", data.pickupTime || "To be confirmed"),
        row("Guests", plural(participants, "guest", "guests")),
        row("Guest breakdown", guestBreakdown(guests) || "Not provided"),
        row("Currency", data.selectedCurrency || "ZAR"),
      ]),
    )}

    ${section(
      "Pickup details",
      table([
        row("Pickup location", data.pickupLocation),
        row("Coordinates", formatCoords(data.pickupCoords)),
      ]) +
        (stops.length
          ? `<div style="margin-top:12px;padding-top:12px;border-top:1px solid ${BRAND.border};">
               <p style="margin:0 0 8px;color:${BRAND.primary};font-size:11px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;">Tour stops</p>
               ${bullets(stops)}
             </div>`
          : ""),
    )}

    ${
      bd.selectedOption || extras.length || bd.selectedKidsActivity
        ? section(
            "Selections",
            table([
              bd.selectedOption && row("Tour option", bd.selectedOption),
              extras.length && row("Extras requested", extras.join(", ")),
              bd.selectedKidsActivity &&
                row("Kids activity", bd.selectedKidsActivity),
            ].filter(Boolean)),
          )
        : ""
    }

    ${
      data.customerNotes
        ? section("Customer notes", paragraph(clean(data.customerNotes)))
        : ""
    }`;
};

// ─── Customer + admin emails ──────────────────────────────────────────

const buildCustomerHtml = (data) => {
  const reference = getReference(data);

  return layout({
    site: data.site,
    badge: "Quote request received",
    title: "We've got your request",
    intro: "Private tour · price on request · nothing has been charged.",
    preheader: `Your private tour quote request ${reference} has been received.`,
    children: `
      ${referenceBlock(reference, "Quote reference")}

      <div style="margin:0 0 12px;">
        ${pill("Private tour request", "blue")}
        ${pill("Nothing charged", "green")}
        ${pill("Custom quote by email", "amber")}
      </div>

      ${paragraph(
        `Hi <strong>${clean(data.customerName)}</strong>, thank you for your interest in a private version of <strong>${clean(data.tourTitle)}</strong>. We'll review your request and email you a custom quote at <strong>${clean(data.customerEmail)}</strong>.`,
      )}

      ${detailSections(data)}

      ${section(
        "What happens next",
        bullets(
          [
            `Keep your quote reference ready: ${reference}.`,
            "Cape Frontier reviews your date, group size, pickup and extras.",
            "We email you a custom price for your private tour.",
            "Your booking is only confirmed once you accept the quote and pay. Nothing is charged before that.",
          ],
          "ol",
        ),
      )}

      ${section(
        "Contact",
        table([
          row("Email", CONTACT_EMAIL),
          row("WhatsApp", WHATSAPP_NUMBER),
        ]),
      )}`,
  });
};

const buildAdminHtml = (data) => {
  const reference = getReference(data);
  const bd = data.bookingDetails || {};

  return layout({
    site: data.site,
    badge: "Admin notification",
    title: "New private tour quote request",
    intro: "A customer asked for a private tour quote. No payment was taken.",
    preheader: `New quote request ${reference}: ${data.tourTitle} on ${data.date}.`,
    children: `
      ${referenceBlock(reference, "Quote reference")}

      <div style="margin:0 0 12px;">
        ${pill("Quote request", "dark")}
        ${pill("Price on request", "amber")}
        ${pill("No payment taken", "green")}
      </div>

      ${section(
        "Action checklist",
        bullets(
          [
            `Reply to ${data.customerEmail} with a custom private-tour quote (this email's Reply goes to the customer).`,
            "Review date, group size, pickup location and route.",
            "Confirm a suitable vehicle for the group size and luggage.",
            "Check requested extras and any notes before pricing.",
          ],
          "ol",
        ),
      )}

      ${section(
        "Customer details",
        table([
          row("Name", data.customerName),
          row("Email", data.customerEmail),
          row("Mobile", data.mobile),
        ]),
      )}

      ${detailSections(data)}

      ${section(
        "Participant emails",
        `${paragraph("Participant emails:", true)}${bullets(data.participantEmails)}
         ${paragraph("CC participant emails:", true)}${bullets(data.ccParticipantEmails)}`,
      )}

      ${section(
        "Raw request data",
        `<pre style="margin:0;white-space:pre-wrap;word-break:break-word;background:#0f172a;color:#e2e8f0;border-radius:14px;padding:14px;font-size:12px;line-height:1.6;">${esc(
          JSON.stringify(
            {
              requestType: data.requestType,
              selectedOption: bd.selectedOption || null,
              selectedExtras: bd.selectedExtras || {},
              selectedKidsActivity: bd.selectedKidsActivity || null,
              childAges: bd.childAges || [],
              seatAssignments: bd.seatAssignments || [],
              pricingSummary: data.pricingSummary || {},
            },
            null,
            2,
          ),
        )}</pre>`,
      )}`,
  });
};

const buildCustomerText = (data) => {
  const reference = getReference(data);
  const stops = getStops(data);

  return `
Cape Frontier private tour quote request

QUOTE REFERENCE: ${reference}

Hi ${data.customerName},

Thank you for your interest in a private version of ${data.tourTitle}. Nothing has been charged. We'll email you a custom quote at ${data.customerEmail}.

Tour: ${data.tourTitle}
Date: ${data.date}
Pickup time: ${data.pickupTime || "To be confirmed"}
Guests: ${data.participants || 1} (${guestBreakdown(getGuests(data)) || "breakdown not provided"})
Pickup location: ${data.pickupLocation || "Not provided"}
${stops.length ? `\nTour stops:\n${stops.map((s) => `- ${s}`).join("\n")}\n` : ""}
Your booking is only confirmed once you accept the quote and pay.

Contact: ${CONTACT_EMAIL} · WhatsApp ${WHATSAPP_NUMBER}

Cape Frontier Travel & Tours
`.trim();
};

const buildAdminText = (data) => {
  const reference = getReference(data);
  const extras = getExtras(data);

  return `
New Cape Frontier private tour quote request (no payment taken)

QUOTE REFERENCE: ${reference}

Customer: ${data.customerName} · ${data.customerEmail} · ${data.mobile || "no mobile"}

Tour: ${data.tourTitle} (${data.tourId || "no id"})
Date: ${data.date}
Pickup time: ${data.pickupTime || "To be confirmed"}
Guests: ${data.participants || 1} (${guestBreakdown(getGuests(data)) || "breakdown not provided"})
Pickup location: ${data.pickupLocation || "Not provided"}
Coordinates: ${formatCoords(data.pickupCoords) || "Not provided"}
Extras: ${extras.length ? extras.join(", ") : "None"}
Notes: ${data.customerNotes || "None"}

Action: reply to ${data.customerEmail} with a custom private-tour quote.
`.trim();
};

// ─── Handler ──────────────────────────────────────────────────────────

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const body = req.body || {};
    const { customerName, customerEmail, tourTitle, date } = body;

    if (!customerName || !customerEmail || !tourTitle || !date) {
      return res.status(400).json({ error: "Missing required request details" });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(customerEmail).trim())) {
      return res.status(400).json({ error: "Invalid customer email" });
    }
    if (!process.env.RESEND_API_KEY) {
      return res.status(500).json({ error: "Missing RESEND_API_KEY" });
    }

    const fromEmail =
      process.env.RESEND_FROM_EMAIL || "Cape Frontier <onboarding@resend.dev>";
    const adminEmail =
      process.env.RESEND_ADMIN_EMAIL || "admin@cape-frontier.co.za";
    const replyToEmail = CONTACT_EMAIL;

    const data = {
      ...body,
      customerEmail: String(customerEmail).trim(),
      participantEmails: arr(body.participantEmails),
      ccParticipantEmails: arr(body.ccParticipantEmails),
      site: siteBrand(req),
    };

    const reference = getReference(data);

    const ccEmails =
      body.ccParticipants && data.ccParticipantEmails.length
        ? data.ccParticipantEmails
        : undefined;

    // Admin first: this is the email that must not be lost.
    const adminResult = await resend.emails.send({
      from: fromEmail,
      to: [adminEmail],
      replyTo: data.customerEmail,
      subject: `New private tour quote request · ${reference} · ${tourTitle}`,
      html: buildAdminHtml(data),
      text: buildAdminText(data),
    });
    if (adminResult?.error) throw new Error(adminResult.error.message);

    let customerEmailId = null;
    try {
      const customerResult = await resend.emails.send({
        from: fromEmail,
        to: [data.customerEmail],
        cc: ccEmails,
        replyTo: replyToEmail,
        subject: `Your private tour quote request · ${reference}`,
        html: buildCustomerHtml(data),
        text: buildCustomerText(data),
      });
      customerEmailId = customerResult?.data?.id || null;
    } catch (customerError) {
      console.error("Quote request: customer email failed:", customerError);
    }

    return res.status(200).json({
      success: true,
      bookingReference: reference,
      tourId: body.tourId || null,
      adminEmailId: adminResult?.data?.id || null,
      customerEmailId,
    });
  } catch (error) {
    console.error("Quote request email error:", error);
    return res.status(500).json({
      error: "Failed to send quote request",
      details: error?.message || "Unknown email error",
    });
  }
}