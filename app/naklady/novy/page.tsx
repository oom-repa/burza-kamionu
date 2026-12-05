import { createLoad } from "@/app/actions";
import { CityDatalist } from "@/components/ui";
import { requireCompany } from "@/lib/access";
import { TRAILER_TYPES } from "@/lib/freight";

export default async function NewLoadPage() {
  const shipper = await requireCompany("shipper");
  if (!shipper.verified) return <p className="note">Náklady můžete vypisovat až po schválení firmy provozovatelem.</p>;

  return (
    <form action={createLoad} className="card mx-auto grid max-w-2xl grid-cols-2 gap-3 sm:grid-cols-4">
      <h1 className="h1 col-span-full">Vypsat náklad</h1>
      <CityDatalist />
      <label className="label col-span-2">
        Odkud (město)
        <input name="from" list="cities" required className="input" />
      </label>
      <label className="label col-span-2">
        Kam (město)
        <input name="to" list="cities" required className="input" />
      </label>
      <label className="label col-span-2">
        Datum nakládky
        <input name="loadDate" type="date" required className="input" />
      </label>
      <label className="label">
        ± dny
        <input name="flexDays" type="number" min={0} max={14} defaultValue={0} className="input" />
      </label>
      <label className="label">
        Typ návěsu
        <select name="trailerType" className="input">
          {Object.entries(TRAILER_TYPES).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </label>
      <label className="label col-span-full">
        Zboží
        <input name="cargo" required placeholder="např. stavební materiál na paletách" className="input" />
      </label>
      <label className="label">
        Váha (t)
        <input name="weightT" type="number" step="0.1" min={0.1} required className="input" />
      </label>
      <label className="label">
        Ložné metry
        <input name="ldm" type="number" step="0.1" min={0} className="input" />
      </label>
      <label className="label">
        Palety
        <input name="pallets" type="number" min={0} className="input" />
      </label>
      <label className="flex items-end gap-2 pb-1 text-sm">
        <input name="adr" type="checkbox" /> ADR
      </label>
      <label className="label col-span-2">
        Nabízená cena (Kč)
        <input name="price" type="number" min={0} step={100} className="input" />
      </label>
      <label className="col-span-2 flex items-end gap-2 pb-1 text-sm">
        <input name="negotiable" type="checkbox" /> Cena dohodou
      </label>
      <label className="label col-span-full">
        Poznámka
        <textarea name="note" rows={2} className="input" />
      </label>
      <button className="btn-primary col-span-full py-2">Zveřejnit náklad</button>
    </form>
  );
}
