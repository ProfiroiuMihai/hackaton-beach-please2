import { BriefStudio } from "@/components/brief-studio";
import { getScope } from "@/lib/scope";

export default async function BriefPage() {
  const { brands, brand } = await getScope();
  const options = brand ? [brand] : brands;
  return (
    <div>
      <div className="text-xs font-semibold uppercase tracking-widest text-muted">Conținut la comandă</div>
      <h1 className="font-display text-3xl font-black">Scrie ce clipuri vrei</h1>
      <p className="mt-2 max-w-2xl text-muted">AI-ul face din brief o misiune pe tonul publicului, alege cui o trimite și scrie regula de verificare.</p>
      <BriefStudio brands={options.map((b) => ({ id: b.id, name: b.name, color: b.color, slug: b.is_festival ? "festival" : b.slug }))} />
    </div>
  );
}
