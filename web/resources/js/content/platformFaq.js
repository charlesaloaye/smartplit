// The questions shown on each /download/:platform page, used for FAQ rich results.
// Keep in step with the FAQ in PlatformDownloaderPage (both come from the design template).
export function platformFaq(p) {
  const wm = p.watermark
    ? `When ${p.name} makes a version without the watermark available, we show it as its own option. We never edit watermarks out.`
    : `${p.name} downloads come exactly as ${p.name} provides them. We never add or remove watermarks.`;
  return [
    {
      q: `Is the ${p.name} downloader free?`,
      a: "Yes. The Free plan includes a daily download allowance, and Premium raises it.",
    },
    { q: `What can I download from ${p.name}?`, a: p.note },
    { q: `Do ${p.name} downloads have a watermark?`, a: wm },
    {
      q: `Can I download private ${p.name} videos?`,
      a: `No. We only fetch media that ${p.name} makes publicly accessible. Only download media you own or have permission to use.`,
    },
    {
      q: `Can I post clips back to ${p.name}?`,
      a: `Yes. Connect your ${p.name} account and post or schedule clips from SmartSplit.`,
    },
  ];
}
