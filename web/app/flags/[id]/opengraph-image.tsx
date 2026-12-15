import { ImageResponse } from "next/og";
import { getFlag } from "@/lib/get-flag";
import { cleanName, fmtAmount } from "@/lib/fmt";

export const runtime = "nodejs";
export const alt = "PublikEye — Procurement Relationship Flag";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OgImage(
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const flag = await getFlag(id);

  const inputs = flag?.inputs ?? {};
  const name    = flag ? cleanName(inputs.mp_name) : "Unknown Member";
  const company = inputs.tender_company ?? "Unknown Company";
  const amount  = fmtAmount(inputs.tender_amount_zar);
  const dept    = inputs.department ?? "";
  const party   = inputs.mp_party
    ? inputs.mp_party.replace(/\s*\(.*\)/, "").trim()
    : "";

  // Fetch Inter fonts from Google — cached at the edge
  const [interBlack, interBold, interRegular] = await Promise.all([
    fetch("https://fonts.gstatic.com/s/inter/v13/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuDyfAZ9hiJ-Ek-_EeA.woff")
      .then((r) => r.arrayBuffer()),
    fetch("https://fonts.gstatic.com/s/inter/v13/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuI6fAZ9hiJ-Ek-_EeA.woff")
      .then((r) => r.arrayBuffer()),
    fetch("https://fonts.gstatic.com/s/inter/v13/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuLyfAZ9hiJ-Ek-_EeA.woff")
      .then((r) => r.arrayBuffer()),
  ]);

  return new ImageResponse(
    (
      <div
        style={{
          width: 1200,
          height: 630,
          background: "#0d0d0d",
          display: "flex",
          flexDirection: "column",
          fontFamily: "Inter",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* left red border accent */}
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: 6,
            height: "100%",
            background: "#dc2626",
          }}
        />

        {/* main content */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            padding: "56px 72px 40px 80px",
          }}
        >
          {/* top row: site name + flag type */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 48,
            }}
          >
            <span
              style={{
                fontSize: 15,
                fontWeight: 900,
                color: "#ffffff",
                letterSpacing: "0.18em",
                textTransform: "uppercase",
              }}
            >
              PUBLIKEYE
            </span>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                background: "#1a0000",
                border: "1px solid #7f1d1d",
                padding: "6px 14px",
              }}
            >
              <span style={{ fontSize: 13, color: "#dc2626" }}>⚠</span>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: "#dc2626",
                  letterSpacing: "0.16em",
                  textTransform: "uppercase",
                }}
              >
                Procurement Relationship
              </span>
            </div>
          </div>

          {/* MP name */}
          <div
            style={{
              fontSize: 52,
              fontWeight: 900,
              color: "#ffffff",
              lineHeight: 1.05,
              letterSpacing: "-0.02em",
              marginBottom: 10,
              maxWidth: 900,
            }}
          >
            {name || "Unknown Member"}
          </div>

          {/* company */}
          <div
            style={{
              fontSize: 34,
              fontWeight: 900,
              color: "#dc2626",
              letterSpacing: "-0.01em",
              marginBottom: 36,
              maxWidth: 900,
            }}
          >
            {company}
          </div>

          {/* divider */}
          <div
            style={{
              width: 48,
              height: 2,
              background: "#333",
              marginBottom: 28,
            }}
          />

          {/* amount + meta row */}
          <div style={{ display: "flex", alignItems: "flex-end", gap: 40 }}>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: "#555",
                  letterSpacing: "0.16em",
                  textTransform: "uppercase",
                  marginBottom: 4,
                }}
              >
                Tender value
              </span>
              <span
                style={{
                  fontSize: 68,
                  fontWeight: 900,
                  color: "#ffffff",
                  letterSpacing: "-0.03em",
                  lineHeight: 1,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {amount}
              </span>
            </div>

            {(dept || party) && (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                  paddingBottom: 6,
                }}
              >
                {dept && (
                  <div style={{ display: "flex", flexDirection: "column" }}>
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 700,
                        color: "#444",
                        letterSpacing: "0.14em",
                        textTransform: "uppercase",
                      }}
                    >
                      Awarding entity
                    </span>
                    <span
                      style={{
                        fontSize: 16,
                        fontWeight: 400,
                        color: "#999",
                        marginTop: 2,
                        maxWidth: 420,
                      }}
                    >
                      {dept}
                    </span>
                  </div>
                )}
                {party && (
                  <div style={{ display: "flex", flexDirection: "column", marginTop: 4 }}>
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 700,
                        color: "#444",
                        letterSpacing: "0.14em",
                        textTransform: "uppercase",
                      }}
                    >
                      Party
                    </span>
                    <span style={{ fontSize: 16, fontWeight: 400, color: "#999", marginTop: 2 }}>
                      {party}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* bottom disclaimer strip */}
        <div
          style={{
            background: "#1a1500",
            borderTop: "1px solid #3d2e00",
            padding: "14px 80px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <span
            style={{
              fontSize: 11,
              color: "#a16207",
              fontWeight: 400,
              letterSpacing: "0.01em",
            }}
          >
            Auto-generated from official public records. Not an allegation of wrongdoing.
          </span>
          <span
            style={{
              fontSize: 11,
              color: "#555",
              fontWeight: 400,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
            }}
          >
            publikeye.org
          </span>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Inter", data: interBlack,   weight: 900, style: "normal" },
        { name: "Inter", data: interBold,    weight: 700, style: "normal" },
        { name: "Inter", data: interRegular, weight: 400, style: "normal" },
      ],
    }
  );
}
