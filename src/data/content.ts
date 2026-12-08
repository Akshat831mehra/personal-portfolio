export type LifecycleNode = {
  label: string;
  tools: string[];
  description: string;
  center?: boolean;
};

export type ToolCard = {
  name: string;
  logo: string;
  category: string;
};

export type NavItem = {
  label: string;
  id: string;
};

/**
 * Add a new section without touching any component. Drop an object in
 * `extraSections` below, set `after` to the section it should follow, and it
 * will appear on the page and in the navigation (when `nav` is set).
 */
export type ExtraSection = {
  id: string;
  /** Put this section immediately after the named built-in section. */
  after?: BaseSectionId;
  /** Optional label in the desktop and mobile navigation. */
  nav?: string;
  kicker: string;
  title: string;
  titleMuted?: string;
  description?: string;
  paragraphs?: string[];
  items?: Array<{ title: string; meta?: string; body?: string }>;
  links?: Array<{ label: string; href: string }>;
};

export type PageEntry = {
  id: string;
  type:
    | "hero"
    | "about"
    | "experience"
    | "projects"
    | "skills"
    | "credentials"
    | "contact"
    | "custom";
  extra?: ExtraSection;
};

export type ContactChannel = {
  label: string;
  value: string;
  href: string;
  icon: "mail" | "linkedin" | "github" | "phone";
  external?: boolean;
};

/** Built-in sections that a custom section can follow. */
export type BaseSectionId =
  | "home"
  | "about"
  | "experience"
  | "projects"
  | "skills"
  | "credentials"
  | "contact";

export const extraSections: ExtraSection[] = [
  // Example — uncomment and edit to add a section:
  // {
  //   id: "writing",
  //   after: "projects",
  //   nav: "Writing",
  //   kicker: "Writing — 07",
  //   title: "Notes from",
  //   titleMuted: "production.",
  //   description: "Short write-ups on the failures that taught me the most.",
  //   paragraphs: ["First paragraph…", "Second paragraph…"],
  //   items: [{ title: "Zero-downtime rollbacks", meta: "Kubernetes", body: "…" }],
  //   links: [{ label: "Read on Medium", href: "https://medium.com/@you" }],
  // },
];

const baseNavigation: NavItem[] = [
  { label: "About", id: "about" },
  { label: "Experience", id: "experience" },
  { label: "Projects", id: "projects" },
  { label: "Skills", id: "skills" },
  { label: "Contact", id: "contact" },
];

function buildNavigation(extras: ExtraSection[]): NavItem[] {
  const navigation = [...baseNavigation];
  const anchors = [
    "home",
    "about",
    "experience",
    "projects",
    "skills",
    "credentials",
    "contact",
  ];
  for (const anchor of anchors) {
    const inserted = extras
      .filter((section) => section.after === anchor && section.nav)
      .map((section) => ({ label: section.nav as string, id: section.id }));
    if (!inserted.length) continue;
    const index = navigation.findIndex((item) => item.id === anchor);
    if (index >= 0) navigation.splice(index + 1, 0, ...inserted);
    else navigation.splice(Math.max(0, navigation.length - 1), 0, ...inserted);
  }

  // Sections without a recognized `after` value still get a nav link when
  // requested; they render immediately before Contact in the page.
  const known = new Set(anchors);
  const orphaned = extras
    .filter((section) => section.nav && !known.has(section.after ?? ""))
    .map((section) => ({ label: section.nav as string, id: section.id }));
  navigation.splice(Math.max(0, navigation.length - 1), 0, ...orphaned);
  return navigation;
}

export const navigation = buildNavigation(extraSections);

