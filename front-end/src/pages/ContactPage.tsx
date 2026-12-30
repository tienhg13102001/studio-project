import PageHero from "#components/organisms/PageHero";
import Reveal from "#components/Reveal";
import Seo from "#components/Seo";
import { seoTrangTinh } from "#lib/seoTrangTinh";
import { Button } from "#components/ui/button";
import { Input } from "#components/ui/input";
import { Label } from "#components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "#components/ui/select";
import { Textarea } from "#components/ui/textarea";
import { useContact } from "#hooks/useContact";
import { useServices } from "#hooks/useServices";
import { useLanguage, useTranslation } from "#i18n";
import { apiPost } from "#lib/api";
import { localized } from "#lib/localized";
import {
  ClockIcon,
  EnvelopeSimpleIcon,
  FacebookLogoIcon,
  InstagramLogoIcon,
  MapPinIcon,
  PaperPlaneTiltIcon,
  SpinnerIcon,
} from "@phosphor-icons/react";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import LogoZalo from "../assets/icons/LogoZalo";
import { hienSoDienThoai, lienKetGoi } from "#lib/soDienThoai";

type FormState = {
  name: string;
  email: string;
  phone: string;
  service: string;
  message: string;
  /**
   * Ô bẫy chống máy gửi tự động: ẩn hoàn toàn với người dùng thật, nhưng công cụ
   * spam thì điền vào mọi ô nó nhìn thấy trong mã nguồn. Máy chủ thấy ô này có
   * nội dung là bỏ qua lượt gửi đó.
   */
  website: string;
};

const EMPTY_FORM: FormState = { name: "", email: "", phone: "", service: "", message: "", website: "" };

