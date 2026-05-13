import { NextResponse, type NextRequest } from "next/server";

import { OPENAI_MAX_TOKENS, OPENAI_MODEL, getOpenAIClient } from "@/lib/claude/client";
import { buildChatSystemPrompt, type UserContext } from "@/lib/claude/prompts";
import { checkRateLimit, logAiRequest, rateLimitErrorResponse } from "@/lib/utils/rate-limit";

import { createApiSupabaseClient, getAuthenticatedUser } from "../../_supabase";
import { normalizeUserContext } from "../_utils";

type ChatHistoryMessage = {
  role: "user" | "assistant";
  content: string;
};

type ChatRequestBody = {
  message: string;
  user: UserContext;
  history: ChatHistoryMessage[];
};

const ALLOWED_ORIGINS = (process.env.CORS_ALLOWED_ORIGINS ?? "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

function corsHeaders(origin: string | null): Record<string, string> {
  if (!origin || !ALLOWED_ORIGINS.includes(origin)) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Allow-Credentials": "true",
  };
}

function jsonResponse(request: NextRequest, body: unknown, init?: ResponseInit): Response {
  const headers = corsHeaders(request.headers.get("origin"));
  return NextResponse.json(body, { ...init, headers: { ...(init?.headers as Record<string, string>), ...headers } });
}

export function OPTIONS(request: NextRequest) {
  return new Response(null, { headers: corsHeaders(request.headers.get("origin")) });
}

const FOOD_TOPIC_KEYWORDS = [
  "хоол",
  "жор",
  "хүнс",
  "орц",
  "идэх",
  "идье",
  "идмээр",
  "өглөөний",
  "өдрийн",
  "оройн",
  "зууш",
  "илчлэг",
  "калори",
  "уураг",
  "нүүрс",
  "өөх",
  "шим тэжээл",
  "витамин",
  "амин дэм",
  "давс",
  "сахар",
  "чихэр",
  "турах",
  "жин",
  "дэглэм",
  "фитнес",
  "мах",
  "тахиа",
  "үхэр",
  "хонь",
  "загас",
  "өндөг",
  "сүү",
  "тараг",
  "ногоо",
  "жимс",
  "шөл",
  "салат",
  "будаа",
  "гурил",
  "талх",
  "цуйван",
  "бууз",
  "хуушуур",
  "пицца",
  "паста",
  "бургер",
  "рамен",
  "кимчи",
  "food",
  "recipe",
  "meal",
  "diet",
  "nutrition",
  "calorie",
  "protein",
  "carb",
  "fat",
  "ingredient",
  "cook",
  "pizza",
  "pasta",
  "soup",
  "salad",
  "chicken",
  "beef",
  "meat",
  "fish",
  "egg",
  "milk",
  "rice",
  "vegetable",
  "fruit",
  "sugar",
  "salt",
  "breakfast",
  "lunch",
  "dinner",
  "snack",
  "vegan",
  "vegetarian",
  "weight",
  "fitness",
];

const HEALTH_NUTRITION_KEYWORDS = [
  "чихрийн шижин",
  "даралт",
  "цус",
  "элэг",
  "бөөр",
  "ходоод",
  "харшил",
  "diabetes",
  "hypertension",
  "allergy",
  "liver",
  "kidney",
  "stomach",
];

const HEALTH_TOPIC_QUALIFIERS = [
  "тохирох",
  "идэх",
  "идэж",
  "идвэл",
  "хоол",
  "жор",
  "хүнс",
  "дэглэм",
  "зайлсхий",
  "хязгаар",
  "diet",
  "eat",
  "food",
  "meal",
  "recipe",
  "avoid",
  "limit",
];

const CLEARLY_UNRELATED_KEYWORDS = [
  "улс төр",
  "сонгууль",
  "ерөнхийлөгч",
  "код",
  "програм",
  "javascript",
  "typescript",
  "python",
  "react",
  "sql",
  "цаг агаар",
  "хувьцаа",
  "крипто",
  "бирж",
  "даалгавар",
  "математик",
  "шүлэг",
  "дуу",
  "кино",
  "тоглоом",
  "politics",
  "election",
  "president",
  "code",
  "programming",
  "weather",
  "stock",
  "crypto",
  "movie",
  "game",
];

function isFoodOrNutritionTopic(message: string): boolean {
  const text = message.toLocaleLowerCase("mn-MN").trim();

  if (text.length < 2) {
    return false;
  }

  if (FOOD_TOPIC_KEYWORDS.some((keyword) => text.includes(keyword))) {
    return true;
  }

  return (
    HEALTH_NUTRITION_KEYWORDS.some((keyword) => text.includes(keyword)) &&
    HEALTH_TOPIC_QUALIFIERS.some((keyword) => text.includes(keyword))
  );
}

function isClearlyUnrelatedTopic(message: string): boolean {
  const text = message.toLocaleLowerCase("mn-MN").trim();
  return CLEARLY_UNRELATED_KEYWORDS.some((keyword) => text.includes(keyword));
}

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
    return jsonResponse(request, { error: "Нэвтрэх шаардлагатай" }, { status: 401 });
  }

  const rateLimit = await checkRateLimit(authUser.id, "/api/ai/chat");
  if (!rateLimit.allowed) return rateLimitErrorResponse(rateLimit);

  let body: Partial<ChatRequestBody>;

  try {
    body = (await request.json()) as Partial<ChatRequestBody>;
  } catch {
    return jsonResponse(request, { error: "Хүсэлт буруу байна" }, { status: 400 });
  }

  const userContext = normalizeUserContext(body.user);

  if (!userContext || typeof body.message !== "string") {
    return jsonResponse(request, { error: "Хүсэлт буруу байна" }, { status: 400 });
  }

  const message = body.message.trim();

  if (!isFoodOrNutritionTopic(message) && isClearlyUnrelatedTopic(message)) {
    return jsonResponse(
      request,
      {
        error: "AI зөвлөгч зөвхөн хоол, жор, хооллолт болон шим тэжээлийн сэдвээр хариулна.",
        code: "topic_not_allowed",
      },
      { status: 422 },
    );
  }

  const history = Array.isArray(body.history) ? body.history.filter(isChatHistoryMessage) : [];
  const systemPrompt = buildChatSystemPrompt(userContext);

  try {
    const openai = getOpenAIClient();
    const stream = await openai.chat.completions.create({
      model: OPENAI_MODEL,
      max_completion_tokens: OPENAI_MAX_TOKENS,
      stream: true,
      messages: [
        { role: "system", content: systemPrompt },
        ...history,
        { role: "user", content: message },
      ],
    });

    await logAiRequest(authUser.id, "/api/ai/chat").catch(console.error);

    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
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
        ...corsHeaders(request.headers.get("origin")),
      },
    });
  } catch {
    return jsonResponse(request, { error: "Чат эхлүүлэхэд алдаа гарлаа" }, { status: 500 });
  }
}
