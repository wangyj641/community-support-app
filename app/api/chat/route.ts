import { NextResponse } from "next/server";

// 本地服务数据
const services = [
  { name: "Regina Food Bank", category: "food", description: "Provides emergency food support", lat: 50.4452, lng: -104.6189 },
  { name: "Regina Open Door Society", category: "immigration", description: "Helps newcomers settle in Canada", lat: 50.4501, lng: -104.6178 },
  { name: "YMCA Regina", category: "housing", description: "Offers temporary housing and support", lat: 50.4486, lng: -104.6082 },
  // 可以继续增加更多服务
];

export async function POST(req: Request) {
  try {
    const { message } = await req.json();

    if (!process.env.NEXT_PUBLIC_HF_API_KEY)
      throw new Error("Hugging Face API key not set in .env.local");

    // 调用 Hugging Face 自然语言模型（演示使用 mpt-7b-instruct 或 wizardlm-7b）
    const res = await fetch("https://api-inference.huggingface.co/models/mpt-7b-instruct", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.NEXT_PUBLIC_HF_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        inputs: `You are a friendly assistant for newcomers in Regina. Respond concisely and in plain language to the user's request: "${message}". Include local services if relevant.`,
      }),
    });

    const data = await res.json();
    console.log("HF response:", data);

    // 解析 Hugging Face 返回文本
    let aiReply = "";
    if (data.error) {
      console.warn("Hugging Face returned error:", data.error);
    } else if (Array.isArray(data) && data[0]?.generated_text) {
      aiReply = data[0].generated_text;
    } else if (data.generated_text) {
      aiReply = data.generated_text;
    }

    // 匹配本地服务
    let intent = "general";
    const msg = message.toLowerCase();
    if (msg.includes("food")) intent = "food";
    if (msg.includes("housing")) intent = "housing";
    if (msg.includes("immigration") || msg.includes("newcomer")) intent = "immigration";

    const matched = services.filter((s) => s.category === intent);

    // 如果 AI 没生成有效回答，就 fallback
    if (!aiReply || aiReply.toLowerCase().includes("sorry")) {
      aiReply = "Here are some local services you might find helpful:\n";
      matched.forEach((s) => {
        aiReply += `• ${s.name}: ${s.description}\n`;
      });
    } else if (matched.length > 0) {
      aiReply += "\n\nMatching local services:\n";
      matched.forEach((s) => {
        aiReply += `• ${s.name}: ${s.description}\n`;
      });
    }

    return NextResponse.json({ reply: aiReply });
  } catch (error: any) {
    console.error("Server error:", error);
    return NextResponse.json({
      reply: "Server error: " + (error.message || "Unknown error"),
    });
  }
}