const en = {
  nav: {
    home: "Home",
    services: "Services",
    rental: "Rental",
    blog: "Blog",
    team: "Team",
    portfolio: "Portfolio",
    pricing: "Pricing",
    contact: "Contact",
    letsTalk: "Get a Quote",
  },
  portfolio: {
    // H1 of /en/portfolio (đợt J). The menu still says "Portfolio".
    pageTitle: "TVC, event and photo projects by Bee Z",
    subtitle: "A few projects and images worth showing.",
    empty: "No images yet — check back soon.",
    profileHeading: "Company profile",
    profileHint: "Drag sideways to browse · tap a page to read it",
    downloadProfile: "Download profile",
    profilePage: "Page",
    worksHeading: "Selected work",
    worksHint: "Pick a category to filter",
    all: "All",
    projectCount: "projects",
    emptyFilter: "No projects in this category yet.",
    closeReader: "Close page",
    prevPage: "Previous page",
    nextPage: "Next page",
  },
  cta: {
    contactBeez: "Get a Quote",
    // Từng là "View My Works" (ngôi "tôi", mà nút lại cuộn tới khối dịch vụ) — đợt V, mục A11.
    viewMyWorkss: "Our Services",
  },
  services: {
    sectionTitle: "What We Do",
    sectionSubtitle: "From broadcast TVCs to short-form for social",
    pageTitle: "Video production and photography in Hanoi",
  },
  featured: {
    sectionTitle: "Featured",
  },
  gallery: {
    sectionTitle: "Product Images",
    sectionSubtitle: "Behind the scenes and finished work from our shoots",
  },
  project: {
    about: "About",
    members: "Team",
    productImages: "Product Images / Behind the Scenes",
    watchMore: "Watch More",
    clickArrows: "Click arrows",
    caseStudy: {
      heading: "Case study",
      challenge: "The challenge",
      approach: "What we did",
      result: "Results",
    },
  },
  stats: {
    items: [
      { value: "800+",  label: "Projects",  icon: "UserIcon",       details: ["TVC & commercials", "Short-form", "Interviews – Brand films", "Social Media Content"] },
      { value: "400+",  label: "Clients",   icon: "UsersThreeIcon", details: ["F&B Brands", "Banking", "Health-care", "Entertainment"] },
      { value: "1B+", label: "Views", icon: "VideoIcon",      details: ["YouTube", "TikTok", "Instagram Reels", "Facebook"] },
    ],
  },
  brands: {
    badge: "Some of the brands Bee Z has worked with",
    heading: "Bee Z clients",
  },
  // Bản dịch của khối Quy trình — sửa vi.ts thì sửa cả ở đây.
  process: {
    sectionTitle: "From the first call to the finished film",
    sectionSubtitle: "How we work",
    stepLabel: "STEP",
    steps: [
      {
        title: "Brief",
        desc: "A 30-minute call or meeting. You share the goal, the audience and the budget; we confirm what we understood and come back to you.",
        when: "Within 24 hours",
      },
      {
        title: "Proposal & quote",
        desc: "Concept, moodboard, outline script and an itemised quote.",
        when: "2–3 working days",
      },
      {
        title: "Pre-production",
        desc: "Locking the script, casting, locations and the shoot schedule. You approve before the cameras roll.",
        when: "3–7 days",
      },
      {
        title: "Shoot",
        desc: "Bee Z crew and equipment. You are welcome on set, or you can watch the live feed remotely.",
        when: "1–3 shoot days",
      },
      {
        title: "Post & delivery",
        desc: "Edit, colour and sound. Three rounds of revisions included. High-quality master delivered to you.",
        when: "10–14 days",
      },
    ],
  },
  // Section heading only — the quotes themselves live in the database (Portal →
  // Nhận xét), because they change over time and must be editable without a
  // rebuild.
  testimonials: {
    sectionTitle: "What our clients say",
    sectionSubtitle: "Testimonials",
  },
  team: {
    heroLine1: "The Minds Behind",
    heroLine2: "Bee Z Production",
    heroSubtitle: "The people who actually make each project",
    aboutBadge: "About Us",
    aboutHeading: "Who We Are",
    aboutDescription: "Bee Z makes TVCs, short films and social content for brands. Concept, shoot, edit, colour and sound are handled by one team, so nothing falls through the gap between the people who think it up and the people who shoot it.",
    stats: [
      { value: "1B+", label: "Views" },
      { value: "800+", label: "Projects" },
      { value: "400+", label: "Clients" },
    ],
    meetBadge: "The Team",
    meetHeading: "Meet the Bee Z team",
  },
  footer: {
    tagline: "A production studio making TVCs, commercials and content for brands.",
    quickLinks: "Quick Links",
    contact: "Contact",
    hours: "Working Hours",
    followUs: "Follow Us",
    rights: "© {year} Bee Z Production.",
    visitors: "Visitors",
    legal: "CÔNG TY TNHH TRUYỀN THÔNG BEE Z PRODUCTION · Tax code 0110989139",
    profile: "Company profile (PDF)",
    privacy: "Privacy policy",
    internal: "Staff login",
  },
  contact: {
    title: "Contact",
    pageTitle: "Contact Bee Z Production in Hanoi",
    phuDe: "Office in Hanoi, with a crew in Ho Chi Minh City (Saigon). Tell us about your project and Bee Z will get back to you.",
    intro:
      "Questions about services, pricing or anything else — just write. Bee Z will answer.",
    emailLabel: "Email",
    phoneLabel: "Phone",
    phoneZaloLabel: "Phone · Zalo",
    locationLabel: "Location",
    workingHours: "Working Hours",
    connectWithUs: "Follow Bee Z",
    formTitle: "Send a Message",
    sentTitle: "Message sent!",
    sentDesc: "We'll get back to you as soon as possible.",
    sendAnother: "Send a new message",
    nameLabel: "Full Name",
    namePlaceholder: "Your name",
    phoneFieldLabel: "Phone",
    serviceLabel: "Service of Interest",
    servicePlaceholder: "Select a service",
    messageLabel: "Message",
    messagePlaceholder: "Tell us about the project...",
    submit: "Send Message",
    lienHeGoiY: "Fill in your email or phone number, at least one.",
    loiTen: "Please tell us your name.",
    loiLoiNhan: "Tell us a little about the project so we can quote accurately.",
    loiLienHe: "Add an email or a phone number so Bee Z can get back to you.",
    loiEmail: "That email doesn't look right, e.g. name@company.com.",
    loiSdt: "That phone number looks too short.",
    loiGui: "Couldn't send. Please try again, or call us on {so}.",
    // Khách nước ngoài: số của họ có mã nước, không phải "09xx" (đợt AP, K3).
    phonePlaceholder: "Your number, with country code",
  },
  service: {
    // Same shared number set — see vi.ts. The experience badge was removed on purpose.
    // Gold line under the service name in the H1. Generic fallback, used only
    // when a service tag has no entry in `heroAccentByTag`.
    heroAccent: "Video Production",
    /**
     * Per-vertical accent line, looked up by the service's `tag`.
     *
     * WHY PER-PAGE: the H1 is a page's strongest signal. All six service pages
     * used to end their H1 with the same "Video Production", so half of every
     * H1 was identical — diluting the one thing that should be sharp. The
     * wedding page was also plainly wrong: wedding photography is not video
     * production.
     *
     * A new vertical with no entry here falls back to the generic line rather
     * than breaking the page.
     */
    heroAccentByTag: {
      // MUST match DONG_VANG_EN in scripts/prerender-meta.mjs character for
      // character (including the \u00a0 no-break spaces). Location added in đợt J
      // so the English H1 carries "Hanoi" like the Vietnamese one.
      TVC: "Brand commercials in Hanoi\u00a0& HCMC",
      "F&B": "Food & product on camera in Hanoi\u00a0& HCMC",
      LOOKBOOK: "Fashion lookbooks & campaigns in Hanoi\u00a0& HCMC",
      SHORT: "Short-form for social in Hanoi\u00a0& HCMC",
      EVENT: "Events & concerts in Hanoi\u00a0& HCMC",
      WEDDING: "Wedding photos and film in Hanoi\u00a0& HCMC",
    } as Record<string, string>,
    heroTagline:
      "Talking head, motion graphics, memes and trend-based video, for any industry.",
    startProject: "Get a Quote",
    xemBangGiaCuoi: "See wedding prices",
    viewWork: "View Work",
    faqTitle: "Frequently Asked Questions",
    showcaseTitle: "Video Showcase",
    showcaseSubtitle: "Selected Bee Z projects",
    showcaseSubtitleOf: "Selected {ten} projects by Bee Z",
    featuredBadge: "Featured",
    ctaTitle: "Have a project in mind?",
    ctaSubtitle: "Send Bee Z your brief and get a proposal and quote within 2–3 working days.",
    ctaButton: "Get a Quote",
    ctaTitleBySlug: {
      "san-xuat-tvc": "Have a TVC to produce?",
      "do-an-thuc-uong-f-b": "Need photos and video for food or products?",
      "lookbook-thoi-trang": "Launching a new collection?",
      "noi-dung-dang-ngan": "Ready to start short-form?",
      "quay-phim-chup-anh-su-kien": "Have an event to cover?",
      "quay-phim-chup-anh-cuoi": "Planning your wedding?",
    } as Record<string, string>,
    ctaSubtitleBySlug: {
      "quay-phim-chup-anh-su-kien": "Send the date, venue and number of cameras — get a quote the same day.",
      "quay-phim-chup-anh-cuoi": "Send your wedding date and venue — Bee Z Wedding Film will call back to confirm availability.",
    } as Record<string, string>,
    highlights: [
      {
        title: "Talking Head Videos",
        desc: "An expert on camera, with motion graphics.",
      },
      {
        title: "Trend-Based Content",
        desc: "Memes, trending audio, formats that are working now.",
      },
      {
        title: "Multi-Platform",
        desc: "TikTok, YouTube Shorts, Facebook & Instagram Reels.",
      },
    ],
    stats: [
      { value: "800+", label: "Projects" },
      { value: "9", label: "Years Experience" },
      { value: "1B+", label: "Combined Views" },
      { value: "4", label: "Platforms" },
    ],
  },
} as const;

export default en;
