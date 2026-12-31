import QRCode from "qrcode";
import { getFormUrl } from "@/lib/form-url";

export default async function QrPage() {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;

  if (!appUrl) {
    return (
      <main className="qr-page">
        <h1>QR code unavailable</h1>
        <p>Set NEXT_PUBLIC_APP_URL to the public site URL, then rebuild.</p>
      </main>
    );
  }

  const formUrl = getFormUrl(appUrl);
  const dataUrl = await QRCode.toDataURL(formUrl, {
    errorCorrectionLevel: "H",
    margin: 2,
    width: 640,
    color: {
      dark: "#000000",
      light: "#FFFFFF",
    },
  });

  return (
    <main className="qr-page">
      <p className="globe-kicker">Harley-Davidson Museum</p>
      <h1>Live Rider Map</h1>
      <p>Scan to check in</p>
      {/* Data URLs are generated per request; next/image does not optimize them. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={dataUrl} alt={`QR code linking to ${formUrl}`} width={320} height={320} />
      <p className="qr-url">{formUrl}</p>
    </main>
  );
}
