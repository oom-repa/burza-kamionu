"use client";

import { resetDemo } from "@/app/actions";

/** Tlačítko „Přegenerovat demo data“ s potvrzením (provozovatel – administrace a stránka O tomto demu). */
export function ResetDemoButton({ back }: { back: "/admin" | "/o-demu" }) {
  return (
    <form
      action={resetDemo}
      onSubmit={(event) => {
        if (!confirm("Smazat všechna demo data (náklady, kamiony, zájmy, hodnocení ukázkových firem a demo účtů) a nahrát výchozí sadu znovu?")) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="back" value={back} />
      <button className="btn border-red-300 text-red-700">Přegenerovat demo data</button>
    </form>
  );
}
