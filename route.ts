import OpenAI from "openai";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export async function POST(req: NextRequest) {
  try {
    if (!process.env.OPENAI_API_KEY) return NextResponse.json({error:"На сервере не настроен OPENAI_API_KEY. Добавь ключ в .env.local."},{status:503});
    const body = await req.json();
    if (!Array.isArray(body.messages) || body.messages.length === 0) return NextResponse.json({error:"Сообщения не найдены."},{status:400});
    if (body.messages.length > 40) return NextResponse.json({error:"Слишком длинная история. Начни новый чат."},{status:400});
    const messages = body.messages.map((m: any) => {
      if (!["user","assistant"].includes(m.role) || typeof m.content !== "string") throw new Error("Некорректный формат сообщения");
      return {role:m.role, content:m.content.slice(0,12000)};
    });
    const client = new OpenAI({apiKey:process.env.OPENAI_API_KEY});
    const result = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{role:"system",content:"Ты NEXORA AI — дружелюбный, точный ИИ-помощник. Отвечай на русском, если пользователь пишет по-русски. Не утверждай, что у тебя есть доступ к функциям, которые не подключены."}, ...messages],
      temperature: 0.7
    });
    return NextResponse.json({answer:result.choices[0]?.message?.content ?? "Не удалось сформировать ответ."});
  } catch (error) {
    console.error("NEXORA chat error:", error);
    return NextResponse.json({error:"Ошибка обработки запроса. Проверь настройки сервера и повтори попытку."},{status:500});
  }
}