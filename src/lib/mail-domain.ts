import dns from "dns/promises";

/**
 * Checks whether the email's domain has active MX records capable of receiving mail.
 */
export async function hasValidMailDomain(email: string): Promise<boolean> {
  const domain = email.split("@")[1]?.toLowerCase().trim();
  if (!domain) return false;
  if (domain === "gmail.com") return true;

  try {
    const records = await dns.resolveMx(domain);
    return Array.isArray(records) && records.length > 0;
  } catch {
    return false;
  }
}
