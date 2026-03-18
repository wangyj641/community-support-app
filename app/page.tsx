"use client";

import { useState, useEffect } from "react";
import { GoogleMap, Marker, useJsApiLoader } from "@react-google-maps/api";

import PrivacyDialog from "./components/PrivacyDialog";

export default function Home() {
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [serviceMarkers, setServiceMarkers] = useState<any[]>([]);
  const [userPosition, setUserPosition] = useState<{ lat: number; lng: number } | null>(null);

  const { isLoaded } = useJsApiLoader({
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY!,
  });

  // 自动定位用户
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setUserPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        },
        (err) => {
          console.warn("Geolocation failed, defaulting to Regina", err);
          setUserPosition({ lat: 50.4452, lng: -104.6189 }); // 默认 Regina
        }
      );
    } else {
      console.warn("Geolocation not supported, defaulting to Regina");
      setUserPosition({ lat: 50.4452, lng: -104.6189 });
    }
  }, []);

  const sendMessage = async () => {
    if (!input.trim()) return;

    const newMessages = [...messages, { role: "user", content: input }];
    setMessages(newMessages);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: input }),
      });

      const text = await res.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch {
        throw new Error("Server returned invalid JSON:\n" + text);
      }

      setMessages([...newMessages, { role: "assistant", content: data.reply }]);

      // 匹配本地服务
      const services = [
        { name: "Regina Food Bank", lat: 50.4452, lng: -104.6189 },
        { name: "Regina Open Door Society", lat: 50.4501, lng: -104.6178 },
        { name: "YMCA Regina", lat: 50.4486, lng: -104.6082 },
      ];
      const filtered = services.filter((s) => data.reply.includes(s.name));
      setServiceMarkers(filtered);
    } catch (err: any) {
      console.error("Frontend error:", err);
      setMessages([...newMessages, { role: "assistant", content: "Error: " + err.message }]);
    }

    setLoading(false);
  };

  return (
    <div className="max-w-4xl mx-auto p-4">
      <PrivacyDialog />  {/* 打开应用时自动弹出 */}
      
      <h1 className="text-2xl font-bold mb-4">MyCanadaGuide</h1>

      <div className="flex gap-4">
        {/* 聊天窗口 */}
        <div className="flex-1 flex flex-col bg-gray-100 p-4 h-[500px] rounded-lg overflow-y-auto">
          {messages.map((msg, i) => (
            <div key={i} className={`my-2 ${msg.role === "user" ? "text-right" : "text-left"}`}>
              <span
                className={`inline-block px-4 py-2 rounded-lg ${
                  msg.role === "user" ? "bg-blue-500 text-white" : "bg-white"
                }`}
              >
                {msg.content}
              </span>
            </div>
          ))}
          {loading && <div className="text-gray-500">Thinking...</div>}
        </div>

        {/* 地图窗口 */}
        <div className="flex-1 h-[500px] rounded-lg overflow-hidden">
          {isLoaded && userPosition ? (
            <GoogleMap
              mapContainerStyle={{ width: "100%", height: "100%" }}
              center={userPosition} // 使用用户位置
              zoom={13}
            >
              {/* 用户位置标记 */}
              <Marker
                position={userPosition}
                title="Your Location"
                icon={{
                  url: "http://maps.google.com/mapfiles/ms/icons/blue-dot.png",
                }}
              />

              {/* 服务标记 */}
              {serviceMarkers.map((s, i) => (
                <Marker key={i} position={{ lat: s.lat, lng: s.lng }} title={s.name} />
              ))}
            </GoogleMap>
          ) : (
            <div>Loading map...</div>
          )}
        </div>
      </div>

      {/* 输入框 */}
      <div className="flex mt-4">
        <input
          className="flex-1 border p-2 rounded-l"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Describe your needs..."
        />
        <button onClick={sendMessage} className="bg-blue-500 text-white px-4 rounded-r">
          Send
        </button>
      </div>
    </div>
  );
}