export const content = {
  name: "Akshat Mehra",
  role: "DevOps Engineer",
  location: "Jaipur, India",
  email: "akshatmehra831@gmail.com",
  phone: "+91-8209041661",
  githubUsername: "Akshat831mehra",
  githubUrl: "https://github.com/Akshat831mehra",
  linkedinUrl: "https://www.linkedin.com/in/akshat-mehra-9a7ab9222/",
  resumePath: "/resume.pdf",
  siteUrl: "https://akshat831mehra.github.io",

  site: {
    brandMark: "AM",
    brandSubtitle: "DevOps Engineer",
    brandAriaLabel: "Akshat Mehra — back to top",
    skipToContent: "Skip to content",
    resumeLabel: "Resume",
    downloadResumeLabel: "Download resume",
    resumeFileName: "Akshat-Mehra-Resume.pdf",
    mobileMenuLabel: "Mobile",
    primaryNavLabel: "Primary",
    openMenuLabel: "Open menu",
    closeMenuLabel: "Close menu",
    githubLabel: "GitHub",
    linkedinLabel: "LinkedIn",
  },
  pitch:
    "DevOps Engineer with 1.5+ years of experience building CI/CD pipelines, Terraform-based AWS infrastructure, and Kubernetes and ECS deployments.",
  heroParagraph:
    "I take applications from a commit to a running production system — and stay for the 2 AM pages. Most of my work lives in AWS, Kubernetes and the pipelines in between.",
  hero: {
    role: "DevOps Engineer",
    location: "Jaipur, India",
    headlineLead: "I build the systems",
    headlineMiddle: "that take code to",
    headlineAccent: "production.",
    introSecondary:
      "I take applications from commit to production — and stay for the 2 AM pages.",
    primaryCta: "View projects",
    secondaryCta: "Download resume",
    commandCaption: "The everyday two-step",
    copiedCaption: "Copied to clipboard",
    copyCommandLabel: "Copy command",
    commandCopiedLabel: "Command copied",
    loadingLabel: "Loading 3D lifecycle",
    marqueeTools: [
      "Terraform",
      "Kubernetes",
      "AWS",
      "Docker",
      "EKS",
      "Jenkins",
      "Prometheus",
      "Grafana",
      "Ansible",
      "Azure DevOps",
      "Python",
      "Linux",
    ],
  },
  headings: {
    about: {
      kicker: "About — 01",
      title: "Systems-minded.",
      titleMuted: "Production-tested.",
    },
    experience: {
      kicker: "Experience — 02",
      title: "Production,",
      titleMuted: "on the record.",
      description:
        "Two teams, one theme: keeping real systems running and making the next deploy less painful than the last.",
    },
    projects: {
      kicker: "Projects — 03",
      title: "Selected work,",
      titleMuted: "and what it taught me.",
      description:
        "Infrastructure written as code, pipelines that gate themselves, and one incident that changed how I think about configuration.",
    },
    skills: {
      kicker: "Showcase — 04",
      title: "Skills",
      description:
        "The tools behind the pipelines — from the first commit to the 3 AM alert. Spin the gallery, or read the full stack below.",
    },
    credentials: {
      kicker: "Credentials — 05",
      title: "Education &",
      titleMuted: "certifications.",
      description:
        "The formal part of the path: a computer science degree, then Red Hat and Oracle cloud certifications.",
    },
    contact: {
      kicker: "Contact — 06",
      title: "Let's build something",
      titleMuted: "that stays up.",
      description:
        "Platform, cloud or reliability work — or just a good production war story. My inbox is open.",
    },
  },
  contactForm: {
    // FormSubmit forwards the message to this inbox with no backend or API key.
    // The first submission triggers a one-time activation email — click it once.
    endpoint: "https://formsubmit.co/ajax/akshatmehra831@gmail.com",
    subject: "New portfolio enquiry",
    title: "Get in touch",
    kicker: "Straight to my inbox",
    nameLabel: "Name",
    namePlaceholder: "Your name",
    emailLabel: "Email",
    emailPlaceholder: "you@company.com",
    messageLabel: "Message",
    messagePlaceholder: "What are you building, and where does it hurt?",
    submitLabel: "Send message",
    sendingLabel: "Sending…",
    note: "No spam, no lists. Just a reply from a real person.",
    successMessage:
      "Message sent — thank you. I'll get back to you soon.",
    errorMessage: "Couldn't send your message.",
    directEmailLabel: "Email me directly",
  },

  contactChannels: [
    {
      label: "Email",
      value: "akshatmehra831@gmail.com",
      href: "mailto:akshatmehra831@gmail.com",
      icon: "mail",
    },
    {
      label: "LinkedIn",
      value: "in/akshat-mehra-9a7ab9222",
      href: "https://www.linkedin.com/in/akshat-mehra-9a7ab9222/",
      icon: "linkedin",
      external: true,
    },
    {
      label: "GitHub",
      value: "@Akshat831mehra",
      href: "https://github.com/Akshat831mehra",
      icon: "github",
      external: true,
    },
  ] satisfies ContactChannel[],

  contactLocation: "Jaipur, India · IST (UTC+5:30)",
  contactFootnote: "No recruiters, no dashboards. Just a conversation.",

  credentialsUi: {
    educationLabel: "Education",
    yearsLabel: "Years",
    cgpaLabel: "CGPA",
  },

  projectsUi: {
    featuredLabel: "Featured / Production incident",
    featuredMeta: "AWS · ECS Fargate · Cloud Map",
    projectLabel: "Project",
    viewRepositoryLabel: "View repository",
    repositoryPendingLabel: "Repository link coming soon",
    diagramLabels: { aws: "AWS", pipeline: "Azure" },
  },

  experienceUi: { currentLabel: "Current" },

  footer: {
    builtWith: "Built with React, Three.js & motion",
    topLabel: "Top",
  },

  skillsUi: {
    listTitle: "Full stack — by group",
    entriesLabel: "entries",
    toolsLabel: "tools",
    groupsLabel: "groups",
    loadingLabel: "Loading 3D gallery",
    galleryInspectHint: "Drag to spin · select a card to inspect",
  },

  extraSections,
  command: "terraform apply && kubectl rollout status",
  navigation,
  about:
    "I take a task from problem to production on my own, and I can guide a team when needed. My favorite work is debugging failed applications in production and bringing new technology into real systems.",
  aboutLong:
    "I'm a DevOps engineer in Jaipur who likes the unglamorous parts of shipping software: the pipeline that fails at the worst moment, the secret in the wrong place, the deployment that needs to roll back cleanly. I started with Linux systems and Red Hat certifications, moved into cloud infrastructure, and now spend my days between Terraform, Kubernetes, Azure DevOps and production support.",
  workingStyle: [
    {
      title: "Ownership",
      description: "I take a task from the first problem through to production.",
      icon: "ownership",
    },
    {
      title: "Production debugging",
      description: "I like finding the cause when an application breaks.",
      icon: "debugging",
    },
    {
      title: "Always exploring",
      description: "I explore new technology and new AI models.",
      icon: "exploring",
    },
  ],
  quickFacts: [
    { label: "Based in", value: "Jaipur, India" },
    { label: "Current role", value: "DevOps Engineer at Zentek Infosoft" },
    { label: "Experience", value: "1.5+ years in DevOps" },
    { label: "Education", value: "B.Tech, Computer Science and Engineering" },
    {
      label: "Learning",
      value: "Python for automation, advanced Kubernetes and cloud networking",
    },
  ],
  experience: [
    {
      company: "Zentek Infosoft",
      role: "DevOps Engineer",
      dates: "07/2026 — Present",
      current: true,
      highlights: [
        "Support on-premises Kubernetes clusters for Dev, Pre-Production and Production, running Node.js, React, MongoDB, Kafka and RabbitMQ.",
        "Build Azure DevOps and Jenkins pipelines that build, test, create Docker images and deploy to Kubernetes, with SonarQube code-quality checks.",
        "Manage Deployments, StatefulSets, Services, Ingress, ConfigMaps, Secrets, PVCs and HPA.",
        "Provide production support on AWS EKS and ECS, including VPC, Route 53, VPC peering, VPN tunnels and on-prem connectivity.",
        "Troubleshoot failed deployments, Kubernetes failures, resource and connectivity issues, and perform CI/CD rollbacks.",
      ],
    },
    {
      company: "Emizen Tech",
      role: "DevOps Engineer",
      dates: "05/2025 — 07/2026",
      current: false,
      stats: [
        { value: 70, suffix: "%", label: "less provisioning effort" },
        { value: 40, suffix: "%", label: "faster deployments" },
      ],
      highlights: [
        "Used Terraform for AWS infrastructure including VPC, ALB, ECS Fargate, RDS, ElastiCache, Amazon MQ and Secrets Manager, reducing provisioning effort by 70%.",
        "Built Bitbucket Pipelines, reducing deployment time by 40%.",
        "Implemented blue-green and rolling deployments for zero-downtime releases.",
        "Supported Dev, Staging, UAT and Production AWS environments for a fleet-tracking platform with auto-scaling and Kafka-based event processing.",
        "Monitored services with Prometheus, Grafana and CloudWatch; handled incident response, performance tuning and rollbacks.",
      ],
    },
  ],
  incident: {
    title: "When one wrong variable took down a microservice",
    steps: [
      {
        number: "01",
        title: "The incident",
        body: "On a Node.js ride-sharing platform running as microservices, a developer put wrong environment variables into one service, and it broke the system.",
      },
      {
        number: "02",
        title: "What I did",
        body: "I set up a separate AWS Secrets Manager secret for each service and referenced each one in that service's ECS Fargate container definition JSON, so every service only gets its own config.",
      },
      {
        number: "03",
        title: "What I added after",
        body: "I added AWS Cloud Map so services discover and connect to each other by name instead of hard-coded addresses.",
      },
    ],
    takeaway:
      "One service's bad config should never be able to break another.",
  },
  projects: [
    {
      id: "ride-sharing",
      title: "Ride-Sharing Platform on AWS ECS Fargate",
      summary:
        "A Terraform-managed AWS setup for a microservices ride-sharing platform.",
      details:
        "The whole AWS setup is written in Terraform, with service-to-service communication, secrets in Secrets Manager and production monitoring.",
      tags: [
        "Terraform",
        "ECS Fargate",
        "ALB",
        "RDS PostgreSQL",
        "ElastiCache",
        "Amazon MQ",
        "ECR",
        "Secrets Manager",
        "Cloud Map",
      ],
      github: "#",
      diagram: "aws",
    },
    {
      id: "azure-pipeline",
      title: "Azure DevOps CI/CD for a Java Finance Application",
      summary:
        "A multi-stage pipeline for Java and Node.js apps across environments.",
      details:
        "The pipeline uses approval gates, artifact versioning, Azure Key Vault and Azure SQL across environments.",
      tags: [
        "Azure DevOps",
        "YAML",
        "Java",
        "Node.js",
        "Key Vault",
        "Azure SQL",
      ],
      github: "#",
      diagram: "pipeline",
    },
  ],
  skills: [
    {
      category: "Cloud",
      icon: "cloud",
      items: [
        "AWS",
        "EKS",
        "ECS Fargate",
        "VPC",
        "ALB",
        "Route 53",
        "RDS",
        "ElastiCache",
        "Amazon MQ",
        "ECR",
        "Secrets Manager",
        "CloudWatch",
        "Cloud Map",
        "Azure",
        "Azure DevOps",
        "Key Vault",
        "Azure SQL",
      ],
    },
    {
      category: "Containers",
      icon: "container",
      items: ["Docker", "Kubernetes"],
    },
    {
      category: "CI/CD",
      icon: "pipeline",
      items: ["Azure DevOps", "Jenkins", "Bitbucket Pipelines"],
    },
    {
      category: "IaC and Automation",
      icon: "code",
      items: ["Terraform", "Ansible", "Bash", "Python"],
    },
    {
      category: "Monitoring and Code Quality",
      icon: "monitoring",
      items: ["Prometheus", "Grafana", "CloudWatch", "SonarQube"],
    },
    {
      category: "Databases and Messaging",
      icon: "database",
      items: [
        "PostgreSQL",
        "MySQL",
        "MongoDB",
        "Redis",
        "Kafka",
        "RabbitMQ",
        "Amazon MQ",
      ],
    },
    {
      category: "Other",
      icon: "terminal",
      items: ["Linux", "Nginx", "Apache", "Git", "SSL/TLS"],
    },
  ],
  certifications: [
    "Red Hat Certified System Administrator (RHCSA)",
    "Red Hat Certified Engineer (RHCE)",
    "Red Hat Certified Specialist in Containers",
    "Oracle Cloud Infrastructure Foundations Associate",
    "Oracle Cloud DevOps Professional",
  ],
  education: {
    degree: "B.Tech, Computer Science and Engineering",
    institution: "The ICFAI University, Jaipur",
    dates: "2021–2025",
    score: "CGPA 8.65/10",
  },
};

