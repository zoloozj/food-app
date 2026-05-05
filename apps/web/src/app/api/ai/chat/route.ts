import { NextResponse, type NextRequest } from "next/server";

import { CLAUDE_MAX_TOKENS, CLAUDE_MODEL, getClaudeClient } from "@/lib/claude/client";
import { buildChatSystemPrompt, type UserContext } from "@/lib/claude/prompts";
import { checkRateLimit } from "@/lib/utils/rate-limit";

import { createApiSupabaseClient, getAuthenticatedUser } from "../../_supabase";
import { normalizeUserContext, safeLogAiRequest } from "../_utils";

type ChatHistoryMessage = {
  role: "user" | "assistant";
  content: string;
};

type ChatRequestBody = {
  message: string;
  user: UserContext;
  history: ChatHistoryMessage[];
};

function isChatHistoryMessage(value: unknown): value is ChatHistoryMessage {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const item = value as { role?: unknown; content?: unknown };
  return (item.role === "user" || item.role === "assistant") && typeof item.content === "string";
}

export async function POST(request: NextRequest) {
  const supabase = await createApiSupabaseClient(request);
  const authUser = await getAuthenticatedUser(request, supabase);

  if (!authUser) {
    return NextResponse.json({ error: "Нэвтрэх шаардлагатай" }, { status: 401 });
  }

  let body: Partial<ChatRequestBody>;

  try {
    body = (await request.json()) as Partial<ChatRequestBody>;
  } catch {
    return NextResponse.json({ error: "Хүсэлт буруу байна" }, { status: 400 });
  }

  const userContext = normalizeUserContext(body.user);

  if (!userContext || typeof body.message !== "string") {
    return NextResponse.json({ error: "Хүсэлт буруу байна" }, { status: 400 });
  }

  const rateLimit = await checkRateLimit(authUser.id);

  if (!rateLimit.allowed) {
    return NextResponse.json({ error: "Өдрийн хязгаарт хүрлээ", remaining: 0 }, { status: 429 });
  }

  const history = Array.isArray(body.history) ? body.history.filter(isChatHistoryMessage) : [];
  const systemPrompt = buildChatSystemPrompt(userContext);

  try {
    const openai = getClaudeClient();
    const stream = await openai.chat.completions.create({
      model: CLAUDE_MODEL,
      max_completion_tokens: CLAUDE_MAX_TOKENS,
      stream: true,
      messages: [
        { role: "system", content: systemPrompt },
        ...history,
        { role: "user", content: body.message },
      ],
    });

    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        void safeLogAiRequest(authUser.id, "/api/ai/chat");

        try {
          for await (const chunk of stream) {
            const text = chunk.choices[0]?.delta?.content ?? "";
            if (text) controller.enqueue(encoder.encode(text));
          }

          controller.close();
        } catch (error) {
          controller.error(error);
        }
      },
    });

    return new Response(readable, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Transfer-Encoding": "chunked",
      },
    });
  } catch {
    return NextResponse.json({ error: "Чат эхлүүлэхэд алдаа гарлаа" }, { status: 500 });
  }
}
