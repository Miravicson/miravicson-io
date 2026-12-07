/**
 * A catalogue of common skills, each tagged with domains (frontend, backend…)
 * and categories (language, framework…), for scripts/seed-skill-catalogue.mts.
 *
 * Skills are added hidden from the home page tech stack
 * (show_in_tech_stack = false). They exist so the CV admin and the lenses
 * (Phase 7b) have a vocabulary to pick from: tick the ones you use in
 * /admin/cv, link them to roles, delete the rest.
 *
 * `aliases` are other names a job description may use (for lens matching).
 * Icons are `iconify:<set>:<name>` refs from the installed sets
 * (simple-icons, bxl), checked by catalogueProblems() (the seed script runs it
 * before writing anything, and tests/unit/skill-catalogue.test.ts runs it too).
 */
import bxl from "@iconify-json/bxl/icons.json" with { type: "json" };
import simpleIcons from "@iconify-json/simple-icons/icons.json" with {
  type: "json",
};

export interface CatalogueTag {
  slug: string;
  name: string;
  group: "domain" | "category";
}

export interface CatalogueSkill {
  slug: string;
  name: string;
  tags: string[];
  icon?: string;
  aliases?: string[];
  kind?: "technical" | "non_technical";
}

/**
 * Tags the skills use. The first 16 come from the migration
 * 20261208120000_default_skill_tags.sql (listed again so the script works on
 * a database without it); the rest are new. Existing tags are never changed.
 */
export const CATALOGUE_TAGS: CatalogueTag[] = [
  { slug: "frontend", name: "Frontend", group: "domain" },
  { slug: "backend", name: "Backend", group: "domain" },
  { slug: "data", name: "Data", group: "domain" },
  { slug: "devops", name: "DevOps", group: "domain" },
  { slug: "cloud", name: "Cloud", group: "domain" },
  { slug: "mobile", name: "Mobile", group: "domain" },
  { slug: "ai-ml", name: "AI / ML", group: "domain" },
  { slug: "testing", name: "Testing", group: "domain" },
  { slug: "security", name: "Security", group: "domain" },
  { slug: "architecture", name: "Architecture", group: "domain" },
  { slug: "observability", name: "Observability", group: "domain" },
  { slug: "design", name: "Design", group: "domain" },
  { slug: "language", name: "Language", group: "category" },
  { slug: "framework", name: "Framework", group: "category" },
  { slug: "database", name: "Database", group: "category" },
  { slug: "tool", name: "Tool", group: "category" },
  { slug: "platform", name: "Platform", group: "category" },
  { slug: "practice", name: "Practice", group: "category" },
  { slug: "leadership", name: "Leadership", group: "category" },
  { slug: "communication", name: "Communication", group: "category" },
];

const si = (name: string) => `iconify:simple-icons:${name}`;

