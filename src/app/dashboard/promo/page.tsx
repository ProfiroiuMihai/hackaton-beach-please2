import { PromoStudio } from "@/components/promo-studio";
import { getClips, getVariants, variantClips } from "@/lib/data";
import { getScope } from "@/lib/scope";

export default async function PromoPage() {
  const { sponsor, brand } = await getScope();
  const target = brand ?? sponsor;
  const variants = await getVariants(target?.id);
  const clipsOf = await variantClips(variants);
  const approved = (await getClips({ brandId: target?.id, status: "approved" })).length;

  return (
    <div>
      <div className="text-xs font-semibold uppercase tracking-widest text-muted">Montaj + test pe public</div>
      <h1 className="font-display text-3xl font-black">Promo pentru {target?.name}</h1>
      <p className="mt-2 max-w-2xl text-muted">
        AI-ul montează 3 variante din clipurile aprobate. Le punem în feed-ul aplicației; varianta cu cele mai multe like-uri și cel mai mult timp de vizionare merge pe contul oficial.
      </p>
      <PromoStudio
        brandId={target!.id}
        brandSlug={target!.slug}
        brandName={target!.name}
        brandColor={target!.color}
        approvedCount={approved}
        variants={variants.map((v) => ({
          id: v.id,
          label: v.label,
          hook: v.hook,
          caption: v.caption,
          style: v.style,
          likes: v.likes,
          views: v.views,
          avgWatch: v.avgWatch,
          score: v.score,
          clips: clipsOf.get(v.id) ?? [],
        }))}
      />
    </div>
  );
}
