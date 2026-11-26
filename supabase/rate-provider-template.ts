/**
 * API integration adapter template.
 * Do not guess a provider endpoint or publish API secrets in browser code.
 * Implement this function on the server after choosing a licensed, reliable provider.
 */
export type ProviderRate = { code: string; buyToman: number; sellToman: number };
export async function fetchProviderRates(): Promise<ProviderRate[]> {
  const endpoint = process.env.RATE_PROVIDER_URL;
  const token = process.env.RATE_PROVIDER_API_KEY;
  if (!endpoint || !token) throw new Error("Rate provider is not configured.");
  const response = await fetch(endpoint, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store"
  });
  if (!response.ok) throw new Error(`Rate provider failed: ${response.status}`);
  // Map the provider's documented response schema here.
  // Never assume every provider returns the same JSON shape.
  throw new Error("Map the selected provider response before enabling automatic updates.");
}