export const lifecycleNodes: LifecycleNode[] = [
  {
    label: "PLAN",
    tools: ["Git", "Bitbucket", "Azure DevOps"],
    description: "Track intent, branch and plan the next change.",
  },
  {
    label: "CODE",
    tools: ["Git", "Bitbucket", "Azure DevOps"],
    description: "Version everything. Review before it moves.",
  },
  {
    label: "BUILD",
    tools: ["Docker", "Jenkins", "Bitbucket Pipelines", "Azure DevOps"],
    description: "Reproducible images, every commit.",
  },
  {
    label: "TEST",
    tools: ["SonarQube"],
    description: "Quality gates before anything ships.",
  },
  {
    label: "SECURE",
    tools: ["Secrets Manager", "Key Vault", "SSL/TLS", "SonarQube"],
    description: "Shift-left. Secrets, TLS and code in one loop.",
    center: true,
  },
  {
    label: "RELEASE",
    tools: ["ECR", "Azure DevOps"],
    description: "Versioned artifacts, approved and ready.",
  },
  {
    label: "DEPLOY",
    tools: ["Terraform", "Ansible", "ECS Fargate", "EKS", "Kubernetes"],
    description: "Infrastructure as code, rolled out safely.",
  },
  {
    label: "OPERATE",
    tools: ["AWS", "Linux", "Nginx", "Cloud Map", "ALB", "Route 53"],
    description: "Keep traffic flowing and services talking.",
  },
  {
    label: "MONITOR",
    tools: ["Prometheus", "Grafana", "CloudWatch"],
    description: "Observe, alert and feed the loop again.",
  },
];

