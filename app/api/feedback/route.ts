import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { KIND_LABEL, saveFeedback, type FeedbackInput } from "@/lib/feedback";
import { takeFeedbackSlot } from "@/lib/feedback-limit";

/** Příjem zpětné vazby z panelu i z otázek. Veřejné (i pro nepřihlášené), účet a roli doplní server ze session. */
export async function POST(request: Request) {
  const input = (await request.json().catch(() => null)) as FeedbackInput | null;
  if (!input || !(input.kind in KIND_LABEL)) return Response.json({ ok: false }, { status: 400 });
  if (!input.message?.trim() && input.thumbsUp == null && !input.route) return Response.json({ ok: false }, { status: 400 });
  const user = await currentUser().catch(() => null);
  const limited = await takeFeedbackSlot(db(), request.headers, user?.id);
  if (limited) return Response.json({ ok: false, error: limited }, { status: 429 });
  try {
    await saveFeedback(input);
    return Response.json({ ok: true });
  } catch (error) {
    console.error("Zpětná vazba se neuložila", error);
    return Response.json({ ok: false }, { status: 500 });
  }
}
