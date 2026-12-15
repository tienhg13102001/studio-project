import { TRANG_SU_KIEN } from "#lib/trangSuKien";

/**
 * Nhãn đọc được cho trang Analytics. Tách khỏi AnalyticsTab.tsx (đợt C, 14/12/2026)
 * vì các thẻ mới (nguồn theo nhóm, trang vào đầu tiên, khách liên hệ) dùng chung.
 */

export const fmt = (n: number) => n.toLocaleString("vi-VN");

/** Nhóm nguồn — khớp danh sách NHOM_NGUON ở back-end/src/lib/nguon-khach.ts. */
export const NHAN_NHOM: Record<string, string> = {
  google: "Google",
  ai: "Trợ lý AI",
  "thu-chao": "Thư chào (email)",
  facebook: "Facebook, Messenger",
  zalo: "Zalo",
  "mxh-khac": "Mạng xã hội khác",
  "tim-kiem-khac": "Máy tìm kiếm khác",
  direct: "Trực tiếp",
  khac: "Khác",
  // Bản ghi khách có từ trước đợt C không lưu nhóm.
  "khong-ro": "Không rõ",
};

const NHAN_NGUON: Record<string, string> = {
  direct: "Trực tiếp",
  facebook: "Facebook",
  "facebook-trong-app": "Facebook (bấm trong app)",
  messenger: "Messenger",
  "l.messenger.com": "Messenger",
  instagram: "Instagram",
  "instagram-trong-app": "Instagram (bấm trong app)",
  google: "Google",
  tiktok: "TikTok",
  "tiktok-trong-app": "TikTok (bấm trong app)",
  youtube: "YouTube",
  zalo: "Zalo",
  "zalo-trong-app": "Zalo (bấm trong app)",
  twitter: "Twitter / X",
  "linkedin-trong-app": "LinkedIn (bấm trong app)",
  "l.threads.com": "Threads",
  "chatgpt.com": "ChatGPT",
  gemini: "Gemini",
  perplexity: "Perplexity",
  copilot: "Copilot",
  claude: "Claude",
  deepseek: "DeepSeek",
  grok: "Grok",
  "meta-ai": "Meta AI",
  mistral: "Mistral",
  "bing.com": "Bing",
  "coccoc.com": "Cốc Cốc",
  "duckduckgo.com": "DuckDuckGo",
  unknown: "Không rõ",
};

/** Khoá nguồn chi tiết → nhãn. Thư chào gắn utm `mail-thang-11` ⇒ "Thư tháng 11". */
export function nhanNguon(khoa: string): string {
  if (NHAN_NGUON[khoa]) return NHAN_NGUON[khoa];
  const thu = /^mail-thang-(\d+)$/.exec(khoa);
  if (thu) return `Thư tháng ${thu[1]}`;
  if (/search\.yahoo\.com$/.test(khoa)) return "Yahoo";
  return khoa;
}

export const NHAN_HANH_DONG: Record<string, string> = {
  zalo: "Bấm Zalo",
  goi: "Bấm gọi điện",
  email: "Bấm gửi email",
  "ho-so": "Mở hồ sơ năng lực",
  form: "Gửi form liên hệ",
};

/** Đổi đường dẫn thành tên đọc được. Địa chỉ dạng tên nên tự nó đã dễ đọc. */
export function nhanDuongDan(key: string): string {
  const co: Record<string, string> = {
    "/": "Trang chủ",
    "/service": "Danh sách dịch vụ",
    "/portfolio": "Portfolio",
    "/team": "Đội ngũ",
    "/contact": "Liên hệ",
    "/bang-gia": "Bảng giá sản xuất",
    "/en/bang-gia": "Bảng giá sản xuất (tiếng Anh)",
    "/bang-gia-psc": "Bảng giá cưới",
    "/bang-gia-psc/bao-gia": "Bảng giá cưới · trang tính giá",
    "/bang-gia-psc/xac-nhan": "Bảng giá cưới · trang cảm ơn",
    "/en/bang-gia-psc": "Bảng giá cưới (tiếng Anh)",
    "/en/bang-gia-psc/bao-gia": "Bảng giá cưới (tiếng Anh) · trang tính giá",
    "/en/bang-gia-psc/xac-nhan": "Bảng giá cưới (tiếng Anh) · trang cảm ơn",
    "/bai-viet": "Danh sách bài viết",
    "/ve-bee-z": "Về Bee Z",
    "/chinh-sach-bao-mat": "Chính sách bảo mật",
    "/en": "Trang chủ (tiếng Anh)",
    "/en/service": "Danh sách dịch vụ (tiếng Anh)",
    "/en/portfolio": "Portfolio (tiếng Anh)",
    "/en/team": "Đội ngũ (tiếng Anh)",
    "/en/contact": "Liên hệ (tiếng Anh)",
    "/en/chinh-sach-bao-mat": "Chính sách bảo mật (tiếng Anh)",
    // Từ 10/12/2026 các trang trên có dòng riêng; ô này chỉ còn đường gõ sai.
    khac: "Trang khác (đường dẫn lạ, 404)",
    // Khối đếm của hai bảng giá tĩnh không gửi trang vào (đợt C).
    "khong-ro": "Không rõ trang",
  };
  if (co[key]) return co[key];
  const chu = (s: string) => s.replace(/-/g, " ");
  const tienTo: [string, string][] = [
    ["/du-an/", "Dự án"],
    ["/service/", "Dịch vụ"],
    ["/bai-viet/", "Bài viết"],
    ["/en/du-an/", "Dự án (tiếng Anh)"],
    ["/en/service/", "Dịch vụ (tiếng Anh)"],
    ["/en/articles/", "Bài tiếng Anh"],
  ];
  for (const [dau, nhan] of tienTo) {
    if (key.startsWith(dau)) return `${nhan} · ${chu(key.slice(dau.length))}`;
  }
  // Trang theo loại sự kiện; bản Anh /en/su-kien/<loai> từ đợt AK (15/12/2026).
  const suKien = /^\/(en\/)?su-kien\/(.+)$/.exec(key);
  if (suKien) {
    const loai = suKien[2];
    return `Trang sự kiện${suKien[1] ? " (tiếng Anh)" : ""} · ${TRANG_SU_KIEN[loai]?.ten ?? chu(loai)}`;
  }
  return key;
}

/** "2026-12-15" → "15/12/2026". */
export const ngayDayDu = (iso: string) => iso.split("-").reverse().join("/");
