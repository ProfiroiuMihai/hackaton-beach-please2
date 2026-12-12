import { VoteFeed } from "@/components/vote-feed";
import { getBrands, getVariants, variantClips } from "@/lib/data";

export default async function VotePage() {
  const [variants, brands] = await Promise.all([getVariants(), getBrands()]);
  const clipsOf = await variantClips(variants);
  const items = variants.map((v) => {
    const brand = brands.find((b) => b.id === v.brand_id);
    return {
      id: v.id,
      label: v.label,
      hook: v.hook,
      caption: v.caption,
      brandName: brand?.name,
      brandColor: brand?.color,
      clips: clipsOf.get(v.id) ?? [],
    };
  });
  return <VoteFeed items={items} />;
}