// biome-ignore format: one skill per line reads better as a table
export const CATALOGUE_SKILLS: CatalogueSkill[] = [
  // Languages
  { slug: "go", name: "Go", tags: ["backend", "language"], icon: si("go"), aliases: ["Golang"] },
  { slug: "rust", name: "Rust", tags: ["backend", "language"], icon: si("rust") },
  { slug: "csharp", name: "C#", tags: ["backend", "language"], icon: si("csharp"), aliases: ["C Sharp"] },
  { slug: "cpp", name: "C++", tags: ["backend", "language"], icon: si("cplusplus") },
  { slug: "kotlin", name: "Kotlin", tags: ["backend", "mobile", "language"], icon: si("kotlin") },
  { slug: "swift", name: "Swift", tags: ["mobile", "language"], icon: si("swift") },
  { slug: "php", name: "PHP", tags: ["backend", "language"], icon: si("php") },
  { slug: "ruby", name: "Ruby", tags: ["backend", "language"], icon: si("ruby") },
  { slug: "scala", name: "Scala", tags: ["backend", "data", "language"], icon: si("scala") },
  { slug: "elixir", name: "Elixir", tags: ["backend", "language"], icon: si("elixir") },
  { slug: "dart", name: "Dart", tags: ["mobile", "language"], icon: si("dart") },
  { slug: "sql", name: "SQL", tags: ["data", "backend", "language"] },
  { slug: "bash", name: "Bash", tags: ["devops", "language"], icon: si("gnubash"), aliases: ["Shell", "Shell scripting"] },
  { slug: "graphql", name: "GraphQL", tags: ["backend", "frontend", "language"], icon: si("graphql") },

  // Frontend
  { slug: "vue", name: "Vue.js", tags: ["frontend", "framework"], icon: si("vuedotjs"), aliases: ["Vue"] },
  { slug: "angular", name: "Angular", tags: ["frontend", "framework"], icon: si("angular") },
  { slug: "svelte", name: "Svelte", tags: ["frontend", "framework"], icon: si("svelte"), aliases: ["SvelteKit"] },
  { slug: "nuxt", name: "Nuxt", tags: ["frontend", "framework"], icon: si("nuxt") },
  { slug: "remix", name: "Remix", tags: ["frontend", "framework"], icon: si("remix"), aliases: ["React Router"] },
  { slug: "astro", name: "Astro", tags: ["frontend", "framework"], icon: si("astro") },
  { slug: "jquery", name: "jQuery", tags: ["frontend", "framework"], icon: si("jquery") },
  { slug: "bootstrap", name: "Bootstrap", tags: ["frontend", "framework"], icon: si("bootstrap") },
  { slug: "material-ui", name: "Material UI", tags: ["frontend", "framework"], icon: si("mui"), aliases: ["MUI"] },
  { slug: "shadcn-ui", name: "shadcn/ui", tags: ["frontend", "framework"], icon: si("shadcnui") },
  { slug: "tanstack-query", name: "TanStack Query", tags: ["frontend", "framework"], icon: si("reactquery"), aliases: ["React Query"] },
  { slug: "threejs", name: "Three.js", tags: ["frontend", "framework"], icon: si("threedotjs") },
  { slug: "d3", name: "D3.js", tags: ["frontend", "data", "framework"], icon: si("d3"), aliases: ["D3"] },
  { slug: "vite", name: "Vite", tags: ["frontend", "tool"], icon: si("vite") },
  { slug: "webpack", name: "webpack", tags: ["frontend", "tool"], icon: si("webpack") },
  { slug: "storybook", name: "Storybook", tags: ["frontend", "testing", "tool"], icon: si("storybook") },
  { slug: "webassembly", name: "WebAssembly", tags: ["frontend", "language"], icon: si("webassembly"), aliases: ["WASM"] },
  { slug: "accessibility", name: "Accessibility", tags: ["frontend", "design", "practice"], aliases: ["a11y", "WCAG"] },
  { slug: "web-performance", name: "Web performance", tags: ["frontend", "practice"], aliases: ["Core Web Vitals"] },

  // Mobile
  { slug: "react-native", name: "React Native", tags: ["mobile", "frontend", "framework"], icon: si("react") },
  { slug: "expo", name: "Expo", tags: ["mobile", "framework"], icon: si("expo") },
  { slug: "flutter", name: "Flutter", tags: ["mobile", "framework"], icon: si("flutter") },
  { slug: "android", name: "Android", tags: ["mobile", "platform"], icon: si("android") },
  { slug: "ios", name: "iOS", tags: ["mobile", "platform"], icon: si("apple"), aliases: ["SwiftUI", "UIKit"] },

  // Backend
  { slug: "fastapi", name: "FastAPI", tags: ["backend", "framework"], icon: si("fastapi") },
  { slug: "dotnet", name: ".NET", tags: ["backend", "framework"], icon: si("dotnet"), aliases: ["ASP.NET", "dotnet"] },
  { slug: "laravel", name: "Laravel", tags: ["backend", "framework"], icon: si("laravel") },
  { slug: "rails", name: "Ruby on Rails", tags: ["backend", "framework"], icon: si("rubyonrails"), aliases: ["Rails"] },
  { slug: "bun", name: "Bun", tags: ["backend", "tool"], icon: si("bun") },
  { slug: "deno", name: "Deno", tags: ["backend", "tool"], icon: si("deno") },
  { slug: "trpc", name: "tRPC", tags: ["backend", "frontend", "framework"], icon: si("trpc") },
  { slug: "grpc", name: "gRPC", tags: ["backend", "framework"], aliases: ["Protocol Buffers", "protobuf"] },
  { slug: "rest-api", name: "REST APIs", tags: ["backend", "practice"], aliases: ["REST", "RESTful"] },
  { slug: "openapi", name: "OpenAPI", tags: ["backend", "tool"], icon: si("openapiinitiative"), aliases: ["Swagger"] },
  { slug: "prisma", name: "Prisma", tags: ["backend", "data", "tool"], icon: si("prisma") },
  { slug: "drizzle", name: "Drizzle ORM", tags: ["backend", "data", "tool"], icon: si("drizzle") },
  { slug: "zod", name: "Zod", tags: ["backend", "frontend", "tool"], icon: si("zod") },
  { slug: "kafka", name: "Apache Kafka", tags: ["backend", "data", "tool"], icon: si("apachekafka"), aliases: ["Kafka"] },
  { slug: "rabbitmq", name: "RabbitMQ", tags: ["backend", "tool"], icon: si("rabbitmq") },
  { slug: "celery", name: "Celery", tags: ["backend", "tool"], icon: si("celery") },
  { slug: "nginx", name: "NGINX", tags: ["backend", "devops", "tool"], icon: si("nginx") },
  { slug: "microservices", name: "Microservices", tags: ["backend", "architecture", "practice"] },
  { slug: "event-driven-architecture", name: "Event-driven architecture", tags: ["backend", "architecture", "practice"], aliases: ["EDA", "Event sourcing"] },
  { slug: "system-design", name: "System design", tags: ["architecture", "backend", "practice"], aliases: ["Distributed systems"] },
  { slug: "domain-driven-design", name: "Domain-driven design", tags: ["architecture", "practice"], aliases: ["DDD"] },

  // Data and databases
  { slug: "sqlite", name: "SQLite", tags: ["data", "database"], icon: si("sqlite") },
  { slug: "elasticsearch", name: "Elasticsearch", tags: ["data", "backend", "database"], icon: si("elasticsearch") },
  { slug: "dynamodb", name: "DynamoDB", tags: ["data", "cloud", "database"], icon: si("amazondynamodb") },
  { slug: "cassandra", name: "Apache Cassandra", tags: ["data", "database"], icon: si("apachecassandra"), aliases: ["Cassandra"] },
  { slug: "supabase", name: "Supabase", tags: ["backend", "cloud", "platform"], icon: si("supabase") },
  { slug: "firebase", name: "Firebase", tags: ["backend", "mobile", "platform"], icon: si("firebase") },
  { slug: "snowflake", name: "Snowflake", tags: ["data", "cloud", "database"], icon: si("snowflake") },
  { slug: "bigquery", name: "BigQuery", tags: ["data", "cloud", "database"], icon: si("googlebigquery") },
  { slug: "airflow", name: "Apache Airflow", tags: ["data", "tool"], icon: si("apacheairflow"), aliases: ["Airflow"] },
  { slug: "spark", name: "Apache Spark", tags: ["data", "framework"], icon: si("apachespark"), aliases: ["Spark", "PySpark"] },
  { slug: "dbt", name: "dbt", tags: ["data", "tool"], icon: si("dbt") },
  { slug: "pandas", name: "pandas", tags: ["data", "ai-ml", "framework"], icon: si("pandas") },
  { slug: "numpy", name: "NumPy", tags: ["data", "ai-ml", "framework"], icon: si("numpy") },
  { slug: "jupyter", name: "Jupyter", tags: ["data", "ai-ml", "tool"], icon: si("jupyter") },
  { slug: "data-modeling", name: "Data modelling", tags: ["data", "architecture", "practice"], aliases: ["Schema design"] },

  // AI / ML
  { slug: "llm-integration", name: "LLM integration", tags: ["ai-ml", "backend", "practice"], aliases: ["LLMs", "Generative AI", "GenAI", "OpenAI API", "Claude API"] },
  { slug: "rag", name: "Retrieval-augmented generation", tags: ["ai-ml", "practice"], aliases: ["RAG", "Vector search", "Embeddings"] },
  { slug: "prompt-engineering", name: "Prompt engineering", tags: ["ai-ml", "practice"] },
  { slug: "ai-agents", name: "AI agents", tags: ["ai-ml", "practice"], aliases: ["Agentic workflows", "Tool use", "MCP"] },
  { slug: "langchain", name: "LangChain", tags: ["ai-ml", "framework"], icon: si("langchain") },
  { slug: "pytorch", name: "PyTorch", tags: ["ai-ml", "framework"], icon: si("pytorch") },
  { slug: "tensorflow", name: "TensorFlow", tags: ["ai-ml", "framework"], icon: si("tensorflow") },
  { slug: "scikit-learn", name: "scikit-learn", tags: ["ai-ml", "data", "framework"], icon: si("scikitlearn") },
  { slug: "hugging-face", name: "Hugging Face", tags: ["ai-ml", "platform"], icon: si("huggingface"), aliases: ["Transformers"] },

  // Cloud and DevOps
  { slug: "azure", name: "Microsoft Azure", tags: ["cloud", "devops", "platform"], icon: si("microsoftazure"), aliases: ["Azure"] },
  { slug: "vercel", name: "Vercel", tags: ["cloud", "frontend", "platform"], icon: si("vercel") },
  { slug: "netlify", name: "Netlify", tags: ["cloud", "frontend", "platform"], icon: si("netlify") },
  { slug: "cloudflare", name: "Cloudflare", tags: ["cloud", "security", "platform"], icon: si("cloudflare"), aliases: ["Cloudflare Workers"] },
  { slug: "heroku", name: "Heroku", tags: ["cloud", "platform"], icon: si("heroku") },
  { slug: "kubernetes", name: "Kubernetes", tags: ["devops", "cloud", "tool"], icon: si("kubernetes"), aliases: ["K8s"] },
  { slug: "helm", name: "Helm", tags: ["devops", "tool"], icon: si("helm") },
  { slug: "terraform", name: "Terraform", tags: ["devops", "cloud", "tool"], icon: si("terraform"), aliases: ["Infrastructure as code", "IaC"] },
  { slug: "ansible", name: "Ansible", tags: ["devops", "tool"], icon: si("ansible") },
  { slug: "linux", name: "Linux", tags: ["devops", "platform"], icon: si("linux") },
  { slug: "github-actions", name: "GitHub Actions", tags: ["devops", "tool"], icon: si("githubactions") },
  { slug: "gitlab-ci", name: "GitLab CI", tags: ["devops", "tool"], icon: si("gitlab"), aliases: ["GitLab"] },
  { slug: "jenkins", name: "Jenkins", tags: ["devops", "tool"], icon: si("jenkins") },
  { slug: "circleci", name: "CircleCI", tags: ["devops", "tool"], icon: si("circleci") },
  { slug: "ci-cd", name: "CI/CD", tags: ["devops", "practice"], aliases: ["Continuous integration", "Continuous delivery"] },

  // Observability
  { slug: "prometheus", name: "Prometheus", tags: ["observability", "devops", "tool"], icon: si("prometheus") },
  { slug: "grafana", name: "Grafana", tags: ["observability", "devops", "tool"], icon: si("grafana") },
  { slug: "datadog", name: "Datadog", tags: ["observability", "devops", "tool"], icon: si("datadog") },
  { slug: "sentry", name: "Sentry", tags: ["observability", "tool"], icon: si("sentry") },
  { slug: "opentelemetry", name: "OpenTelemetry", tags: ["observability", "devops", "tool"], icon: si("opentelemetry"), aliases: ["OTel", "Tracing"] },

  // Testing
  { slug: "cypress", name: "Cypress", tags: ["testing", "frontend", "tool"], icon: si("cypress") },
  { slug: "playwright", name: "Playwright", tags: ["testing", "frontend", "tool"], icon: si("playwright") },
  { slug: "vitest", name: "Vitest", tags: ["testing", "tool"], icon: si("vitest") },
  { slug: "testing-library", name: "Testing Library", tags: ["testing", "frontend", "tool"], icon: si("testinglibrary"), aliases: ["React Testing Library"] },
  { slug: "pytest", name: "pytest", tags: ["testing", "tool"], icon: si("pytest") },
  { slug: "junit", name: "JUnit", tags: ["testing", "tool"], icon: si("junit5") },
  { slug: "selenium", name: "Selenium", tags: ["testing", "tool"], icon: si("selenium") },
  { slug: "k6", name: "k6", tags: ["testing", "tool"], icon: si("k6"), aliases: ["Load testing"] },
  { slug: "tdd", name: "Test-driven development", tags: ["testing", "practice"], aliases: ["TDD"] },

  // Security
  { slug: "oauth", name: "OAuth 2.0 / OIDC", tags: ["security", "backend", "practice"], aliases: ["OAuth", "OpenID Connect", "SSO"] },
  { slug: "jwt", name: "JWT", tags: ["security", "backend", "tool"], icon: si("jsonwebtokens"), aliases: ["JSON Web Tokens"] },
  { slug: "auth0", name: "Auth0", tags: ["security", "platform"], icon: si("auth0") },
  { slug: "owasp", name: "OWASP / secure coding", tags: ["security", "practice"], icon: si("owasp"), aliases: ["OWASP Top 10", "AppSec"] },

  // Design and tools
  { slug: "figma", name: "Figma", tags: ["design", "frontend", "tool"], icon: si("figma") },
  { slug: "ui-ux", name: "UI/UX design", tags: ["design", "frontend", "practice"], aliases: ["UX", "Product design"] },
  { slug: "postman", name: "Postman", tags: ["backend", "testing", "tool"], icon: si("postman") },
  { slug: "linear", name: "Linear", tags: ["tool"], icon: si("linear") },
  { slug: "notion", name: "Notion", tags: ["tool", "communication"], icon: si("notion") },

  // Ways of working
  { slug: "agile", name: "Agile / Scrum", tags: ["practice"], aliases: ["Scrum", "Kanban"], kind: "non_technical" },
  { slug: "code-review", name: "Code review", tags: ["practice", "leadership"] },
  { slug: "technical-leadership", name: "Technical leadership", tags: ["leadership"], aliases: ["Tech lead"], kind: "non_technical" },
  { slug: "mentoring", name: "Mentoring", tags: ["leadership"], aliases: ["Coaching"], kind: "non_technical" },
  { slug: "hiring", name: "Hiring and interviewing", tags: ["leadership"], kind: "non_technical" },
  { slug: "project-planning", name: "Project planning", tags: ["leadership", "practice"], aliases: ["Estimation", "Roadmapping"], kind: "non_technical" },
  { slug: "product-thinking", name: "Product thinking", tags: ["leadership", "practice"], aliases: ["Product sense"], kind: "non_technical" },
  { slug: "stakeholder-management", name: "Stakeholder management", tags: ["communication", "leadership"], kind: "non_technical" },
  { slug: "cross-functional-collaboration", name: "Cross-functional collaboration", tags: ["communication"], kind: "non_technical" },
  { slug: "technical-writing", name: "Technical writing", tags: ["communication"], aliases: ["Documentation", "RFCs", "Design docs"], kind: "non_technical" },
  { slug: "public-speaking", name: "Public speaking", tags: ["communication"], aliases: ["Presenting", "Talks"], kind: "non_technical" },
  { slug: "customer-facing", name: "Customer-facing engineering", tags: ["communication", "practice"], aliases: ["Forward deployed", "Solutions engineering", "Client engagement"], kind: "non_technical" },
];

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const ICON_SETS: Record<string, { icons: Record<string, unknown> }> = {
  "simple-icons": simpleIcons,
  bxl,
};

