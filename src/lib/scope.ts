import "server-only";
import { getBrand, getBrands } from "./data";
import { getRole, SPONSOR_SLUG } from "./session";

// Organizer sees everything; the sponsor sees only its own brand.
export async function getScope() {
  const role = await getRole();
  const [sponsor, brands] = await Promise.all([getBrand(SPONSOR_SLUG), getBrands()]);
  const brand = role === "sponsor" ? sponsor : null;
  return { role, brand, sponsor, brands, brandId: brand?.id };
}
