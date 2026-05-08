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

function corsOrigin(request: NextRequest): string {
  return request.headers.get("origin") ?? "*";
}

function withCorsHeaders<T extends Response>(response: T, request: NextRequest): T {
  response.headers.set("Access-Control-Allow-Origin", corsOrigin(request));
  response.headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  response.headers.set("Access-Control-Allow-Headers", "Authorization, Content-Type");
  response.headers.set("Access-Control-Max-Age", "86400");
  response.headers.set("Vary", "Origin");
  return response;
}

function jsonResponse(request: NextRequest, body: unknown, init?: ResponseInit): Response {
  return withCorsHeaders(NextResponse.json(body, init), request);
}

export function OPTIONS(request: NextRequest) {
  return withCorsHeaders(new Response(null, { status: 204 }), request);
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

  const rateLimit = await checkRateLimit(authUser.id);

  if (!rateLimit.allowed) {
    return jsonResponse(
      request,
      {
        error: "Өдрийн AI лимит дууслаа. Pro эрхээр үргэлжлүүлээрэй.",
        code: "daily_limit_reached",
        upgrade_required: true,
        remaining: 0,
      },
      { status: 429 },
    );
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
        { role: "user", content: message },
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

    return withCorsHeaders(
      new Response(readable, {
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Transfer-Encoding": "chunked",
        },
      }),
      request,
    );
  } catch {
    return jsonResponse(request, { error: "Чат эхлүүлэхэд алдаа гарлаа" }, { status: 500 });
  }
}