const ContactPage: React.FC = () => {
  const { lang } = useLanguage();
  const t = useTranslation();
  const { data: contact, loading, error } = useContact();
  const { data: services } = useServices(lang);

  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  // Lỗi từng ô, chỉ hiện sau lần bấm gửi đầu tiên (đợt V, mục C3).
  const [daBamGui, setDaBamGui] = useState(false);

  // Đi từ trang một mảng (nút "Nhận báo giá" ở trang dịch vụ, trang /su-kien) thì
  // chọn sẵn dịch vụ đó: ?dich-vu=<slug> (đợt AP, mục K1). Khách vẫn đổi được;
  // chỉ là giá trị mặc định khi khách chưa tự chọn, không đè lựa chọn của khách.
  // Suy ra lúc vẽ, không ghi vào state bằng effect: danh sách dịch vụ về sau
  // nên effect sẽ phải gọi setState thêm một lượt vẽ.
  const [thamSo] = useSearchParams();
  const dichVuTuTrang = thamSo.get("dich-vu");
  const dichVuSan = (dichVuTuTrang && services?.find((x) => x.slug === dichVuTuTrang)?.id) || "";
  const dichVuChon = form.service || dichVuSan;

  const set =
    (field: keyof FormState) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setForm((prev) => ({ ...prev, [field]: e.target.value }));

  /**
   * Kiểm ngay trên máy khách trước khi gửi (đợt V, mục C3). Trước đây bấm gửi
   * khi bỏ trống cả 5 ô thì form vẫn gửi, máy chủ từ chối bằng một dòng tiếng
   * Anh; gõ email "abc" kèm tên và lời nhắn thì form báo "Đã gửi" mà Bee Z không
   * có cách nào liên lạc lại — mất khách thật.
   */
  const emailRong = !form.email.trim();
  const sdtRong = !form.phone.trim();
  const loi: Partial<Record<"name" | "message" | "email" | "phone", string>> = {};
  if (!form.name.trim()) loi.name = t.contact.loiTen;
  if (!form.message.trim()) loi.message = t.contact.loiLoiNhan;
  if (emailRong && sdtRong) loi.email = t.contact.loiLienHe;
  if (!emailRong && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) loi.email = t.contact.loiEmail;
  if (!sdtRong && form.phone.replace(/\D/g, "").length < 9) loi.phone = t.contact.loiSdt;
  const loiHien = daBamGui ? loi : {};
  const o = (sai: boolean) =>
    `bg-background/60 text-foreground placeholder:text-muted-foreground h-11 text-base md:h-9 md:text-sm ${
      sai ? "border-destructive focus:border-destructive" : "border-border focus:border-primary"
    }`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setDaBamGui(true);
    const dau = (["name", "email", "phone", "message"] as const).find((k) => loi[k]);
    if (dau) {
      // Đưa con trỏ vào ô sai đầu tiên — trên điện thoại khách thấy ngay ô cần sửa.
      document.getElementById(`lh-${dau}`)?.focus();
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      await apiPost("/api/contact/inquiry", { ...form, service: dichVuChon });
      setSent(true);
      setForm(EMPTY_FORM);
      setDaBamGui(false);
    } catch {
      // Không in nguyên văn lỗi máy chủ (tiếng Anh, kỹ thuật) cho khách.
      setSubmitError(t.contact.loiGui.replace("{so}", hienSoDienThoai(contact?.phone, lang) || hienSoDienThoai("0967335577", lang)));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="border-primary h-10 w-10 animate-spin rounded-full border-4 border-t-transparent" />
      </div>
    );
  }

  if (error || !contact) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-muted-foreground">{error ?? "Contact not found"}</p>
      </div>
    );
  }

  const socialItems: { key: keyof typeof contact.socials; icon: React.ReactNode; label: string }[] =
    [
      { key: "instagram", icon: <InstagramLogoIcon size={16} />, label: "Instagram" },
      { key: "facebook", icon: <FacebookLogoIcon size={16} />, label: "Facebook" },
      { key: "zalo", icon: <LogoZalo className="h-4 w-4" />, label: "Zalo" },
    ];

  // const inputClass =
  //   "w-full rounded-lg border border-border bg-background/60 px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-colors";

  return (
    <div className="min-h-screen">
      <Seo {...seoTrangTinh("/contact", lang)} path="/contact" />
      <PageHero
        title={t.contact.pageTitle}
        subtitle={t.contact.phuDe}
      />

      <div className="mx-auto max-w-7xl px-6 pb-24 md:px-12">
        <div className="grid gap-8 lg:grid-cols-2">
          {/* ── Left: Contact info ─────────────────────────── */}
          <Reveal direction="right">
            {/* lg:pt-[25px] = viền 1px + đệm 24px của thẻ form bên phải, để "Liên hệ" và
                "Gửi tin nhắn" đứng trên cùng một đường ngang (đợt AQ, mục T9). */}
            <div className="flex flex-col gap-6 lg:pt-[25px]">
              <div>
                <h2 className="text-foreground text-xl font-bold">{t.contact.title}</h2>
                <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                  {t.contact.intro}
                </p>
              </div>

              {/* Số điện thoại là điểm nhấn của trang (đợt AQ, mục M8): trước nằm dòng 2/3,
                  15px như email. Màu chữ thường, vàng để dành cho nút. */}
              {contact.phone && (
                <div>
                  <p className="text-muted-foreground mb-1.5 text-xs font-semibold tracking-[0.08em] uppercase">
                    {t.contact.phoneZaloLabel}
                  </p>
                  <a
                    href={lienKetGoi(contact.phone)}
                    className="text-foreground hover:text-primary inline-flex min-h-11 items-center text-3xl font-bold tracking-[-0.02em] transition-colors"
                  >
                    {hienSoDienThoai(contact.phone, lang)}
                  </a>
                </div>
              )}

              {/* Working hours: ngay dưới số điện thoại — khách gọi thì cần biết giờ. */}
              {contact.workingHours.length > 0 && (
                <div>
                  <div className="mb-2 flex items-center gap-2">
                    <ClockIcon size={15} className="text-muted-foreground" />
                    <p className="text-foreground text-sm font-semibold">
                      {t.contact.workingHours}
                    </p>
                  </div>
                  <div className="flex flex-col gap-1">
                    {contact.workingHours.map((row, i) => (
                      <div key={i} className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">{localized(row.label, lang)}</span>
                        <span className="text-foreground font-medium">
                          {localized(row.hours, lang)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Info items */}
              <div className="flex flex-col gap-4">
                {[
                  {
                    icon: <EnvelopeSimpleIcon size={18} weight="duotone" />,
                    label: t.contact.emailLabel,
                    value: contact.email,
                    href: `mailto:${contact.email}`,
                  },
                  {
                    icon: <MapPinIcon size={18} weight="duotone" />,
                    label: t.contact.locationLabel,
                    value: localized(contact.address, lang),
                    // Địa chỉ mở Google Maps để chỉ đường (đợt V, mục C5).
                    href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(localized(contact.address, "vi"))}`,
                  },
                ].map(({ icon, label, value, href }) => (
                  // Cả hàng (icon + chữ) là một vùng bấm cao tối thiểu 44px (đợt V,
                  // mục C5 — trước chỉ dòng chữ cao 18px bấm được).
                  <a
                    key={label}
                    href={href}
                    {...(href.startsWith("https:") ? { target: "_blank", rel: "noopener" } : {})}
                    className="group -mx-2 flex min-h-11 items-start gap-3 rounded-xl px-2 py-1.5 transition-colors hover:bg-foreground/5"
                  >
                    <div className="bg-muted text-muted-foreground group-hover:text-primary mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors">
                      {icon}
                    </div>
                    <div>
                      <p className="text-muted-foreground text-xs">{label}</p>
                      <p className="text-foreground group-hover:text-primary text-sm font-medium transition-colors">{value}</p>
                    </div>
                  </a>
                ))}
              </div>

              {/* Social links */}
              {Object.values(contact.socials).some(Boolean) && (
                <div>
                  <p className="text-foreground mb-2 text-sm font-semibold">
                    {t.contact.connectWithUs}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {socialItems.map(
                      ({ key, icon, label }) =>
                        contact.socials[key] && (
                          <a
                            key={key}
                            href={contact.socials[key]}
                            target="_blank"
                            rel="noopener noreferrer"
                            // Bo 14px, cao 44px, chữ 14px (đợt V, mục P1 — trước là viên
                            // thuốc cao 30px chữ 12px).
                            className="border-border text-muted-foreground hover:text-foreground hover:border-primary flex min-h-11 items-center gap-2 rounded-xl border px-3.5 text-sm transition-colors"
                          >
                            {icon}
                            {label}
                          </a>
                        ),
                    )}
                  </div>
                </div>
              )}
            </div>
          </Reveal>

          {/* ── Right: Form ────────────────────────────────── */}
          {/* Điện thoại: form lên TRƯỚC khối thông tin (đợt AP, mục K1). Trước đây bấm
              "Nhận báo giá" xong, màn đầu chỉ có tiêu đề, email, địa chỉ, giờ làm việc:
              form bắt đầu ở y=981 mà thanh liên hệ đáy che từ y=779. Máy tính vẫn
              hai cột như cũ (thông tin trái, form phải). */}
          <Reveal direction="left" delay={120} className="order-first lg:order-none">
            <div className="border-border bg-background/40 rounded-2xl border p-6 backdrop-blur-sm">
              <h2 className="text-foreground mb-5 text-xl font-bold">{t.contact.formTitle}</h2>

              {sent ? (
                <div className="flex flex-col items-center gap-3 py-12 text-center">
                  <div className="bg-primary/10 text-primary flex h-14 w-14 items-center justify-center rounded-full">
                    <PaperPlaneTiltIcon size={28} weight="duotone" />
                  </div>
                  <p className="text-foreground font-semibold">{t.contact.sentTitle}</p>
                  <p className="text-muted-foreground text-sm">{t.contact.sentDesc}</p>
                  <Button
                    variant="link"
                    onClick={() => setSent(false)}
                    className="text-primary mt-2 h-auto p-0 text-sm underline underline-offset-2"
                  >
                    {t.contact.sendAnother}
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
                  {/* Nhãn 14px gắn với ô (bấm chữ là vào ô), lỗi tiếng Việt 14px
                      ngay dưới từng ô, viền đỏ — đợt V, mục C3 + C4. */}
                  <div>
                    <Label htmlFor="lh-name" className="text-foreground mb-1.5 text-sm">
                      {t.contact.nameLabel} <span className="text-primary">*</span>
                    </Label>
                    {/* Ô nhập chữ 16px, cao 44px trên điện thoại (24/11/2026): chữ nhỏ
                        hơn 16px thì iPhone tự phóng to cả trang khi chạm vào ô. */}
                    <Input
                      id="lh-name"
                      type="text"
                      autoComplete="name"
                      placeholder={t.contact.namePlaceholder}
                      value={form.name}
                      onChange={set("name")}
                      aria-invalid={!!loiHien.name}
                      aria-describedby={loiHien.name ? "lh-name-loi" : undefined}
                      className={o(!!loiHien.name)}
                    />
                    {loiHien.name && <p id="lh-name-loi" className="text-destructive mt-1.5 text-sm">{loiHien.name}</p>}
                  </div>

                  <div className="flex flex-col gap-4">
                    <div>
                      <Label htmlFor="lh-email" className="text-foreground mb-1.5 text-sm">
                        Email
                      </Label>
                      <Input
                        id="lh-email"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        placeholder="email@example.com"
                        value={form.email}
                        onChange={set("email")}
                        aria-invalid={!!loiHien.email}
                        aria-describedby={loiHien.email ? "lh-email-loi" : "lh-lien-he-goi-y"}
                        className={o(!!loiHien.email)}
                      />
                      {loiHien.email && <p id="lh-email-loi" className="text-destructive mt-1.5 text-sm">{loiHien.email}</p>}
                    </div>

                    <div>
                      <Label htmlFor="lh-phone" className="text-foreground mb-1.5 text-sm">
                        {t.contact.phoneFieldLabel}
                      </Label>
                      <Input
                        id="lh-phone"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        placeholder={t.contact.phonePlaceholder}
                        value={form.phone}
                        onChange={set("phone")}
                        aria-invalid={!!loiHien.phone}
                        aria-describedby={loiHien.phone ? "lh-phone-loi" : "lh-lien-he-goi-y"}
                        className={o(!!loiHien.phone)}
                      />
                      {loiHien.phone && <p id="lh-phone-loi" className="text-destructive mt-1.5 text-sm">{loiHien.phone}</p>}
                      <p id="lh-lien-he-goi-y" className="text-muted-foreground mt-1.5 text-sm">
                        <span className="text-primary">*</span> {t.contact.lienHeGoiY}
                      </p>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="lh-service" className="text-foreground mb-1.5 text-sm">{t.contact.serviceLabel}</Label>
                    <Select
                      value={dichVuChon}
                      onValueChange={(v) => setForm((prev) => ({ ...prev, service: v }))}
                    >
                      {/* Cùng cao, cùng màu chữ gợi ý với các ô khác (đợt V, mục C4):
                          trước cao 42px khi ô khác 36px, chữ "Chọn dịch vụ" trắng như
                          đã chọn sẵn. */}
                      <SelectTrigger
                        id="lh-service"
                        className="border-border bg-background/60 text-foreground focus:border-primary focus:ring-primary data-[placeholder]:text-muted-foreground h-11 w-full rounded-md border px-3 py-0 text-base transition-colors focus:ring-1 focus:outline-none md:h-9 md:text-sm"
                      >
                        <SelectValue placeholder={t.contact.servicePlaceholder} />
                      </SelectTrigger>
                      <SelectContent>
                        {(services ?? []).map((s) => (
                          <SelectItem key={s.id} value={s.id} className="min-h-11 md:min-h-8">
                            {s.title}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="lh-message" className="text-foreground mb-1.5 text-sm">
                      {t.contact.messageLabel} <span className="text-primary">*</span>
                    </Label>
                    <Textarea
                      id="lh-message"
                      rows={4}
                      placeholder={t.contact.messagePlaceholder}
                      value={form.message}
                      onChange={set("message")}
                      aria-invalid={!!loiHien.message}
                      aria-describedby={loiHien.message ? "lh-message-loi" : undefined}
                      className={`bg-background/60 text-foreground placeholder:text-muted-foreground min-h-25 text-base md:text-sm ${loiHien.message ? "border-destructive focus:border-destructive" : "border-border focus:border-primary"}`}
                    />
                    {loiHien.message && <p id="lh-message-loi" className="text-destructive mt-1.5 text-sm">{loiHien.message}</p>}
                  </div>

                  {/*
                    Ô bẫy chống máy gửi tự động — người dùng thật KHÔNG BAO GIỜ
                    thấy hay chạm tới ô này: ẩn khỏi màn hình, ẩn khỏi trình đọc
                    màn hình, và bị bỏ qua khi bấm phím Tab. Công cụ spam thì đọc
                    mã nguồn và điền vào mọi ô, nên có nội dung ở đây là dấu hiệu
                    gần như chắc chắn của máy.
                  */}
                  <div aria-hidden="true" className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden">
                    <label htmlFor="website-hp">Để trống ô này</label>
                    <input
                      id="website-hp"
                      type="text"
                      name="website"
                      tabIndex={-1}
                      autoComplete="off"
                      value={form.website}
                      onChange={set("website")}
                    />
                  </div>

                  {submitError && (
                    <p role="alert" className="text-destructive text-sm">
                      {submitError}
                    </p>
                  )}

                  <Button
                    type="submit"
                    disabled={submitting}
                    className="bg-primary text-primary-foreground hover:bg-primary/90 flex h-auto min-h-11 items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold transition-colors disabled:opacity-60"
                  >
                    {submitting ? (
                      <SpinnerIcon size={16} className="animate-spin" />
                    ) : (
                      <PaperPlaneTiltIcon size={16} weight="fill" />
                    )}
                    {t.contact.submit}
                  </Button>
                </form>
              )}
            </div>
          </Reveal>
        </div>
      </div>
    </div>
  );
};

export default ContactPage;
