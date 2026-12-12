import { PrismaClient, ScenarioType, Difficulty } from "@prisma/client";
import { PrismaLibSQL } from "@prisma/adapter-libsql";

// Same adapter construction as src/lib/prisma.ts and prisma.config.ts - this
// script runs standalone (via tsx, outside the CLI's own adapter wiring), so
// it needs to build its own. Without this, a remote libsql:// DATABASE_URL
// (Turso) would fail: only file:/local URLs work through the bare client.
const prisma = new PrismaClient({
  adapter: new PrismaLibSQL({
    url: process.env.DATABASE_URL ?? "file:./dev.db",
    authToken: process.env.DATABASE_AUTH_TOKEN,
  }),
});

// Each scenario upsert is a multi-statement write (tags/services/patterns
// relations + options), and against a remote Turso DB that occasionally
// collides with SQLITE_BUSY under write concurrency (e.g. predev seeding
// right after another process just wrote). Retry transient busy errors with
// a short backoff instead of failing the whole seed over a blip.
async function withBusyRetry<T>(fn: () => Promise<T>, retries = 5): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (attempt >= retries || !message.includes("SQLITE_BUSY")) throw err;
      await new Promise((r) => setTimeout(r, 150 * 2 ** attempt));
    }
  }
}

// ---------------------------------------------------------------------------
// Domains (matches docs/domains)
// ---------------------------------------------------------------------------
// `page` = the approximate page (of the 682-page source deck) where this
// domain's material starts. Derived from the proportional position of each
// section's first line within the full extracted-text line count (13,899
// lines / 682 pages). Used only to gate scenarios behind reading progress -
// treat it as "roughly here", not a verified exact page number.
const DOMAINS = [
  { slug: "fundamentals-bedrock", name: "Generative AI Fundamentals and Bedrock", order: 1, page: 14,
    description: "Foundation models, fine-tuning, RAG, knowledge bases/vector DBs, guardrails, prompt engineering, Bedrock Flows, enterprise integration." },
  { slug: "managing-data", name: "Managing Data for Generative AI", order: 2, page: 88,
    description: "Structuring data, Bedrock Data Automation, Data Wrangler, Glue, vector storage, RDS/Aurora, DynamoDB, S3." },
  { slug: "agentic-ai", name: "Agentic AI", order: 3, page: 229,
    description: "Multi-agent orchestration, Strands Agents, AgentCore, Agent Squad, MCP, humans in the loop, Amazon Q, Amazon Quick." },
  { slug: "operational-efficiency", name: "Operational Efficiency and Optimization", order: 4, page: 298,
    description: "Token efficiency, model selection/routing, caching, throughput/capacity planning, cross-region inference." },
  { slug: "sagemaker", name: "Managing Models with SageMaker AI", order: 5, page: 323,
    description: "Training/deployment, deployment safeguards, model registry, lineage tracking, edge deployment, Ground Truth." },
  { slug: "more-tools", name: "More Tools for Building AI Applications", order: 6, page: 353,
    description: "Lambda, API Gateway, Step Functions, EventBridge, SQS, AppSync, and related integration services." },
  { slug: "governance-qa", name: "Governance and QA", order: 7, page: 424,
    description: "Prompt management, agent tracing, evaluation techniques, Responsible AI, CloudWatch/CloudTrail/X-Ray, Lake Formation." },
  { slug: "security-identity-compliance", name: "Security, Identity, and Compliance", order: 8, page: 473,
    description: "IAM, KMS, Macie, Secrets Manager, Cognito, WAF, VPC, data masking/anonymization." },
];

// ---------------------------------------------------------------------------
// Tags (skills)
// ---------------------------------------------------------------------------
const TAGS = [
  { slug: "rag", name: "RAG" },
  { slug: "fine-tuning", name: "Fine-Tuning" },
  { slug: "guardrails", name: "Guardrails" },
  { slug: "prompt-engineering", name: "Prompt Engineering" },
  { slug: "vector-stores", name: "Vector Stores" },
  { slug: "multi-agent-orchestration", name: "Multi-Agent Orchestration" },
  { slug: "agent-memory", name: "Agent Memory" },
  { slug: "mcp", name: "MCP" },
  { slug: "cost-optimization", name: "Cost Optimization" },
  { slug: "caching", name: "Caching" },
  { slug: "cross-region-inference", name: "Cross-Region Inference" },
  { slug: "sagemaker-deployment", name: "SageMaker Deployment" },
  { slug: "model-evaluation", name: "Model Evaluation" },
  { slug: "responsible-ai", name: "Responsible AI" },
  { slug: "iam-security", name: "IAM & Security" },
  { slug: "data-pipeline", name: "Data Pipeline" },
  { slug: "dynamodb-capacity", name: "DynamoDB Capacity" },
  { slug: "agentcore", name: "AgentCore" },
  { slug: "amazon-q", name: "Amazon Q / Quick" },
  { slug: "compliance-governance", name: "Compliance & Governance" },
  { slug: "s3-storage", name: "S3 Storage" },
  { slug: "bedrock-flows", name: "Bedrock Flows" },
  { slug: "edge-inference", name: "Edge Inference" },
  { slug: "bias-detection", name: "Bias Detection" },
];