const toolCategories: Record<string, string> = {
  AWS: "Cloud",
  EKS: "Containers",
  "ECS Fargate": "Containers",
  ECR: "Containers",
  "Secrets Manager": "Security",
  CloudWatch: "Monitoring",
  "Route 53": "Cloud",
  RDS: "Databases",
  Azure: "Cloud",
  "Azure DevOps": "CI/CD",
  Docker: "Containers",
  Kubernetes: "Containers",
  Jenkins: "CI/CD",
  "Bitbucket Pipelines": "CI/CD",
  Terraform: "IaC",
  Ansible: "IaC",
  Bash: "Automation",
  Python: "Automation",
  Prometheus: "Monitoring",
  Grafana: "Monitoring",
  SonarQube: "Code quality",
  PostgreSQL: "Databases",
  MySQL: "Databases",
  MongoDB: "Databases",
  Redis: "Databases",
  Kafka: "Messaging",
  RabbitMQ: "Messaging",
  Linux: "Platform",
  Nginx: "Web",
  Apache: "Web",
  Git: "Version control",
};

const toolLogos: Record<string, string> = {
  AWS: "aws",
  EKS: "eks",
  "ECS Fargate": "fargate",
  ECR: "registry",
  "Secrets Manager": "lock",
  CloudWatch: "pulse",
  "Route 53": "globe",
  RDS: "database",
  Azure: "azure",
  "Azure DevOps": "azuredevops",
  Docker: "docker",
  Kubernetes: "kubernetes",
  Jenkins: "jenkins",
  "Bitbucket Pipelines": "bitbucket",
  Terraform: "terraform",
  Ansible: "ansible",
  Bash: "gnubash",
  Python: "python",
  Prometheus: "prometheus",
  Grafana: "grafana",
  SonarQube: "sonarqube",
  PostgreSQL: "postgresql",
  MySQL: "mysql",
  MongoDB: "mongodb",
  Redis: "redis",
  Kafka: "apachekafka",
  RabbitMQ: "rabbitmq",
  Linux: "linux",
  Nginx: "nginx",
  Apache: "apache",
  Git: "git",
};

