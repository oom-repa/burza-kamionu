import { KIND_LABEL, saveFeedback, type FeedbackInput } from "@/lib/feedback";

/** Příjem zpětné vazby z panelu i z otázek. Veřejné (i pro nepřihlášené), účet a roli doplní server ze session. */
export async function POST(request: Request) {
  const input = (await request.json().catch(() => null)) as FeedbackInput | null;
  if (!input || !(input.kind in KIND_LABEL)) return Response.json({ ok: false }, { status: 400 });
  if (!input.message?.trim() && input.thumbsUp == null && !input.route) return Response.json({ ok: false }, { status: 400 });
  try {
    await saveFeedback(input);
    return Response.json({ ok: true });
  } catch (error) {
    console.error("Zpětná vazba se neuložila", error);
    return Response.json({ ok: false }, { status: 500 });
  }
}