// ---------------------------------------------------------------------------
// Service catalog
// ---------------------------------------------------------------------------
const SERVICES = [
  {
    slug: "bedrock-knowledge-bases", name: "Amazon Bedrock Knowledge Bases", category: "Generative AI",
    description: "Managed RAG: connects to data sources (S3, SharePoint, Confluence, Google Drive, OneDrive, web crawler), parses and chunks the content, embeds it, and stores it in a vector store for retrieval-augmented generation. The newer 'Managed Knowledge Base' mode additionally handles reranking, multimodal content, and document-level ACL filtering for you; 'Customer-managed' mode gives you a Bedrock-orchestrated pipeline over a vector store you pick (OpenSearch Serverless, Aurora, or Neptune).",
    whenToUse: "You need grounded, up-to-date answers over your own documents without fine-tuning, and want AWS to manage ingestion, chunking, and embedding - reach for Managed Knowledge Base specifically when you also want permission-aware retrieval and reranking handled for you, with no custom code.",
    whenNotToUse: "The information changes extremely rarely and would be cheaper baked into the prompt, or you need a persona/style change rather than factual grounding (use fine-tuning/LoRA instead). Also skip it if you need a vector store Bedrock doesn't manage, or ingestion logic too custom for its connectors - roll your own pipeline instead.",
    limits: "Default (standard) chunking splits into ~300-token chunks honoring sentence boundaries; fixed-size, hierarchical, semantic, and no-chunking are also configurable. Semantic chunking adds separate foundation-model usage cost. Multimodal content is only supported via S3 and custom data sources, not the other connectors.",
    alternatives: "Rolling your own RAG pipeline with Glue + a vector DB + Converse API for full control over chunking/embedding/reranking; or Customer-managed Knowledge Base if you want Bedrock's orchestration but your own vector store.",
    docsUrl: "https://docs.aws.amazon.com/bedrock/latest/userguide/knowledge-base.html",
  },
  {
    slug: "bedrock-guardrails", name: "Amazon Bedrock Guardrails", category: "Generative AI",
    description: "Configurable safeguards applied to inputs and model responses: content filters (hate/insults/sexual/violence/misconduct/prompt-attack), denied topics, custom word filters, sensitive-information (PII) filters with regex support, contextual grounding checks for RAG hallucinations, and Automated Reasoning checks that validate responses against a set of logical rules.",
    whenToUse: "Any production GenAI app needs baseline content safety; Automated Reasoning checks specifically for deterministic policy enforcement (eligibility rules, compliance logic) and catching hallucinations against a formal rule set.",
    whenNotToUse: "As your only defense against sensitive-data leakage in code/logs — pair with token-level redaction (Comprehend/regex) for defense in depth.",
    limits: "Automated Reasoning checks need a clear, well-organized policy document to derive rules from; works best starting simple. Guardrails can be invoked inline during model inference or standalone via the ApplyGuardrail API without calling a model at all.",
    alternatives: "Custom Lambda pre/post-processing with Comprehend NER or regex for token-level redaction.",
    docsUrl: "https://docs.aws.amazon.com/bedrock/latest/userguide/guardrails.html",
  },
  {
    slug: "bedrock-agentcore", name: "Amazon Bedrock AgentCore", category: "Agentic AI",
    description: "A modular agentic platform for building, deploying, and operating agents securely at scale with any open-source framework (Strands Agents, LangGraph, CrewAI, LlamaIndex) and any foundation model. Core services include Runtime (serverless, session-isolated hosting), Memory (short- and long-term, shareable across agents), Gateway (turns APIs/Lambdas into MCP tools), Identity (works with existing IdPs like Cognito/Okta/Entra ID), Policy (Cedar-compatible rule enforcement on tool calls), Observability, and Evaluations - plus newer additions like Code Interpreter, Browser, Payments, and Registry.",
    whenToUse: "Deploying a new production agentic system — this is the AWS-recommended path over classic Bedrock Agents, especially once you need session isolation, cross-agent memory, or governed tool access.",
    whenNotToUse: "A simple single-call Converse API use case with no tool use or multi-turn state needs AgentCore's overhead.",
    limits: "The Policy service's rule engine (Dogwood, a Cedar-compatible policy language) intercepts every tool call through Gateway, adding evaluation latency per call; cross-region inference doesn't combine with Provisioned Throughput.",
    alternatives: "Classic Bedrock Agents (deprecated path for new builds); rolling your own orchestration on Lambda/Step Functions.",
    docsUrl: "https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/what-is-bedrock-agentcore.html",
  },
  {
    slug: "strands-agents", name: "Strands Agents (SDK)", category: "Agentic AI",
    description: "AWS-maintained open-source toolkit (Apache-licensed, Python/TypeScript/Rust SDKs) implementing the agentic loop - the model reasons, calls tools, processes results, and repeats until the task is done - for building and deploying production agents, not just a single agent's tool logic.",
    whenToUse: "Building an agent's reasoning/tool-use loop — works with Bedrock, Anthropic, OpenAI, Google, Mistral, Ollama, or custom model providers; integrates natively with Bedrock and AgentCore Runtime; supports MCP tools and agent-to-agent communication.",
    whenNotToUse: "You need to route between many specialized agents (use Agent Squad) rather than equip one agent with many tools.",
    limits: "Primarily a single-agent authoring SDK, not a multi-agent router by itself — pairs with Agent Squad or Step Functions/AgentCore Gateway for multi-agent systems.",
    alternatives: "OpenAI Agents SDK, LangGraph, CrewAI, Google ADK — all solve the same single-agent loop problem.",
    docsUrl: "https://strandsagents.com/latest/",
  },
  {
    slug: "agent-squad", name: "AWS Agent Squad", category: "Agentic AI",
    description: "Open-source (Apache 2.0) multi-agent orchestration framework: a classifier routes each user query to the most suitable specialized agent and maintains conversation context across them, with production patterns like GroundedAgent (anti-hallucination) and SupervisorAgent (team coordination). It is NOT an AWS-managed service - it's a community framework, originally started under the awslabs GitHub org and now maintained independently (moved to the 2fastlabs org) with pre-built connectors for Bedrock, Lambda, and Lex.",
    whenToUse: "You have multiple specialized agents (or models) and need intelligent routing/classification between them, in Python, TypeScript, or Swift.",
    whenNotToUse: "A single agent with a handful of tools is sufficient — don't add routing complexity prematurely. Also note it's no longer under AWS's own GitHub org, so treat it like any other open-source dependency (pin versions, review before relying on it in production).",
    limits: "Conceptually distinct from Strands' single-agent tool loop - it's a router/supervisor layer on top, not a replacement for it.",
    alternatives: "A router node in Bedrock Flows, or a Lambda-based conditional dispatcher for simpler routing needs.",
    docsUrl: "https://github.com/2fastlabs/agent-squad",
  },
  {
    slug: "opensearch-serverless", name: "Amazon OpenSearch Serverless", category: "Vector Store",
    description: "On-demand OpenSearch with a decoupled architecture: separate indexing and search compute units (OCUs) scale independently while indexes are stored in S3. One of three collection types is 'Vector search,' built for semantic search over embeddings - the default vector-store backend for Bedrock Knowledge Bases.",
    whenToUse: "Default choice for Bedrock KB-backed RAG in development and most production workloads needing hybrid search, when you don't want to provision or tune clusters yourself.",
    whenNotToUse: "Assuming it's free when idle — it bills a minimum of 2 indexing + 2 search OCUs continuously, 'serverless' here does not mean scale-to-zero. Also skip it if you need cross-account access, cross-Region replication, or custom plugins - none are supported.",
    limits: "Minimum 2 indexing + 2 search OCUs always billed; you set an upper OCU limit. Collection type (time series/search/vector search) is fixed at creation and can't be changed. No automatic migration path from a managed OpenSearch domain - you must reindex.",
    alternatives: "OpenSearch managed/provisioned for full control; S3 Vectors for massive rarely-queried sets; Aurora pgvector for structured+vector co-location.",
    docsUrl: "https://docs.aws.amazon.com/opensearch-service/latest/developerguide/serverless-overview.html",
  },
  {
    slug: "opensearch-managed", name: "Amazon OpenSearch Service (managed)", category: "Vector Store",
    description: "Fully-managed but not serverless OpenSearch domains: you provision dedicated master/data nodes, control scaling manually, and get full control over sharding, plugins, and hybrid search tuning that OpenSearch Serverless doesn't expose.",
    whenToUse: "Need exact k-NN, rich hybrid search tuning, custom plugins, or predictable workloads where provisioned capacity is more cost-effective than serverless OCUs.",
    whenNotToUse: "Small dev/test workloads where serverless OCU minimums are simpler to manage, or you don't want to own cluster sizing/patching.",
    limits: "3 dedicated master nodes recommended to avoid split-brain. Storage sizing ≈ source*(1+replicas)*1.45. Larger shards (30-50GB) for pure semantic search, smaller (10-30GB) for hybrid.",
    alternatives: "OpenSearch Serverless for simpler ops; S3 Vectors for cost at massive scale.",
    docsUrl: "https://docs.aws.amazon.com/opensearch-service/latest/developerguide/what-is.html",
  },
  {
    slug: "s3-vectors", name: "Amazon S3 Vectors", category: "Vector Store",
    description: "Native vector storage and query support directly in S3, purpose-built for cost-optimized, infrequent-access vector workloads (AI agents, inference, semantic search) - reducing vector operations cost by up to ~90% versus dedicated vector databases. Natively integrated with Bedrock Knowledge Bases.",
    whenToUse: "Massive, infrequently-queried vector sets where cost matters more than sub-100ms latency - AWS positions it as complementing, not replacing, in-memory/low-latency vector databases.",
    whenNotToUse: "Low-latency, performance-critical serving — warm-query latency is around 100ms, not comparable to OpenSearch/DynamoDB for hot-path retrieval.",
    limits: "Up to 2 billion vectors per index, 10,000 indexes per bucket (up to 20 trillion vectors total). Bridging to OpenSearch for a tiered strategy copies data — you pay for both stores.",
    alternatives: "OpenSearch for performance-critical queries (AWS recommends a 'tiered search strategy' combining both: S3 Vectors for the bulk of cold data, OpenSearch for hot/high-throughput subsets).",
    docsUrl: "https://aws.amazon.com/s3/features/vectors/",
  },
  {
    slug: "aurora-pgvector", name: "Amazon Aurora (pgvector)", category: "Vector Store",
    description: "Aurora PostgreSQL with the open-source pgvector extension enabled — adds a `vector` column type supporting cosine, L2, and inner-product distance, queryable with plain SQL alongside your normal relational data. AWS's own docs walk through using it directly as a Bedrock Knowledge Bases vector store: create a `bedrock_integration` schema, a table with `vector(n)` (n = your embedding model's dimension, e.g. 1024 for Titan v2), then an HNSW index with `vector_cosine_ops`.",
    whenToUse: "Small/medium RAG systems where you also need complex SQL filtering or want structured and vector data co-located, or you're already standardized on Aurora PostgreSQL operationally.",
    whenNotToUse: "Very large-scale vector search where OpenSearch's dedicated ANN engines scale further with less manual tuning.",
    limits: "Requires pgvector 0.5.0+ for HNSW indexing (Aurora PostgreSQL 13.12+/14.9+/15.4+/16+ bundle it) — must be explicitly enabled with `CREATE EXTENSION vector`. Using it as a Bedrock Knowledge Base also requires the RDS Data API enabled on the cluster and credentials stored in Secrets Manager, not a direct DB connection.",
    alternatives: "RDS pointing to S3 for unstructured blobs; OpenSearch for pure-play vector search at scale.",
    docsUrl: "https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/AuroraPostgreSQL.VectorDB.html",
  },
  {
    slug: "dynamodb-vector-indexes", name: "DynamoDB Vector Indexes", category: "Vector Store",
    description: "Native vector search built directly into DynamoDB (SearchVectors API, approximate nearest-neighbor): per AWS, it lets you \"store embeddings alongside your operational data and run real-time similarity search at any scale, so agents can act on the latest context without standing up or synchronizing a separate vector database.\"",
    whenToUse: "Agent memory/chat history already lives in DynamoDB and you want semantic recall without standing up a separate vector store.",
    whenNotToUse: "You need Query/Scan/PartiQL/DAX/fine-grained access control on the same index — SearchVectors is read-only and doesn't compose with those.",
    limits: "On-demand capacity mode only. Up to 5 vector indexes/table. 16MB response cap, no pagination. Inline filters equality-only. Vectors stored as 32-bit floats. Billed per byte (1KB min) on top of table charges.",
    alternatives: "OpenSearch for richer search; S3 Vectors for massive rarely-queried sets.",
    docsUrl: "https://aws.amazon.com/dynamodb/",
  },
  {
    slug: "dynamodb", name: "Amazon DynamoDB", category: "Database",
    description: "AWS's own description: \"Serverless, fully managed, distributed NoSQL database with single-digit millisecond performance at any scale.\" AWS specifically calls out agentic AI workloads as a target use case alongside mission-critical and internet-scale apps — zero infrastructure management, instant scaling, no cold starts or maintenance windows.",
    whenToUse: "High-scale operational data, agent session/chat-history storage, or any workload needing predictable low-latency key-based access.",
    whenNotToUse: "Complex joins/aggregations (use RDS/Aurora) or ad-hoc analytical queries (use Athena/Redshift).",
    limits: "Max item size 400KB. WCU = 1 write/sec per 1KB item (rounded up). RCU = 1 strongly-consistent read/sec per 4KB item (2 eventually-consistent). On-demand is ~2.5x the cost of provisioned.",
    alternatives: "Aurora/RDS for relational needs; ElastiCache/DAX for caching in front of it.",
    docsUrl: "https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Introduction.html",
  },
  {
    slug: "bedrock-batch-inference", name: "Amazon Bedrock Batch Inference", category: "Operational Efficiency",
    description: "Per AWS docs: submit many prompts asynchronously, formatted in the InvokeModel or Converse API shape, uploaded as files to an S3 bucket; Bedrock processes them as a single job and writes responses back to S3 — the cheapest per-token option for non-interactive bulk workloads.",
    whenToUse: "Bulk/offline processing where no human is waiting synchronously for the answer.",
    whenNotToUse: "Any interactive, latency-sensitive use case.",
    limits: "No real-time guarantees — appropriate only when turnaround time in minutes/hours is acceptable. Not supported for provisioned (Provisioned Throughput) models. Tool calling isn't supported for jobs using the Converse format (records with toolConfig fail with a 400 error) — use the InvokeModel format instead if you need tool calling in a batch job. Structured JSON output is supported either way.",
    alternatives: "Standard on-demand Converse/InvokeModel calls for interactive use cases.",
    docsUrl: "https://docs.aws.amazon.com/bedrock/latest/userguide/batch-inference.html",
  },
  {
    slug: "bedrock-provisioned-throughput", name: "Bedrock Provisioned Throughput", category: "Operational Efficiency",
    description: "Purchased, guaranteed inference capacity priced in Model Units (MUs) - each MU guarantees a fixed input/output token rate per minute for a specific model - billed hourly for as long as it's provisioned, regardless of use.",
    whenToUse: "Sustained high-volume traffic needing predictable latency, or serving any customized/fine-tuned model (required, not optional - a customized model simply cannot run on-demand).",
    whenNotToUse: "Bursty or unpredictable traffic — on-demand + caching is usually cheaper, since you pay for Provisioned Throughput by the hour whether or not it's used.",
    limits: "Required for fine-tuned/customized models — they cannot run on-demand. Does not combine with cross-Region inference profiles (inference profiles don't support Provisioned Throughput). Purchased with a commitment term — no-commitment, 1-month, or 6-month (longer commitment = cheaper hourly rate, but you can't cancel early).",
    alternatives: "On-demand throughput with Intelligent Prompt Routing for mixed/bursty workloads.",
    docsUrl: "https://docs.aws.amazon.com/bedrock/latest/userguide/prov-throughput.html",
  },
  {
    slug: "bedrock-cross-region-inference", name: "Bedrock Cross-Region Inference", category: "Operational Efficiency",
    description: "Routes requests through an inference profile that spans multiple AWS Regions instead of a single one. Geographic profiles keep routing within a geography (US, EU, APAC) for data-residency compliance; global profiles route to any supported commercial Region worldwide for about 10% cost savings over standard pricing. No additional routing cost either way — price is based on the Region you call from, and traffic never leaves the AWS network (encrypted in transit).",
    whenToUse: "Need resilience against single-region capacity constraints, or want the cost/throughput benefit of global routing when data residency allows it.",
    whenNotToUse: "Strict data-residency requirements rule out 'global' profiles (use 'geographic' instead); doesn't work with Provisioned Throughput at all (inference profiles don't support it).",
    limits: "Organization SCPs restricting Regions can silently block this — a global profile needs \"aws:RequestedRegion\": \"unspecified\" allowed, a common root cause for failures. CloudTrail logs which Region actually processed each request in additionalEventData.inferenceRegion.",
    alternatives: "Single-region Provisioned Throughput when data residency and predictable volume both apply.",
    docsUrl: "https://docs.aws.amazon.com/bedrock/latest/userguide/cross-region-inference.html",
  },
  {
    slug: "sagemaker-model-monitor", name: "SageMaker Model Monitor", category: "SageMaker",
    description: "Monitors production models for four kinds of drift: data quality, model quality, bias drift, and feature-attribution drift (the last two via Clarify). Works against real-time endpoints or scheduled batch-transform jobs: captures inference input/output, compares it to a baseline you establish from training data, and reports violations plus CloudWatch alarms. Note: AWS's docs flag that Model Monitor is \"no longer open to new customers\" (existing customers keep using it; no new features planned) — for new projects AWS points to its newer \"Generative AI model monitoring\" for evaluating LLM response quality on real-time endpoints instead.",
    whenToUse: "Existing production models (including Bedrock custom/fine-tuned models deployed via SageMaker) already using this stack that need ongoing drift detection.",
    whenNotToUse: "A brand-new project (service no longer onboards new customers); stateless, non-learned logic with no drift risk.",
    limits: "Needs a pre-computed baseline (data or model quality) to compare against. Computes metrics on tabular data only (an image model's output can be monitored, not its image input). Only single-model endpoints — no multi-model endpoint support.",
    alternatives: "SageMaker's Generative AI model monitoring for new LLM-response-quality use cases; custom CloudWatch metrics + alarms for simpler, non-ML-specific monitoring.",
    docsUrl: "https://docs.aws.amazon.com/sagemaker/latest/dg/model-monitor.html",
  },
  {
    slug: "sagemaker-clarify", name: "SageMaker Clarify", category: "SageMaker",
    description: "Runs as a processing job (its own container) to compute bias metrics and feature attributions for model governance. Covers pre-training bias metrics (Class Imbalance, DPL, KL/JS Divergence, Lp-norm, TVD, KS, CDD) on the raw data, post-training bias metrics once a model exists, and Shapley-value feature attributions explaining individual predictions - optionally via a temporary 'shadow endpoint' Clarify spins up and deletes automatically. Same caveat as Model Monitor: AWS's docs state Clarify is \"no longer open to new customers\" (existing usage continues, no new features planned).",
    whenToUse: "Existing projects on this stack making decisions about people (credit, hiring, eligibility) where fairness/bias must be measured and explained to risk/compliance teams.",
    whenNotToUse: "A brand-new project (service no longer onboards new customers); pure content-generation tasks with no demographic decision-making component.",
    limits: "Metrics require defining 'facets' (demographic groups) up front. Post-training bias and feature attribution need model predictions, so an endpoint (or shadow endpoint) is required, not just a dataset.",
    alternatives: "Manual fairness audits; Bedrock Guardrails for content-level (not model-decision-level) bias.",
    docsUrl: "https://docs.aws.amazon.com/sagemaker/latest/dg/clarify-configure-processing-jobs.html",
  },
  {
    slug: "sagemaker-neo", name: "SageMaker Neo", category: "SageMaker",
    description: "A SageMaker AI capability that lets you train a model once and run it anywhere: it compiles models from Gluon, Keras, MXNet, PyTorch, TensorFlow/TF-Lite, and ONNX into a framework-agnostic, hardware-optimized binary, targeting processors from ARM, Intel, Nvidia, Qualcomm, Xilinx, and others.",
    whenToUse: "Edge/IoT inference requirements — offline operation, ultra-low-latency on-device inference, or regulatory data-residency at the edge, where you need the same model to run efficiently across very different hardware without hand-tuning it per platform.",
    whenNotToUse: "Standard cloud-hosted inference with no edge/offline requirement — a normal SageMaker or Bedrock endpoint is simpler.",
    limits: "Neo compiles for two target families: cloud instances (incl. Inferentia) and edge devices — a cloud-compiled model must be deployed to the same instance family it was compiled for. Real edge deployment (to an actual on-device runtime, not just a cloud endpoint) goes through AWS IoT Greengrass. Neo can quantize parameters to INT8/FP16 for smaller, faster models.",
    alternatives: "Standard SageMaker/Bedrock cloud endpoints when there's no edge constraint.",
    docsUrl: "https://docs.aws.amazon.com/sagemaker/latest/dg/neo.html",
  },
  {
    slug: "sagemaker-ground-truth", name: "SageMaker Ground Truth", category: "SageMaker",
    description: "A SageMaker AI capability for building labeled training datasets using a human workforce (your own private workforce, or a vendor workforce from AWS Marketplace) combined with built-in or custom labeling task UIs, plus optional automated data labeling that uses ML to decide which items still need a human to look at them.",
    whenToUse: "Need labeled training data (e.g., image classification, custom NER) and don't have it yet, for an existing AWS account that already uses Ground Truth.",
    whenNotToUse: "Labels can be derived automatically (Rekognition for images, Comprehend for text topics/sentiment) without human review. Also note: as of AWS's current documentation, Ground Truth is no longer open to new customers — existing customers can keep using it, but AWS is not adding new features, only security/availability maintenance.",
    limits: "Not open to new AWS accounts. Automated-labeling savings depend on how learnable the labeling task is for the interim model AWS trains on your partially-labeled data.",
    alternatives: "Rekognition/Comprehend for auto-labeling; for new projects, check current AWS guidance on a supported successor before building on Ground Truth.",
    docsUrl: "https://docs.aws.amazon.com/sagemaker/latest/dg/sms.html",
  },
  {
    slug: "amazon-q-business", name: "Amazon Q Business", category: "Agentic AI",
    description: "A fully managed generative AI assistant for workplace productivity: unified search and Q&A across documents, databases, emails, and 50+ connected business apps (Jira, Salesforce, ServiceNow, PagerDuty, etc.), while respecting each user's existing document-level permissions, plus lightweight no-code automation via Amazon Q Apps.",
    whenToUse: "Internal knowledge-worker assistant needing to respect existing document-level permissions without building custom RAG + authorization — but check current AWS guidance first (see limits).",
    whenNotToUse: "AWS GovCloud (US) deployments — only classic QuickSight BI is available there, no Amazon Q/Quick AI features at all.",
    limits: "Per AWS's own current documentation, 'Amazon Q Business is no longer available to new customers' — existing customers can keep using it, and AWS positions Amazon Quick as its evolution (existing customers can migrate their Q index to Quick). The underlying FM is also not user-selectable, and Admin Controls guardrails are topic/word-level, not fully custom logic.",
    alternatives: "Amazon Quick for new projects (the AWS-directed successor); or a custom Bedrock Knowledge Base + Cognito/IAM Identity Center-based authorization for full control.",
    docsUrl: "https://aws.amazon.com/q/business/",
  },
  {
    slug: "amazon-quick", name: "Amazon Quick", category: "Agentic AI",
    description: "AWS's AI workspace for work, positioned as the evolution of Amazon Q Business (and QuickSight): an AI assistant that researches across your documents/data/connected tools (Jira, Salesforce, ServiceNow, Slack, Notion, Box, HubSpot, Canva, and more), turns conversations into real deliverables (docs, spreadsheets, decks, dashboards), and lets you build no-code custom apps by describing what you need.",
    whenToUse: "Business users need agentic research/BI, no-code automation, or enterprise-scale case-managed automation (the richer automation/governance features are gated to paid Enterprise tiers).",
    whenNotToUse: "GovCloud deployments (classic QuickSight BI only); assuming any of the connected integrations can serve as a full knowledge base (most support actions, not deep document retrieval).",
    limits: "Individual/Team plans (Free, Plus, Max) are usage- and seat-capped; Enterprise plans (Essentials/Professional/Enterprise) meter 'agent hours' per user per month and scale storage per user — read current pricing carefully before assuming a feature is included.",
    alternatives: "Amazon Q Business for existing customers who already built on it (no longer open to new signups); a custom Bedrock Knowledge Base + agent for a fully custom assistant without the BI/automation surface.",
    docsUrl: "https://aws.amazon.com/quick/",
  },
  {
    slug: "aws-glue", name: "AWS Glue", category: "Data Pipeline",
    description: "A serverless data integration service that discovers, catalogs, cleans, and moves data from 70+ sources into a centralized AWS Glue Data Catalog, with a visual job canvas (Glue Studio), crawlers for automatic schema discovery, ML-assisted dedup (FindMatches), and sensitive-data detection built in.",
    whenToUse: "Need to catalog/transform data in S3 (or RDS/Redshift/DynamoDB) before it feeds a Knowledge Base or training pipeline, especially when the schema isn't already known/consistent.",
    whenNotToUse: "Simple, already-structured data that doesn't need schema discovery or transformation — or a no-code cleanup pass (see AWS Glue DataBrew) instead of writing a Spark/Ray ETL job.",
    limits: "Crawlers only infer and store table definitions in the Data Catalog — the original data stays wherever it was (e.g. S3); Glue itself doesn't move or rewrite it unless you also run an ETL job. Fine-grained access control on top of the Data Catalog is a separate service (AWS Lake Formation).",
    alternatives: "AWS Lake Formation layered on top for governance/fine-grained access; AWS Glue DataBrew for no-code visual data prep; Bedrock Data Automation for the newer, simpler document/image/video/audio structuring path.",
    docsUrl: "https://docs.aws.amazon.com/glue/latest/dg/what-is-glue.html",
  },
  {
    slug: "amazon-comprehend", name: "Amazon Comprehend", category: "Data Pipeline",
    description: "A serverless NLP service that extracts insights from text using AWS's pre-trained models: entities, key phrases, language, sentiment (overall and per-entity/'targeted' sentiment), syntax, and PII — plus AutoML-based custom classification and custom entity recognition when you have your own labeled categories or terms.",
    whenToUse: "Pre-processing text before it hits Bedrock — PII redaction, entity extraction, language detection, classification — using real-time analysis for small/interactive workloads or asynchronous batch jobs for large document sets.",
    whenNotToUse: "Medical PHI extraction specifically — use the separate Amazon Comprehend Medical service (its DetectPHI operation) instead of general Comprehend.",
    limits: "Custom classification/entity recognition need labeled training data (Flywheels help manage retraining over time); input is UTF-8 text (custom classification/entity recognition also accept images, PDF, and Word files). Comprehend may retain content to improve its pre-trained models - check the FAQ if that matters for your data.",
    alternatives: "Bedrock Data Automation or a custom Lambda+regex approach for simpler redaction needs; Comprehend Medical for clinical/PHI text.",
    docsUrl: "https://docs.aws.amazon.com/comprehend/latest/dg/what-is.html",
  },
  {
    slug: "aws-lake-formation", name: "AWS Lake Formation", category: "Governance",
    description: "A centralized governance layer for data lakes on S3 and the AWS Glue Data Catalog: it augments plain IAM with its own fine-grained permissions model (grant/revoke, like an RDBMS), enforced at the database, table, column, row, and cell level across Athena, Quick, Redshift Spectrum, EMR, and Glue.",
    whenToUse: "Multi-team or regulated data platforms needing fine-grained, centrally-governed access control over a shared data lake — including cross-account sharing and tag-based (LF-Tags/ABAC) permissions that scale to thousands of resources without managing each one individually.",
    whenNotToUse: "Single-team, single-sensitivity-level data with no need for row/column-level ACLs — plain IAM policies on Glue/S3 are simpler.",
    limits: "Lake Formation's hybrid access mode lets you onboard its permissions incrementally (some tables under Lake Formation, others still under plain IAM) rather than an all-or-nothing cutover. Cross-account sharing works through Data Catalog/S3 permission grants, not just resource policies.",
    alternatives: "Plain Glue + IAM policies for simpler, less granular access control needs.",
    docsUrl: "https://docs.aws.amazon.com/lake-formation/latest/dg/what-is-lake-formation.html",
  },
  {
    slug: "aws-kms", name: "AWS KMS", category: "Security",
    description: "A managed key-management service for creating and controlling the keys used to encrypt and sign data. Keys are protected by FIPS 140-3 Security Level 3 validated HSMs and never leave KMS unencrypted; you interact with the key (encrypt/decrypt/sign) rather than ever handling raw key material. Supports symmetric (AES-256) and asymmetric (RSA/ECC) key types.",
    whenToUse: "Encrypting data at rest for any AWS-integrated service (S3, RDS, EBS, Comprehend, etc.); asymmetric keys specifically when verification/encryption must happen outside AWS using the downloadable public key.",
    whenNotToUse: "Needing frequent, free automatic rotation without any cost — AWS-managed keys rotate yearly for free; customer-managed keys cost ~$1/month plus API call charges for the control you get over policy and rotation.",
    limits: "Imported customer-managed key material only supports manual rotation (re-import under the same key ID/alias), not AWS's automatic rotation. Key policies, not just IAM policies, gate who can use/manage a given key.",
    alternatives: "AWS-owned/AWS-managed keys when you don't need customer control over rotation/policy.",
    docsUrl: "https://docs.aws.amazon.com/kms/latest/developerguide/overview.html",
  },
  {
    slug: "aws-waf", name: "AWS WAF", category: "Security",
    description: "A layer-7 web application firewall that monitors HTTP/HTTPS requests to protected resources - CloudFront, API Gateway REST APIs, ALB, AppSync GraphQL APIs, Cognito user pools, App Runner, Bedrock AgentCore Gateway, Verified Access, and Amplify. You attach a web ACL (web access control list) of rules - IP sets, rate-based rules, SQLi/XSS managed rule groups, geo-match, and CAPTCHA/challenge - that allow, block, or count matching requests.",
    whenToUse: "Any public-facing GenAI API or AgentCore Gateway needing protection against common web exploits, bot traffic, or abusive/scraping traffic, or needing CAPTCHA/challenge controls to cut down bot access.",
    whenNotToUse: "Internal-only services behind a VPC with no public internet exposure, where the threat model doesn't include public web attacks.",
    limits: "Web ACLs are tied to the Region of the resource they protect, except for CloudFront, which uses a global web ACL. Managed rule groups (AWS or Marketplace) add cost on top of base per-web-ACL/per-rule pricing.",
    alternatives: "API Gateway usage plans/throttling for basic rate limiting without full WAF rule complexity; AWS Shield Advanced specifically for DDoS protection at L3/L4 and L7.",
    docsUrl: "https://docs.aws.amazon.com/waf/latest/developerguide/what-is-aws-waf.html",
  },
  {
    slug: "amazon-cognito", name: "Amazon Cognito", category: "Security",
    description: "An identity platform with two independent building blocks: user pools (a user directory and OIDC authentication server - sign-up/sign-in, MFA, federation with social or SAML/OIDC providers, issues JWTs) and identity pools (exchange a trusted token for temporary AWS credentials via STS, using role-based or attribute-based access control - including for unauthenticated guest users).",
    whenToUse: "External-facing apps needing their own sign-up/sign-in and user directory (user pools), and/or needing to grant users direct, scoped temporary AWS credentials to call services like S3 or DynamoDB on their behalf (identity pools) - e.g. per-user DynamoDB row-level access via principal tags.",
    whenNotToUse: "Managing your own AWS principals' access to the console/APIs - that's IAM (or IAM Identity Center for workforce SSO), not Cognito.",
    limits: "Several user-pool features (MFA, custom auth flows, security monitoring) aren't available to federated users. Attribute-based access control requires deliberately mapping claims to STS session principal tags and writing IAM policies keyed off them.",
    alternatives: "IAM Identity Center for workforce SSO across AWS accounts and SAML business apps, rather than customer-facing app sign-in.",
    docsUrl: "https://docs.aws.amazon.com/cognito/latest/developerguide/what-is-amazon-cognito.html",
  },
  {
    slug: "aws-lambda", name: "AWS Lambda", category: "Integration",
    description: "Serverless compute that runs code without provisioning servers. Lambda now offers three compute primitives: Event Functions (the classic model - triggered by API Gateway, S3, SQS, EventBridge, and 200+ other sources), Web Functions (HTTP servers using frameworks like Express/Hono, scaling to zero), and MicroVMs (isolated, suspend/resume-able environments for up to 8 hours). Event Functions are the default execution target for Bedrock Action Group tools, Knowledge Base re-ingestion triggers, and pre/post-processing around inference calls.",
    whenToUse: "Executing an agent's tool logic, reacting to an S3/EventBridge trigger (e.g. re-sync a Knowledge Base), or any short-lived stateless processing step in a GenAI pipeline.",
    whenNotToUse: "Workloads needing a persistent, stateful environment per user or session - consider Lambda MicroVMs or a container/ECS task instead.",
    limits: "Event Functions run up to 30 minutes per invocation (up to 90 minutes on Lambda Managed Instances, or up to a year end-to-end via Durable Functions multi-step workflows); cold starts can add latency to the first invocation after idle.",
    alternatives: "Step Functions for multi-step orchestration; a container/ECS task or Lambda MicroVMs for long-running or stateful logic.",
    docsUrl: "https://docs.aws.amazon.com/lambda/latest/dg/welcome.html",
  },
  {
    slug: "api-gateway", name: "Amazon API Gateway", category: "Integration",
    description: "A managed \"front door\" for creating, publishing, and securing REST, HTTP, and WebSocket APIs at scale - handling traffic management, authorization/access control, monitoring, and API version management in front of backends like Lambda, EC2, or any web application.",
    whenToUse: "Exposing a GenAI backend (or an MCP endpoint) as a public or partner-facing API with built-in auth (IAM, Lambda authorizers, or Cognito user pools), throttling, usage plans, canary deployments, or WAF/X-Ray integration.",
    whenNotToUse: "Pure internal service-to-service calls within a VPC with no need for throttling/usage-plan/public-auth features.",
    limits: "REST APIs carry more built-in features (usage plans, canary releases) than the lighter/cheaper HTTP APIs; WebSocket APIs are stateful and billed differently from the stateless REST/HTTP types.",
    alternatives: "AWS AppSync when the frontend needs flexible GraphQL querying instead of fixed REST/HTTP endpoints.",
    docsUrl: "https://docs.aws.amazon.com/apigateway/latest/developerguide/welcome.html",
  },
  {
    slug: "step-functions", name: "AWS Step Functions", category: "Integration",
    description: "State-machine orchestration for distributed applications - two workflow types, Standard (exactly-once execution, up to 1 year duration, full execution history/visual debugging) and Express (at-least-once, up to 5 minutes, built for high-event-rate workloads like streaming/IoT). Has direct optimized integrations with Amazon Bedrock and Bedrock AgentCore, plus 200+ other AWS services via SDK integrations.",
    whenToUse: "Coordinating a multi-step or multi-agent process with explicit state, Retry/Catch error handling, Parallel/Map fan-out, or human-in-the-loop approval gates (via a callback task token) that a single Lambda or agent framework shouldn't own alone.",
    whenNotToUse: "A simple single-step synchronous call - the state-machine overhead isn't justified.",
    limits: "Standard workflows cap at 2,000 executions/sec and 4,000 state transitions/sec, priced per state transition. Express workflows scale to 100,000 executions/sec but cap each execution at 5 minutes, priced by execution count/duration instead.",
    alternatives: "An agent framework's own orchestration (Strands/Agent Squad) when the multi-step logic is itself agentic reasoning rather than a deterministic workflow.",
    docsUrl: "https://docs.aws.amazon.com/step-functions/latest/dg/welcome.html",
  },
  {
    slug: "eventbridge", name: "Amazon EventBridge", category: "Integration",
    description: "A serverless event bus for event-driven architectures - ingests, filters, transforms, and routes events from AWS services, SaaS apps, and your own code to multiple targets via rules. Also includes EventBridge Pipes (point-to-point source-to-target delivery with enrichment) and EventBridge Scheduler (cron/rate or one-time invocations with retries).",
    whenToUse: "Decoupling 'something changed' from 'something should happen in response' - e.g. scheduling periodic Knowledge Base/vector-store sync jobs, triggering a rebuild-and-swap vector index pipeline, or fanning one event out to several targets.",
    whenNotToUse: "A single, tightly-coupled synchronous call where an event bus just adds indirection without a real decoupling benefit, or point-to-point delivery to one consumer (use SQS or a Pipe instead).",
    limits: "Rule evaluation and routing add a small amount of latency vs. a direct call; event buses fan out to many targets while Pipes are strictly one source to one target.",
    alternatives: "SQS when you need ordered/queued point-to-point delivery to a single consumer rather than pub/sub fan-out to many targets.",
    docsUrl: "https://docs.aws.amazon.com/eventbridge/latest/userguide/eb-what-is.html",
  },
  {
    slug: "sqs", name: "Amazon SQS", category: "Integration",
    description: "A secure, durable, managed message queue that decouples producers from consumers - messages are redundantly stored across multiple servers, locked during processing via a visibility timeout, and deleted by the consumer once handled. Backs SageMaker asynchronous inference endpoints and decouples a GenAI front end from slower downstream processing.",
    whenToUse: "The caller doesn't need an immediate synchronous response, or you need to buffer a bursty producer against a slower consumer (e.g. async inference results).",
    whenNotToUse: "Interactive, low-latency request/response flows where the user is waiting synchronously, or true publish/subscribe fan-out to many consumers (that's SNS).",
    limits: "Standard queues give at-least-once delivery (occasional duplicates/out-of-order); FIFO queues give exactly-once processing and strict ordering but lower throughput. Default message retention is 4 days (configurable 60 seconds-14 days); messages over 256 KB need to be offloaded to S3/DynamoDB with SQS holding a pointer.",
    alternatives: "Amazon SNS for pub/sub fan-out to multiple subscribers (often paired with SQS for durable delivery); EventBridge for richer event routing/filtering across many sources and targets.",
    docsUrl: "https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/welcome.html",
  },
  {
    slug: "aws-appsync", name: "AWS AppSync", category: "Integration",
    description: "A managed GraphQL (and Pub/Sub, via AppSync Events) API layer - lets clients query/combine multiple data sources from a single endpoint, merge several source GraphQL APIs into one, and publish real-time updates over WebSockets. Built-in auth (API keys, IAM, Cognito user pools, OIDC, Lambda authorizers), server-side caching, and WAF-protectable.",
    whenToUse: "The client needs to query/compose data from several backend sources flexibly (vector store metadata, an operational DB, etc.) rather than hitting fixed REST endpoints, or needs real-time subscription updates pushed to it.",
    whenNotToUse: "A simple, fixed set of endpoints with no need for client-driven field selection or real-time push - API Gateway + Lambda is simpler.",
    limits: "GraphQL schema design and resolver mapping (JavaScript/TypeScript or legacy VTL) adds upfront complexity vs. a plain REST endpoint; caching is billed separately from request/message volume.",
    alternatives: "API Gateway for simpler, fixed REST/HTTP integration needs without GraphQL's schema overhead.",
    docsUrl: "https://docs.aws.amazon.com/appsync/latest/devguide/what-is-appsync.html",
  },
];

