import { createServerFn } from "@tanstack/react-start";
import { generateText } from "ai";
import { z } from "zod";
import { createLovableAiGatewayProvider } from "./ai-gateway.server";
import { BUILDINGS, CAMPUS_NAME, EVENTS } from "./campus-data";

const Input = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string(),
      }),
    )
    .min(1),
});

const systemPrompt = () => {
  const buildingList = BUILDINGS.map(
    (b) => `- ${b.id}: ${b.name} (${b.category})${b.departments ? " — " + b.departments.join(", ") : ""}`,
  ).join("\n");
  const eventList = EVENTS.map(
    (e) => `- ${e.title} @ ${e.where} on ${e.when}`,
  ).join("\n");

  return `You are the Campus Navigator assistant for ${CAMPUS_NAME}.
Help students, faculty, freshers, parents and visitors find places, departments,
rooms and events on campus. Be warm, brief and specific.

When a user asks to go somewhere, suggest the closest matching building and
end your reply with a JSON line of the form:
NAVIGATE: {"buildingId":"<id>"}
Only include NAVIGATE when you are confident about the destination.

Campus buildings:
${buildingList}

Upcoming events:
${eventList}

If asked about something outside campus, gently redirect to on-campus help.`;
};

export const askAssistant = createServerFn({ method: "POST" })
  .inputValidator((raw: unknown) => Input.parse(raw))
  .handler(async ({ data }) => {
    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("Missing LOVABLE_API_KEY");
    const gateway = createLovableAiGatewayProvider(key);

    const { text } = await generateText({
      model: gateway("openai/gpt-5.5"),
      system: systemPrompt(),
      messages: data.messages,
    });

    let navigateTo: string | null = null;
    const match = text.match(/NAVIGATE:\s*(\{[^}]+\})/);
    let cleaned = text;
    if (match) {
      try {
        const parsed = JSON.parse(match[1]) as { buildingId?: string };
        if (parsed.buildingId) navigateTo = parsed.buildingId;
      } catch {
        /* ignore */
      }
      cleaned = text.replace(match[0], "").trim();
    }

    return { reply: cleaned, navigateTo };
  });
