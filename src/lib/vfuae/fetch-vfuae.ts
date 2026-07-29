const VFUAE_WOD_URL = "https://vfuae.com/wod/";

export async function fetchVfuaeWodPageHtml(): Promise<string> {
  const res = await fetch(VFUAE_WOD_URL, {
    next: { revalidate: 300 },
    headers: {
      "user-agent": "WOD-Metrics/1.0 (VFUAE WOD import)",
      accept: "text/html,application/xhtml+xml"
    }
  });
  if (!res.ok) {
    throw new Error(`VFUAE returned HTTP ${res.status}`);
  }
  return res.text();
}

export { VFUAE_WOD_URL };