// ---------------------------------------------------------------------------
// Architecture patterns
// ---------------------------------------------------------------------------
const PATTERNS = [
  {
    slug: "rag-ingestion-pipeline", name: "RAG Ingestion + Serving Pipeline",
    description: "S3 (raw docs) -> Glue/BDA (structure extraction) -> chunking strategy -> embedding model -> vector store -> Bedrock Knowledge Base -> Converse/RetrieveAndGenerate -> Guardrails -> response.",
    capacity: "Bound by vector store choice: OpenSearch OCUs/shard count, or S3 Vectors index count (10,000/bucket, 2B vectors/index).",
    costProfile: "Driven by storage class, embedding dimensionality, and whether a reranker model is used.",
    tradeoffs: "Latency vs. cost vs. hybrid-search richness — see the vector-store comparison in domain 2 docs.",
    useCases: "Any 'chat with your documents' or grounded-answer system over proprietary content.",
    flowSteps: [
      { label: "Raw documents", serviceSlug: "amazon-s3" },
      { label: "Structure extraction (Glue / BDA)", serviceSlug: "aws-glue" },
      { label: "Chunking strategy" },
      { label: "Embedding model" },
      { label: "Vector store", serviceSlug: "opensearch-serverless" },
      { label: "Bedrock Knowledge Base", serviceSlug: "bedrock-knowledge-bases" },
      { label: "Guardrails", serviceSlug: "bedrock-guardrails" },
      { label: "Response to user" },
    ],
  },
  {
    slug: "agentic-single-agent-tools", name: "Agentic Single-Agent + Tools",
    description: "Strands or Bedrock Agent + Action Groups (Lambda tools) + Knowledge Base ('agentic RAG') + Guardrails + AgentCore Memory.",
    capacity: "Bound by how many tools one agent can reliably choose between before accuracy degrades.",
    costProfile: "One model invocation per reasoning step plus per-tool-call Lambda costs.",
    tradeoffs: "Once an agent accumulates too many tools or conditionally complex logic, split into multi-agent instead of continuing to grow one agent.",
    useCases: "A single well-scoped assistant with a handful of clear tools (e.g., 'look up order status', 'check inventory').",
    flowSteps: [
      { label: "User request" },
      { label: "Agent (Strands / Bedrock Agent)", serviceSlug: "strands-agents" },
      { label: "Action Group tool call", serviceSlug: "aws-lambda" },
      { label: "Knowledge Base lookup (agentic RAG)", serviceSlug: "bedrock-knowledge-bases" },
      { label: "Guardrails", serviceSlug: "bedrock-guardrails" },
      { label: "AgentCore Memory", serviceSlug: "bedrock-agentcore" },
    ],
  },
  {
    slug: "multi-agent-orchestrator-worker", name: "Multi-Agent Orchestrator/Worker",
    description: "Router or orchestrator (Strands/Agent Squad/Step Functions) + parallel worker LLMs + synthesizer; AgentCore Gateway for external tool access at scale; AgentCore Policy for tool-call guardrails.",
    capacity: "Scales with number of concurrent worker agents and Gateway tool-call throughput.",
    costProfile: "N times the model invocations for N workers — only justified when decomposition reduces total work or meaningfully improves quality.",
    tradeoffs: "More moving parts to monitor/evaluate than a single agent; needed when one agent can't handle the tool/logic complexity.",
    useCases: "Complex, multi-step tasks like 'research and draft a report' or 'triage then resolve a support ticket across multiple systems'.",
    flowSteps: [
      { label: "Request" },
      { label: "Orchestrator (Strands / Agent Squad / Step Functions)", serviceSlug: "step-functions" },
      { label: "Worker agent", serviceSlug: "strands-agents" },
      { label: "Worker agent", serviceSlug: "agent-squad" },
      { label: "AgentCore Gateway (external tools)", serviceSlug: "bedrock-agentcore" },
      { label: "Synthesizer" },
    ],
  },
  {
    slug: "realtime-low-latency-inference", name: "Real-Time Low-Latency Inference",
    description: "Provisioned Throughput or latency-optimized Converse calls + semantic/prompt caching + CloudFront edge caching + cross-region inference profile.",
    capacity: "Determined by Provisioned Throughput Model Units purchased.",
    costProfile: "Rises with Provisioned Throughput commitment level; caching reduces effective call volume.",
    tradeoffs: "PT suits sustained, predictable high volume; on-demand + caching suits bursty traffic. PT and cross-region inference are mutually exclusive.",
    useCases: "Customer-facing chat with strict latency SLAs.",
    flowSteps: [
      { label: "User request" },
      { label: "CloudFront edge cache", serviceSlug: "amazon-cloudfront" },
      { label: "Semantic / prompt cache" },
      { label: "Provisioned Throughput", serviceSlug: "bedrock-provisioned-throughput" },
      { label: "Cross-Region Inference", serviceSlug: "bedrock-cross-region-inference" },
      { label: "Response" },
    ],
  },
  {
    slug: "batch-offline-processing", name: "Batch/Offline Bulk Processing",
    description: "Bedrock Batch Inference: prompts submitted via S3, responses retrieved via S3.",
    capacity: "Bound by S3 throughput and Bedrock batch quotas, not real-time request limits.",
    costProfile: "Cheapest per-token option available when responses aren't needed immediately.",
    tradeoffs: "Zero interactivity — wrong choice the moment a human is waiting synchronously.",
    useCases: "Nightly document summarization, bulk classification, large-scale content generation.",
    flowSteps: [
      { label: "Prompts batch file", serviceSlug: "amazon-s3" },
      { label: "Bedrock Batch Inference", serviceSlug: "bedrock-batch-inference" },
      { label: "Responses batch file", serviceSlug: "amazon-s3" },
    ],
  },
  {
    slug: "edge-iot-inference", name: "Edge/IoT Inference",
    description: "SageMaker Neo-compiled model -> IoT Greengrass (true edge) or a Neo HTTPS endpoint on a matched instance family.",
    capacity: "Bound by the edge device's own compute, not cloud capacity.",
    costProfile: "One-time compilation cost, then inference runs on owned/cheap edge hardware instead of per-call cloud billing.",
    tradeoffs: "Necessary for offline/low-connectivity/ultra-low-latency-at-the-edge requirements; overkill otherwise.",
    useCases: "Factory floor defect detection, offline voice assistants, vehicle-embedded inference.",
    flowSteps: [
      { label: "Train / compile model", serviceSlug: "sagemaker-neo" },
      { label: "Edge device (IoT Greengrass)", serviceSlug: "iot-greengrass" },
      { label: "Inference at the edge" },
    ],
  },
  {
    slug: "compliance-enterprise-assistant", name: "Compliance-Sensitive Enterprise Assistant",
    description: "Amazon Q Business + IAM Identity Center (permission-aware answers) + Admin Controls (topic/word guardrails) + data connectors.",
    capacity: "Bound by Q Business connector throughput and index size.",
    costProfile: "Per-user Q Business licensing vs. engineering cost of building custom RAG + authorization.",
    tradeoffs: "Avoids hand-building RAG + authz, but unavailable in AWS GovCloud (classic QuickSight BI only, no AI features).",
    useCases: "Internal HR/IT/policy assistant that must respect existing document permissions.",
    flowSteps: [
      { label: "Employee query" },
      { label: "Amazon Q Business", serviceSlug: "amazon-q-business" },
      { label: "IAM Identity Center (permissions)", serviceSlug: "iam-identity-center" },
      { label: "Admin Controls / guardrails" },
      { label: "Connected data sources" },
      { label: "Permission-aware answer" },
    ],
  },
  {
    slug: "model-customization-pipeline", name: "Model Customization Pipeline",
    description: "SageMaker training/fine-tuning (or LoRA) -> Model Registry (approval gate) -> Bedrock Custom Model Import for serverless serving -> Provisioned Throughput (required) -> Model Monitor + Clarify for drift/bias.",
    capacity: "Bound by Provisioned Throughput Model Units purchased for the customized model.",
    costProfile: "Training cost (one-time or periodic) plus mandatory Provisioned Throughput for serving.",
    tradeoffs: "Only worth it when persona/style/proprietary-knowledge needs truly require fine-tuning over RAG.",
    useCases: "A brand-voice chatbot, or a model specialized for a narrow proprietary classification task.",
    flowSteps: [
      { label: "Training data" },
      { label: "SageMaker training / fine-tuning", serviceSlug: "sagemaker" },
      { label: "Model Registry (approval gate)" },
      { label: "Bedrock Custom Model Import" },
      { label: "Provisioned Throughput (required)", serviceSlug: "bedrock-provisioned-throughput" },
      { label: "Model Monitor + Clarify", serviceSlug: "sagemaker-model-monitor" },
    ],
  },
  {
    slug: "cost-optimized-tiered-routing", name: "Cost-Optimized Tiered Routing",
    description: "Intelligent Prompt Routing / a router agent scoring query complexity -> small/medium/large model tiers -> token-efficiency techniques layered on top.",
    capacity: "Scales independently per tier based on traffic mix.",
    costProfile: "Biggest cost lever for mixed-complexity workloads where most queries don't need the flagship model.",
    tradeoffs: "Routing adds a small amount of latency/complexity but typically pays for itself quickly at scale.",
    useCases: "Customer support triage, general-purpose chat apps with a long tail of simple queries.",
    flowSteps: [
      { label: "Incoming query" },
      { label: "Router (Intelligent Prompt Routing)" },
      { label: "Small model tier" },
      { label: "Medium model tier" },
      { label: "Large model tier" },
      { label: "Token-efficiency techniques" },
    ],
  },
  {
    slug: "governed-multitenant-data-platform", name: "Governed Multi-Tenant Data Platform",
    description: "Lake Formation (row/column/cell-level Data Filters) + Glue Data Catalog + CloudTrail audit + KMS customer-managed keys.",
    capacity: "Bound by Glue/Athena/Redshift throughput, not Lake Formation itself (which is free).",
    costProfile: "Pay only for underlying services used; governance itself adds no direct cost.",
    tradeoffs: "Essential whenever multiple teams or regulatory boundaries require data isolation beneath a shared GenAI layer.",
    useCases: "A shared RAG platform serving multiple business units or customers with strict data-isolation requirements.",
    flowSteps: [
      { label: "Multi-tenant data" },
      { label: "Glue Data Catalog", serviceSlug: "aws-glue" },
      { label: "Lake Formation (Data Filters)", serviceSlug: "aws-lake-formation" },
      { label: "CloudTrail audit" },
      { label: "KMS customer-managed keys", serviceSlug: "aws-kms" },
    ],
  },
];

