/**
 * Phân loại khách đến từ đâu: một khoá chi tiết (`google`, `chatgpt.com`,
 * `zalo-trong-app`…) và một NHÓM cố định để gộp trên trang Analytics.
 *
 * Tách khỏi `routes/visitors.ts` (đợt C, 14/12/2026) vì nay ba chỗ cần cùng một
 * cách phân loại: đếm khách, ghi trang vào đầu tiên, ghi hành động liên hệ. Ba chỗ
 * phân loại ba kiểu thì không cộng so được với nhau.
 */

/** Trợ lý AI dẫn link sang web. Xét TRƯỚC Google, vì Gemini nằm dưới tên miền google.com. */
const TRO_LY_AI: [RegExp, string][] = [
  [/(^|\.)(chatgpt\.com|chat\.openai\.com|openai\.com)$/, "chatgpt.com"],
  [/(^|\.)(gemini|bard)\.google\.com$/, "gemini"],
  [/(^|\.)perplexity\.ai$/, "perplexity"],
  [/(^|\.)copilot\.(microsoft\.com|cloud\.microsoft)$/, "copilot"],
  [/(^|\.)claude\.ai$/, "claude"],
  [/(^|\.)deepseek\.com$/, "deepseek"],
  [/(^|\.)grok\.com$/, "grok"],
  [/(^|\.)meta\.ai$/, "meta-ai"],
  [/(^|\.)mistral\.ai$/, "mistral"],
];

/**
 * `utm_source` do trợ lý AI tự gắn. ChatGPT gắn `chatgpt.com` (đã thấy trong dữ liệu
 * thật); các bên khác viết không thống nhất nên gom về một khoá cho mỗi bên.
 */
const UTM_AI: [RegExp, string][] = [
  [/^(chatgpt(\.com)?|openai)/, "chatgpt.com"],
  [/perplexity/, "perplexity"],
  [/copilot/, "copilot"],
  [/gemini/, "gemini"],
  [/^claude/, "claude"],
];

/**
 * Trình duyệt nằm TRONG ứng dụng (bấm link trong Zalo, Facebook, Messenger…).
 *
 * VÌ SAO: các ứng dụng này thường không báo trang trước đó (referrer rỗng), nên
 * khách bấm link trong nhóm Zalo bị đếm thành "Trực tiếp" — nhóm này chiếm 61% số
 * khách tháng 11–12/2026, to tới mức không đọc ra điều gì. Ứng dụng vẫn tự khai tên
 * mình trong chuỗi trình duyệt, nên nhận ra được mà không cần hỏi khách gì thêm.
 *
 * CHỈ dùng khi không có utm và không có trang trước: có thì thông tin đó chuẩn hơn.
 * Messenger xét trước Facebook vì chuỗi của Messenger cũng chứa "FBAN".
 */
const TRONG_APP: [RegExp, string][] = [
  [/\bZalo\b/i, "zalo-trong-app"],
  [/FBAN\/Messenger|MessengerForiOS|FB_IAB\/(Orca|MESSENGER)/i, "messenger"],
  [/FBAN|FBAV|FB_IAB|FBIOS/, "facebook-trong-app"],
  [/Instagram/, "instagram-trong-app"],
  [/musical_ly|BytedanceWebview|TikTok|trill_/i, "tiktok-trong-app"],
  [/LinkedInApp/, "linkedin-trong-app"],
];

function trongApp(ua?: string): string | null {
  if (!ua) return null;
  for (const [mau, khoa] of TRONG_APP) if (mau.test(ua)) return khoa;
  return null;
}

/**
 * Khoá nguồn chi tiết. `utm_source` (khi gắn tag link marketing) chuẩn nhất nên
 * được ưu tiên; không có thì suy ra từ trang trước; cũng không có thì xem có phải
 * trình duyệt trong ứng dụng không. Trang trước là chính beezvn coi như "direct".
 *
 * Khoá cũ giữ nguyên tên (`google`, `facebook`, `chatgpt.com`, tên miền lạ) để số
 * liệu trước và sau đợt C nối liền được.
 */
export function parseSource(referrer?: string, utm?: string, ua?: string): string {
  if (utm && utm.trim()) {
    const u = utm.trim().toLowerCase().slice(0, 40);
    for (const [mau, khoa] of UTM_AI) if (mau.test(u)) return khoa;
    return u;
  }
  if (!referrer) return trongApp(ua) ?? "direct";
  try {
    const host = new URL(referrer).hostname.replace(/^www\./, "").toLowerCase();
    if (host.includes("beezvn")) return trongApp(ua) ?? "direct"; // điều hướng nội bộ
    for (const [mau, khoa] of TRO_LY_AI) if (mau.test(host)) return khoa;
    if (/(^|\.)messenger\.com$/.test(host)) return "messenger";
    if (/(^|\.)facebook\.|(^|\.)fb\.|fb\.me/.test(host)) return "facebook";
    if (host.includes("instagram")) return "instagram";
    if (host.includes("google")) return "google";
    if (host.includes("tiktok")) return "tiktok";
    if (host.includes("youtu")) return "youtube";
    if (host.includes("zalo")) return "zalo";
    if (/(^|\.)t\.co$|twitter|x\.com/.test(host)) return "twitter";
    return host.slice(0, 40); // nguồn ngoài khác → giữ tên miền
  } catch {
    return trongApp(ua) ?? "direct";
  }
}

/**
 * Nhóm cố định để gộp. Danh sách ĐÓNG: khoá trang vào đầu tiên và khoá hành động
 * liên hệ ghép nhóm với đường dẫn, nên số nhóm phải chặn trên được — ai gọi API với
 * utm ngẫu nhiên cũng chỉ rơi vào "khac", không đẻ thêm bản ghi.
 */
export const NHOM_NGUON = [
  "google",
  "ai",
  "thu-chao",
  "facebook",
  "zalo",
  "mxh-khac",
  "tim-kiem-khac",
  "direct",
  "khac",
] as const;
export type NhomNguon = (typeof NHOM_NGUON)[number];

/** Áp được cho cả khoá cũ trong dữ liệu (`l.messenger.com`, `bing.com`, `mail-thang-11`…). */
export function nhomNguon(khoa: string): NhomNguon {
  const k = khoa.toLowerCase();
  if (k === "direct") return "direct";
  if (k === "google") return "google";
  if (
    ["chatgpt.com", "gemini", "perplexity", "copilot", "claude", "deepseek", "grok", "meta-ai", "mistral"].includes(k)
  )
    return "ai";
  // utm của thư chào khách: mail-thang-10, mail-thang-11… (Marketing/outreach).
  if (/^e?mail(-|$)/.test(k)) return "thu-chao";
  if (/^(facebook|facebook-trong-app|messenger)$|(^|\.)(messenger|facebook)\.com$/.test(k)) return "facebook";
  if (/^zalo(-trong-app)?$/.test(k)) return "zalo";
  if (/^(instagram|tiktok|youtube|twitter|linkedin)(-trong-app)?$|threads\.(com|net)$|linkedin\.com$/.test(k))
    return "mxh-khac";
  if (/(^|\.)(bing\.com|coccoc\.com|duckduckgo\.com|yandex\.[a-z]+|search\.yahoo\.com|yahoo\.com)$/.test(k))
    return "tim-kiem-khac";
  return "khac";
}
