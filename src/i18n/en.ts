// All English copy for the site. Same keys as ar.ts (TypeScript enforces it).
// **…** inside a string = the highlighted (gold) part.

import type { Dict } from "./ar";

export const en: Dict = {
  meta: {
    langName: "English",
  },
  nav: {
    links: {
      gold: "Golden Points",
      data: "Data",
      work: "Work",
      skills: "Skills",
      certs: "Certificates",
      contact: "Contact",
    },
    home: "Home",
    primary: "Main navigation",
    sectionMap: "Section map",
    lang: "ع",
    langLabel: "التبديل إلى العربية",
    skipToContent: "Skip to content",
  },
  intro: {
    tag: "Every dataset has a point that changes the story…",
    sub: "From numbers to meaning…",
  },
  hero: {
    tagline: "Every dataset has a point that changes the story. I look for it, and sometimes I am it.",
    taglineGold: "I am it",
    sub: "From numbers to meaning, and from meaning to platforms that work.",
    stats: {
      gpa: "GPA out of 4",
      works: "works",
      fields: "fields",
      platforms: "live platforms",
    },
    available: "Open to a co-op internship · January 2027",
    ctaWork: "Explore the work",
    ctaContact: "Get in touch",
    hint: "Move your cursor over the rose, then scroll down ↓",
    hintTouch: "Touch the rose and drag your finger, then scroll down ↓",
    scene: "Behind the title, a rose of colored points opens into twelve petals, one of them gold.",
  },
  sana: {
    name: "Sana",
    line: "I'm Sana, a small flash that shows you what you're looking for.",
    lineName: "Sana",
    placeholder: "Ask Sana… e.g. What is her strongest data work?",
    send: "Ask",
    chips: ["What are her key strengths?", "Show me her dashboards", "What platforms has she built?"],
    goSection: "Go to",
    goWork: "Open",
    goFilter: "Explore the work",
    goCv: "Download the CV",
    goContact: "Contact Raghd",
  },
  gold: {
    code: "dataset.goldenPoints()",
    title: "Golden Points",
    leadPre: "845 points stand for my major, and ",
    leadGold: "five golden points",
    leadPost: " sit far from the cluster: skills from outside my field, and what makes my work different.",
    labels: {
      writing: "Content writing",
      design: "Visual design",
      presenting: "Presenting",
      "learning-design": "Learning design",
      prompting: "AI prompting",
    },
    scene: "A large cluster of teal points stands for the major, with five gold points far from it:",
  },
  data: {
    code: "SELECT field, COUNT(*) FROM works",
    lead: "works across five fields, from data dashboards to systems analysis, information security, and interactive platforms.",
    note: "A single work can belong to more than one field.",
    fields: {
      dashboards: "Dashboards",
      web: "Platforms & web",
      ai: "AI",
      systems: "Systems analysis",
      security: "Information security",
    },
    scene: "Columns of points for the number of works in each field:",
  },
  work: {
    code: "SELECT * FROM works → ",
    title: "Work",
    next: "Next",
    prev: "Previous",
    rail: "Works gallery: swipe or use the arrow keys",
    openWork: "Open the work →",
    openViewer: "Open the viewer →",
    viewerFor: "Open the viewer: ",
    caseStudy: "Read the case study",
    showing: "Showing: ",
    showAll: "Show all",
    cover: {
      weeks: "weeks",
      sar: "SAR",
      risks: "risks",
    },
    scene: "Faint colored dust drifts behind the works gallery.",
  },
  works: {
    "ai-journey": {
      title: "AI Journey",
      label: "Dashboard · Power BI",
      desc: "A 10-page report tracing 850 notable AI models from 1950 to 2025.",
      build: ["A 10-page Power BI report with side navigation between pages.", "Data source: Epoch AI, 850 models from 1950 to 2025.", "Pages: overview, timeline, country race, organization race, domains, model size, compute, open vs. closed, key findings."],
      metrics: ["models", "countries", "organizations", "peak year", "models since 2020", "Google models", "language models", "parameters, largest model", "highest training cost"],
      media: {
        "ai-journey-01-overview": {
          tab: "Overview",
          alt: "Overview page: 850 models, 29 countries, 299 organizations, peak year 2023, with a yearly new-models curve and a donut of developer types.",
        },
        "ai-journey-02-timeline": {
          tab: "Timeline",
          alt: "Timeline page: models per decade and cumulative growth, with 431 models since 2020.",
        },
        "ai-journey-03-countries": {
          tab: "Countries",
          alt: "Country race page: countries ranked by model count with a treemap; the USA at 63% and 10 Arab models.",
        },
        "ai-journey-04-organizations": {
          tab: "Organizations",
          alt: "Organization race page: companies at 68%, Google leading with 186 models, and developer type per decade.",
        },
        "ai-journey-05-domains": {
          tab: "Domains",
          alt: "Domains page: language is the largest domain with 397 models, with a treemap of models by domain.",
        },
        "ai-journey-06-model-size": {
          tab: "Model size",
          alt: "Model size page: the largest model at 2 trillion parameters, a scatter of size over time, and a table of the largest models.",
        },
        "ai-journey-07-compute": {
          tab: "Compute",
          alt: "Compute and cost page: highest training cost of $51M, the most used training chips, and a scatter of compute over time.",
        },
        "ai-journey-08-open-closed": {
          tab: "Open vs. closed",
          alt: "Open vs. closed page: 42% of models with known access are open-weight, and access type per decade.",
        },
        "ai-journey-09-insights": {
          tab: "Key findings",
          alt: "Key findings page: six cards on the post-2020 boom, companies leading, the USA ahead, the age of language, size and cost, and growing openness.",
        },
      },
      links: [],
    },
    "taif-rose": {
      title: "Taif Rose Farm Sales",
      label: "Dashboard · Power BI",
      desc: "SAR 411,730 in revenue at a 59.5% profit margin across five farms.",
      build: ["A 3-sheet Excel model: sales (828 rows before cleaning), products (9), farms (5).", "Cleaned with Power Query: 8 duplicate orders removed, leaving 820.", "DAX measures and two Power BI pages: “Overall performance” and “Farms and customers”.", "Recommendations: prepare stock and marketing before March, offers in slow months, strengthen the online store, expand in Riyadh and Jeddah."],
      metrics: ["SAR revenue", "SAR profit", "profit margin", "orders", "avg. rating", "of revenue in harvest season", "SAR in April alone", "of revenue from wholesale", "Taif's share (SAR 160,230)"],
      media: {
        "taif-rose-01-performance": {
          tab: "Overall performance",
          alt: "Overall performance page: SAR 412K revenue, 245K profit, 59.5% margin, 820 orders, 4.1 rating, with monthly revenue peaking in April and revenue by product and sales channel.",
        },
        "taif-rose-02-farms": {
          tab: "Farms and customers",
          alt: "Farms and customers page: revenue and profit per farm, orders by season, average rating per farm, and revenue by customer city with Taif first.",
        },
      },
      links: [],
    },
    bosla: {
      title: "Bosla",
      label: "AI agent",
      desc: "A bilingual conversational agent that guides MIS students toward the right career path.",
      build: ["A bilingual (Arabic/English) chat agent running in the browser.", "Guides MIS students to a suitable career path."],
      metrics: ["languages"],
      media: {
        bosla: {
          tab: "Home",
          alt: "Screenshot of the Bosla home page",
        },
      },
      links: ["Open Bosla"],
    },
    "under-the-light": {
      title: "Under the Light",
      label: "Interactive platform",
      desc: "A theater-themed course review: 21 “shows” covering HTML, CSS, and JavaScript.",
      build: ["21 “shows” in 4 units: theory, HTML, CSS, JavaScript.", "A “show booklet”, a “prompter’s box”, and an “opening night”."],
      metrics: ["shows", "units"],
      media: {
        "under-the-light": {
          tab: "Home",
          alt: "Screenshot of the Under the Light home page",
        },
      },
      links: ["Open the platform"],
    },
    "bi-order": {
      title: "One Order",
      label: "Interactive platform",
      desc: "A café story in Taif where the visitor follows a single order through six analytics stations.",
      build: ["The story of a Taif café with three branches; the visitor is a data analyst following one order.", "6 stations that unlock in order: BI intro, storage, descriptive, predictive 1 and 2, prescriptive.", "A closing chapter on BPM and BSC."],
      metrics: ["stations", "branches in the story"],
      media: {
        "bi-order": {
          tab: "Home",
          alt: "Screenshot of the One Order home page",
        },
      },
      links: ["Open the platform"],
    },
    "rasin-night": {
      title: "A Night in Rasin",
      label: "Interactive platform",
      desc: "Seven chapters of rooms and clues, with doors that open only to the right answer.",
      build: ["7 chapters in 75 sections.", "A story mode with rooms, clues, and doors that open when you answer.", "An “investigation room” with quizzes, flashcards, and comparisons."],
      metrics: ["chapters", "sections"],
      media: {
        "rasin-night": {
          tab: "Home",
          alt: "Screenshot of the A Night in Rasin home page",
        },
      },
      links: ["Open the platform"],
    },
    "rasin-center": {
      title: "Rasin Center + Risk Register",
      label: "Security & risk",
      desc: "Security design for a three-floor building with 144 devices, plus a risk register built on the National Cybersecurity Authority template.",
      build: ["A 3-floor, 54-room building split into 5 security zones (Z0–Z4).", "144 security devices including 46 cameras, and an access matrix for 9 roles.", "A risk register on the NCA template: 5 risks with treatment plans."],
      metrics: ["floors", "rooms", "security zones", "security devices", "cameras", "roles in the access matrix", "avg. risk score before → after", "avg. risk reduction"],
      media: {
        "rasin-risk-01-register": {
          tab: "Risk register",
          alt: "Rasin risk register: five risks with description, category, likelihood, impact, level, current controls, treatment strategy, and owner.",
        },
        "rasin-risk-02-heatmap": {
          tab: "Heat map",
          alt: "Two 5×5 risk heat maps before and after treatment, with a table of each risk moving from inherent to residual level.",
        },
        "rasin-risk-03-summary": {
          tab: "Summary",
          alt: "Risk summary: average score 14.6 before and 6.0 after treatment, a 59% reduction, with bars per risk and two level distributions.",
        },
      },
      links: ["Interactive presentation"],
    },
    "jarir-loyalty": {
      title: "Jarir Loyalty System",
      label: "Systems analysis & design",
      desc: "A manager interview and a 72-customer survey, use case, class, and BPMN models, and a 9-table database.",
      build: ["An interview with the Taif branch manager and a 72-customer survey.", "Use case, class, and BPMN diagrams.", "A 9-table database, with Bronze, Silver, and Gold tiers, points, and rewards."],
      metrics: ["customers surveyed", "database tables", "membership tiers"],
      media: {
        "jarir-01-requirements": {
          tab: "Requirements",
          alt: "Functional requirements per user (customer, employee, admin), such as signing in, viewing points and tier, redeeming, and adding points after a purchase.",
        },
        "jarir-02-problem-solution": {
          tab: "Problem & solution",
          alt: "How the requirements solve the current problem: real loyalty instead of a fixed discount, a better in-app experience, and a stronger loyalty journey.",
        },
        "jarir-03-usecase-intro": {
          tab: "Use case intro",
          alt: "Requirements summary and use case introduction: actors, turning requirements into a model, include/extend relations, and the system boundary.",
        },
        "jarir-04-usecase": {
          tab: "Use case",
          alt: "Use case diagram of the Jarir loyalty system: customer, employee, and admin, with cases such as login, redeem points, upgrade tier, and send notifications.",
        },
        "jarir-05-class": {
          tab: "Class",
          alt: "Class diagram: abstract user, customer, employee, admin, loyalty account, purchase, reward, and notification, with attributes, methods, and relations.",
        },
        "jarir-06-bpmn": {
          tab: "BPMN",
          alt: "BPMN diagram of the loyalty process with customer, employee, system, and admin lanes: from sign-up and purchase to point calculation and reward redemption.",
        },
        "jarir-07-database": {
          tab: "Database",
          alt: "Database design: user, admin, employee, customer, loyalty account, purchase, reward, customer reward, and notification tables with primary and foreign keys.",
        },
        "jarir-08-employee-ui": {
          tab: "Employee UI",
          alt: "Proposed employee mobile screen: search by customer number, quick actions to add points and apply a reward discount, and today's sales summary.",
        },
      },
      links: [],
    },
    sanadak: {
      title: "Sanadak Tech",
      label: "Project plan",
      desc: "A complete PMI plan for a technical-support platform.",
      build: ["A PMI plan: charter, scope, WBS, critical path.", "A platform connecting small businesses with technicians."],
      metrics: ["weeks", "SAR budget", "risks", "stakeholders"],
      media: {
        sanadak: {
          tab: "Cover",
          alt: "Cover image for Sanadak Tech",
        },
      },
      links: ["Interactive presentation"],
    },
  },
  cases: {
    code: "case_study",
    "taif-rose": {
      title: "Why do Taif roses sell for only three months a year?",
      steps: [
        {
          head: "The question",
          text: "When do rose products sell, and which products, channels, farms, and cities bring the most revenue and the happiest customers?",
        },
        {
          head: "The data",
          text: "828 sales records, 9 products, and 5 farms, cleaned in Power Query: 8 duplicate orders removed (leaving 820), city names standardized, and missing ratings flagged rather than imputed so the average stays honest.",
        },
        {
          head: "The finding",
          text: "The March–May harvest season brought in **43% of the year's revenue** in three months, with April alone close to five times February. Wholesale shops accounted for **52% of revenue**, a heavy dependence on a small group of buyers.",
        },
        {
          head: "The recommendation",
          text: "Build stock and marketing ahead of March, run offers in the slow months (September to November), and strengthen the online store, the lowest-rated channel (3.9 / 5), to diversify income.",
        },
      ],
    },
    "rasin-center": {
      title: "Where does risk begin in a security building?",
      steps: [
        {
          head: "The question",
          text: "What are the most serious threats to a virtual three-floor, 54-room security center, and how can they be brought down to an acceptable level?",
        },
        {
          head: "The method",
          text: "A risk register on the National Cybersecurity Authority template: likelihood × impact on a 5×5 matrix, with every control mapped to ECC-2:2024, ISO/IEC 27001, and NIST SP 800-53.",
        },
        {
          head: "The finding",
          text: "The most serious risk was **unauthorized access due to missing identity management (20 of 25, critical)**, and the average risk score stood at 14.6.",
        },
        {
          head: "The result",
          text: "After treatment the average fell to **6.0 (−59%)**, unauthorized access dropped from 20 to 8, and the fire and flood risk was transferred to a third party.",
        },
      ],
    },
  },
  viewer: {
    tabs: {
      render: "Render",
      source: "Source",
      data: "Data",
      case: "Case study",
    },
    tools: "Tools",
    howBuilt: "How it was built",
    page: "Page",
    of: "of",
    prev: "Previous",
    next: "Next",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    close: "Close",
    interactive: "Interactive",
    pages: "pages",
    reportPages: "Report pages",
    coverAlt: "Text cover for the project: ",
  },
  heat: {
    title: "Rasin risk register: heat map",
    lead: "Rebuilt from the real numbers. Switch between before and after treatment and watch each risk move.",
    before: "Before treatment",
    after: "After treatment",
    likelihood: "Likelihood →",
    impact: "Impact",
    avgScore: "Average score",
    reduction: "Average reduction",
    risk: "Risk",
    treatment: "Treatment",
    alt: "5×5 heat map: likelihood across, impact up, each risk placed by its score.",
    risks: {
      "R-01": {
        name: "Unauthorized access (no IAM)",
        treatment: "Reduce",
      },
      "R-02": {
        name: "IoT device compromise",
        treatment: "Reduce",
      },
      "R-03": {
        name: "Social engineering and tailgating",
        treatment: "Reduce",
      },
      "R-04": {
        name: "Unencrypted data leakage",
        treatment: "Reduce",
      },
      "R-05": {
        name: "Loss of continuity (fire/flood)",
        treatment: "Transfer",
      },
    },
    levels: {
      vlow: "Very low",
      low: "Low",
      medium: "Medium",
      high: "High",
      critical: "Critical",
    },
  },
  skills: {
    code: "skills.orbit()",
    title: "Skills",
    legend: {
      analysis: "Data analysis",
      systems: "Systems & security",
      web: "Web & design",
    },
    core: "Raghd",
    chips: {
      powerbi: "Power BI",
      excel: "Excel",
      powerquery: "Power Query",
      dax: "DAX",
      dataviz: "Data visualization",
      requirements: "Requirements analysis",
      uml: "UML",
      bpmn: "BPMN",
      database: "Database design",
      risk: "Risk management",
      security: "Information security",
      html: "HTML",
      css: "CSS",
      javascript: "JavaScript",
      ui: "UI design",
      ux: "User experience",
      writing: "Content writing",
      prompting: "AI prompting",
    },
    scene: "Three rings of points orbit Raghd's name with the skill orbits:",
  },
  certs: {
    code: "credentials.list()",
    title: "Certificates & volunteering",
    items: {
      sdaia: {
        small: "Certificate · 09/2025",
        title: "AI Fundamentals",
        body: "SDAIA, as part of the One Million Saudis in AI initiative.",
        link: "View certificate →",
        previewAlt: "SDAIA certificate for the AI Fundamentals course, awarded to Raghad Nasser Shuqayr Alotaibi on 25 September 2025.",
      },
      bi: {
        small: "Workshop · 11/2024",
        title: "Business Intelligence Workshop",
        body: "Taif University.",
      },
      spe: {
        small: "Volunteering · since 2025",
        title: "SPE International",
        body: "Member of the Content Writing and Design committees at the Society of Petroleum Engineers.",
      },
      event: {
        small: "Presenting · 10/2025",
        title: "Hosting an introductory event",
        body: "Introduced the MIS major to students of the College of Business.",
      },
    },
  },
  contact: {
    code: "contact.send()",
    title: "Have an idea, or data waiting to be understood? Let's talk.",
    coop: "I'm looking for a co-op internship starting January 2027, for 4 to 6 months.",
    email: "Email",
    cv: "CV",
  },
  footer: {
    line1: "She is never content with the answer;",
    line2: "she is always looking for ",
    line2Gold: "the question no one has asked yet",
  },
  query: {
    open: "Ask Sana",
    label: "Ask Sana or type a command",
    placeholder: "Ask Sana…",
    suggestions: "Suggested questions",
    quickCommands: "Quick commands",
    note: "Sana answers only from this site's data.",
    you: "You",
    basedOn: "Based on",
    actionFilter: "Filter works",
    actionOpen: "Open viewer",
    actionScroll: "Go to",
    actionDownload: "Download CV",
    clearChat: "Clear",
    commandFailed: "Unknown command. Try: filter: Power BI or open: Bosla",
    all: "All",
    close: "Close",
  },
  commands: {
    dashboards: "Filter: dashboards",
    security: "Filter: security",
    web: "Filter: web platforms",
    ai: "Filter: AI",
    systems: "Filter: systems",
    all: "Clear filter",
    cv: "Download CV",
    lang: "Switch language",
  },
};