/** Mistakes in the catalogue, one message each (empty when it is valid). */
export function catalogueProblems(): string[] {
  const problems: string[] = [];
  const tagSlugs = new Set<string>();
  for (const t of CATALOGUE_TAGS) {
    if (!SLUG.test(t.slug)) problems.push(`tag ${t.slug}: invalid slug`);
    if (tagSlugs.has(t.slug)) problems.push(`tag ${t.slug}: duplicate`);
    tagSlugs.add(t.slug);
  }
  const skillSlugs = new Set<string>();
  for (const s of CATALOGUE_SKILLS) {
    if (!SLUG.test(s.slug)) problems.push(`skill ${s.slug}: invalid slug`);
    if (skillSlugs.has(s.slug)) problems.push(`skill ${s.slug}: duplicate`);
    skillSlugs.add(s.slug);
    if (!s.tags.length) problems.push(`skill ${s.slug}: no tags`);
    for (const tag of s.tags) {
      if (!tagSlugs.has(tag))
        problems.push(`skill ${s.slug}: unknown tag ${tag}`);
    }
    if (s.icon) {
      const m = /^iconify:([a-z0-9-]+):([a-z0-9-]+)$/.exec(s.icon);
      if (!m || !ICON_SETS[m[1]]?.icons[m[2]])
        problems.push(`skill ${s.slug}: icon ${s.icon} not installed`);
    }
  }
  return problems;
}