const showcaseOrder = [
  "AWS",
  "EKS",
  "ECS Fargate",
  "ECR",
  "Secrets Manager",
  "CloudWatch",
  "Route 53",
  "RDS",
  "Azure",
  "Azure DevOps",
  "Docker",
  "Kubernetes",
  "Jenkins",
  "Bitbucket Pipelines",
  "Terraform",
  "Ansible",
  "Bash",
  "Python",
  "Prometheus",
  "Grafana",
  "SonarQube",
  "PostgreSQL",
  "MySQL",
  "MongoDB",
  "Redis",
  "Kafka",
  "RabbitMQ",
  "Linux",
  "Nginx",
  "Apache",
  "Git",
];

export const showcaseTools: ToolCard[] = showcaseOrder.map((name) => ({
  name,
  logo: toolLogos[name],
  category: toolCategories[name],
}));

export type PortfolioProject = (typeof content.projects)[number];

const basePage: PageEntry[] = [
  { id: "home", type: "hero" },
  { id: "about", type: "about" },
  { id: "experience", type: "experience" },
  { id: "projects", type: "projects" },
  { id: "skills", type: "skills" },
  { id: "credentials", type: "credentials" },
  { id: "contact", type: "contact" },
];

const baseSectionIds = new Set<string>(basePage.map((entry) => entry.id));

export const page: PageEntry[] = (() => {
  const rendered = basePage.flatMap((entry) => [
    entry,
    ...extraSections
      .filter((section) => section.after === entry.id)
      .map((section) => ({
        id: section.id,
        type: "custom" as const,
        extra: section,
      })),
  ]);

  const orphaned = extraSections
    .filter((section) => !baseSectionIds.has(section.after ?? ""))
    .map((section) => ({
      id: section.id,
      type: "custom" as const,
      extra: section,
    }));

  const contactIndex = rendered.findIndex((entry) => entry.id === "contact");
  if (contactIndex === -1) return [...rendered, ...orphaned];
  return [
    ...rendered.slice(0, contactIndex),
    ...orphaned,
    ...rendered.slice(contactIndex),
  ];
})();