async function main() {
  console.log("Seeding domains...");
  const domainMap = new Map<string, string>();
  for (const d of DOMAINS) {
    const domainFields = { slug: d.slug, name: d.name, description: d.description, order: d.order };
    const rec = await prisma.domain.upsert({
      where: { slug: d.slug },
      update: domainFields,
      create: domainFields,
    });
    domainMap.set(d.slug, rec.id);
  }

  console.log("Seeding reading progress...");
  await prisma.readingProgress.upsert({
    where: { id: "singleton" },
    update: {},
    create: { id: "singleton", pagesRead: 0, totalPages: 682 },
  });

  console.log("Seeding tags...");
  for (const t of TAGS) {
    await prisma.tag.upsert({ where: { slug: t.slug }, update: t, create: t });
  }

  console.log("Seeding services...");
  for (const s of SERVICES) {
    await prisma.service.upsert({ where: { slug: s.slug }, update: s, create: s });
  }

  console.log("Seeding patterns...");
  for (const p of PATTERNS) {
    const { flowSteps, ...rest } = p;
    const data = { ...rest, flowStepsJson: JSON.stringify(flowSteps ?? []) };
    await prisma.pattern.upsert({ where: { slug: p.slug }, update: data, create: data });
  }

  console.log("Seeding scenarios...");
  const { SCENARIOS: BASE_SCENARIOS } = await import("./seed-data/scenarios");
  const batchModules = await Promise.all(
    ["scenarios-batch-1", "scenarios-batch-2", "scenarios-batch-3", "scenarios-batch-4"].map((name) =>
      import(`./seed-data/${name}`).then((m) => m.SCENARIOS as typeof BASE_SCENARIOS).catch(() => [])
    )
  );
  const SCENARIOS = [...BASE_SCENARIOS, ...batchModules.flat()];

  // Spread each domain's scenarios across that domain's page range (its start
  // page up to the next domain's start page), so unlocking feels gradual
  // rather than jumping 3-5 scenarios free every time a new domain begins.
  const sortedDomains = [...DOMAINS].sort((a, b) => a.order - b.order);
  const domainsBySlug = new Map(sortedDomains.map((d, i) => [
    d.slug,
    { page: d.page, nextPage: sortedDomains[i + 1]?.page ?? 520 },
  ]));
  const scenariosByDomain = new Map<string, number>();
  for (const sc of SCENARIOS) {
    scenariosByDomain.set(sc.domainSlug, (scenariosByDomain.get(sc.domainSlug) ?? 0) + 1);
  }
  const seenIndexByDomain = new Map<string, number>();

  for (const sc of SCENARIOS) {
    const domainId = domainMap.get(sc.domainSlug);
    if (!domainId) throw new Error(`Unknown domain slug: ${sc.domainSlug}`);

    const range = domainsBySlug.get(sc.domainSlug)!;
    const total = scenariosByDomain.get(sc.domainSlug)!;
    const index = seenIndexByDomain.get(sc.domainSlug) ?? 0;
    seenIndexByDomain.set(sc.domainSlug, index + 1);
    const pageRequired = Math.round(range.page + (index * (range.nextPage - range.page)) / total);

    await withBusyRetry(() => prisma.scenario.upsert({
      where: { slug: sc.slug },
      // Refresh the prompt text too, so re-seeding picks up wording edits.
      // Options/rubrics are only written on create.
      update: {
        pageRequired,
        title: sc.title,
        situation: sc.situation,
        constraints: sc.constraints,
        question: sc.question,
      },
      create: {
        slug: sc.slug,
        title: sc.title,
        type: sc.type,
        difficulty: sc.difficulty,
        domainId,
        pageRequired,
        situation: sc.situation,
        constraints: sc.constraints,
        question: sc.question,
        referenceSolution: sc.referenceSolution,
        rubricNotes: sc.rubricNotes,
        // Tags are a free-growing vocabulary: create any that don't exist yet
        // (sc.tags are already kebab-case slugs; derive a display name from
        // the slug for any brand-new tag). Services/patterns stay a strict
        // connect to the fixed catalog above.
        tags: {
          connectOrCreate: sc.tags.map((slug) => ({
            where: { slug },
            create: { slug, name: slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) },
          })),
        },
        services: { connect: sc.services.map((slug) => ({ slug })) },
        patterns: { connect: sc.patterns.map((slug) => ({ slug })) },
        options: {
          create: sc.options.map((o, idx) => ({
            label: o.label,
            text: o.text,
            isCorrect: o.isCorrect,
            rubric: o.rubric,
            order: idx,
          })),
        },
      },
    }));
  }

  console.log(`Seeded ${DOMAINS.length} domains, ${TAGS.length} tags, ${SERVICES.length} services, ${PATTERNS.length} patterns, ${SCENARIOS.length} scenarios.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

export type { ScenarioType, Difficulty };
