export type ScenarioType = "OPTIMIZE" | "AGENTIC_DESIGN" | "ARCHITECTURE";
export type Difficulty = "EASY" | "MEDIUM" | "HARD";

export interface ScenarioOptionRaw {
  label: string;
  text: string;
  isCorrect: boolean;
  rubric: string;
}

export interface ScenarioRaw {
  slug: string;
  title: string;
  type: ScenarioType;
  difficulty: Difficulty;
  domainSlug: string;
  situation: string;
  constraints: string;
  question: string;
  referenceSolution: string;
  rubricNotes: string;
  tags: string[];
  services: string[];
  patterns: string[];
  options: ScenarioOptionRaw[];
}

export const SCENARIOS: ScenarioRaw[] = [
  // ---------------------------------------------------------------------
  // Domain 1: Generative AI Fundamentals and Bedrock
  // ---------------------------------------------------------------------
  {
    slug: "chunking-strategy-legal-contracts",
    title: "Chunking strategy for a legal contract RAG system",
    type: "ARCHITECTURE",
    difficulty: "MEDIUM",
    domainSlug: "fundamentals-bedrock",
    situation:
      "A legal team wants to 'chat with' a library of 50,000 signed contracts stored in S3 via a Bedrock Knowledge Base. Lawyers ask questions like 'what's the termination clause in the Acme MSA?' and need both a precise clause-level answer and enough surrounding context to understand it in context (e.g., which section/exhibit it's part of).",
    constraints:
      "- Traffic: ~200 queries/day, not latency-critical (a few seconds is fine)\n- Budget: moderate; avoid paying for FM-based chunking if a cheaper option is 'good enough'\n- Must preserve enough surrounding context to avoid a clause being misread out of context\n- Documents vary in length from 2 pages to 80 pages",
    question:
      "Which chunking strategy should the Knowledge Base use, and why?",
    referenceSolution:
      "Use hierarchical chunking: small child chunks (e.g., clause/paragraph-level) are what get embedded and matched against the query for precision, but when a child chunk is retrieved, the system expands to its parent chunk (e.g., the whole section or exhibit) before passing context to the model. This directly solves the stated problem: lawyers need precise matching (favors small chunks) AND surrounding context to avoid misreading a clause (favors large chunks) - hierarchical chunking gives both without the ongoing per-query cost of semantic (FM-based) chunking. Fixed-size chunking with a reasonable overlap is a fallback if hierarchical isn't available, but it doesn't explicitly solve the 'need surrounding context' requirement as cleanly - you'd have to tune chunk size as a compromise between precision and context, whereas hierarchical lets you have both independently.",
    rubricNotes:
      "Correctness: must recommend hierarchical chunking (or justify fixed-size with overlap as an explicit second-best with clear reasoning about why hierarchical wasn't chosen). Flag answers that recommend semantic chunking - it's technically plausible but introduces a recurring FM billing cost for a non-latency-critical, low-volume (200/day) workload where that cost isn't justified by the requirements. Cost: should note semantic chunking's FM cost vs. the near-free fixed/hierarchical options. Reliability: should mention the default fixed-size behavior (300 tokens/chunk) as the baseline being improved upon.",
    tags: ["rag", "vector-stores"],
    services: ["bedrock-knowledge-bases"],
    patterns: ["rag-ingestion-pipeline"],
    options: [
      {
        label: "A",
        text: "Hierarchical chunking: small child chunks for precise matching, with retrieval expanding to the parent chunk for surrounding context.",
        isCorrect: true,
        rubric:
          "Correct. Directly satisfies both the precision requirement (small child chunks) and the context requirement (parent expansion) without an ongoing FM billing cost per ingestion run.",
      },
      {
        label: "B",
        text: "Semantic chunking with a high breakpoint percentile threshold so each clause becomes its own semantically coherent chunk.",
        isCorrect: false,
        rubric:
          "Plausible-sounding but wrong: semantic chunking bills the underlying FM on every (re)ingestion, which is an unjustified recurring cost for a 200-query/day, non-latency-critical workload - and it still doesn't explicitly solve the 'surrounding context' need the way hierarchical chunking's parent-expansion does.",
      },
      {
        label: "C",
        text: "No chunking - treat each full contract document as a single chunk so nothing is ever taken out of context.",
        isCorrect: false,
        rubric:
          "Wrong: 80-page contracts would badly exceed useful embedding/context granularity, destroying retrieval precision - lawyers would never get a clause-level match, only 'somewhere in this 80-page document.'",
      },
      {
        label: "D",
        text: "Fixed-size chunking with the default 300 tokens per chunk and no overlap.",
        isCorrect: false,
        rubric:
          "Wrong: zero overlap risks splitting a clause across two chunks with no shared context, which is exactly the 'misread out of context' failure mode the legal team is worried about. An overlap percentage would at least partially mitigate this, but hierarchical chunking is still the better answer.",
      },
    ],
  },
  {
    slug: "fine-tune-vs-rag-support-bot",
    title: "Fine-tune or RAG for a policy-driven support bot?",
    type: "ARCHITECTURE",
    difficulty: "EASY",
    domainSlug: "fundamentals-bedrock",
    situation:
      "A SaaS company wants a chatbot that answers customer questions based on their internal support policy documents (refund policy, SLA terms, escalation procedures). These documents are revised roughly every 2-3 weeks by the policy team.",
    constraints:
      "- Policy documents change every 2-3 weeks\n- Small team, wants to minimize ongoing ML/ops overhead\n- Needs answers traceable back to the specific policy that justified them (for support agent QA review)\n- Budget-conscious startup",
    question:
      "Should this system be built primarily with fine-tuning or with RAG, and why?",
    referenceSolution:
      "RAG is the right primary approach. The policy documents change every 2-3 weeks, and RAG lets the team update answers simply by updating documents in the Knowledge Base's data source (S3) and re-syncing - no retraining required. Fine-tuning would require a new training run (and likely re-provisioning Provisioned Throughput, which fine-tuned models require) every time policy changes, which is both expensive and operationally heavy for a small team. RAG also naturally supports the 'traceable to source policy' requirement via citations/retrieved-context, which a fine-tuned model's parametric knowledge cannot provide. Fine-tuning would only make sense here if the goal were a consistent tone/persona rather than fresh factual grounding - which isn't the stated requirement.",
    rubricNotes:
      "Correctness: must choose RAG and justify it specifically via the update-frequency and traceability requirements, not just generic 'RAG is usually better.' Cost: should note that fine-tuned models require Provisioned Throughput (recurring cost) in addition to retraining cost. Reliability: should mention citation/traceability as a natural RAG property fine-tuning lacks.",
    tags: ["rag", "fine-tuning"],
    services: ["bedrock-knowledge-bases"],
    patterns: ["rag-ingestion-pipeline"],
    options: [
      {
        label: "A",
        text: "RAG over the policy documents in a Bedrock Knowledge Base, updated by re-syncing S3 whenever policy changes.",
        isCorrect: true,
        rubric:
          "Correct: matches the update cadence (re-sync vs. retrain), gives traceability via retrieved context/citations, and avoids the Provisioned Throughput requirement that comes with a fine-tuned model.",
      },
      {
        label: "B",
        text: "Fine-tune a Bedrock Titan custom model on the current policy documents, and retrain every time policy changes.",
        isCorrect: false,
        rubric:
          "Wrong: retraining every 2-3 weeks is expensive and ops-heavy for a small team, and the resulting customized model requires Provisioned Throughput to serve, adding ongoing cost beyond what RAG needs.",
      },
      {
        label: "C",
        text: "Fine-tune once on historical policy documents and rely on the model's general reasoning to extrapolate future policy changes.",
        isCorrect: false,
        rubric:
          "Wrong: a model cannot 'extrapolate' policy changes it was never trained or shown - this would produce confidently wrong (hallucinated) answers about current policy, the opposite of what a support bot needs.",
      },
      {
        label: "D",
        text: "Combine full fine-tuning with RAG from day one so both stay in sync automatically.",
        isCorrect: false,
        rubric:
          "Wrong: this doubles complexity and cost (retraining cadence AND a KB pipeline) without a stated requirement that justifies the fine-tuning half - the team specifically wants to minimize ops overhead.",
      },
    ],
  },
  {
    slug: "vector-store-choice-chat-memory",
    title: "Vector store for an agent that needs chat-history recall",
    type: "ARCHITECTURE",
    difficulty: "MEDIUM",
    domainSlug: "fundamentals-bedrock",
    situation:
      "A small team is building a customer-facing support agent. It already stores conversation turns (session history) in DynamoDB. They now want the agent to recall semantically similar past conversations (not just the current session) when answering - e.g., 'this looks like a question we've seen before, here's how it was resolved.'",
    constraints:
      "- Already using DynamoDB for session/chat-history storage\n- Small team, wants to avoid standing up and operating a brand-new database\n- Query volume: a few thousand lookups/day, not massive scale\n- Wants low operational overhead over raw query performance",
    question:
      "What's the lowest-overhead way to add semantic recall across past conversations?",
    referenceSolution:
      "Use DynamoDB's native vector indexes with the SearchVectors API, since the operational chat-history data already lives in DynamoDB. This avoids standing up a separate vector database or building a sync pipeline between DynamoDB and, say, OpenSearch - embeddings for past conversation summaries can be stored directly alongside the existing session data, with up to 5 vector indexes per table. The trade-offs to flag: it's on-demand-capacity-mode only, read-only via SearchVectors (so it can't be combined with Query/Scan/PartiQL/DAX on that same index), and it's approximate (ANN) with a 16MB response cap and no pagination - all acceptable given the stated 'a few thousand lookups/day' scale and the team's stated preference for low ops overhead over raw performance. If the team later needs hybrid/full-text search or exact k-NN at larger scale, OpenSearch would become the better choice - but that's not today's requirement.",
    rubricNotes:
      "Correctness: must recommend DynamoDB vector indexes specifically because the operational data already lives there, not just 'any vector DB would work.' Should flag the real limitations (on-demand-only, read-only via SearchVectors, no DAX/Query/Scan on that index) as acceptable trade-offs given the stated scale and ops-overhead preference. A reasonable alternate answer is OpenSearch Serverless with a zero-ETL pipeline from DynamoDB, but it should be explicitly justified as adding operational complexity the team said they want to avoid.",
    tags: ["vector-stores", "agent-memory", "dynamodb-capacity"],
    services: ["dynamodb-vector-indexes", "dynamodb"],
    patterns: ["agentic-single-agent-tools"],
    options: [
      {
        label: "A",
        text: "Add DynamoDB vector indexes (SearchVectors API) on the existing chat-history table, storing conversation-summary embeddings alongside the session data.",
        isCorrect: true,
        rubric:
          "Correct: reuses the existing table, needs no new database or sync pipeline, and fits the stated scale and low-ops preference - the exact use case DynamoDB vector indexes are designed for.",
      },
      {
        label: "B",
        text: "Stand up OpenSearch Serverless purely for this feature and build a custom Lambda pipeline to copy conversation data into it.",
        isCorrect: false,
        rubric:
          "Technically workable but violates the stated preference for low operational overhead - this adds a whole new managed service, OCU billing, and a custom sync pipeline for a few-thousand-lookups/day workload that doesn't need OpenSearch's extra power.",
      },
      {
        label: "C",
        text: "Use S3 Vectors to store the embeddings since it's the cheapest vector storage option available.",
        isCorrect: false,
        rubric:
          "Wrong for this use case: S3 Vectors has 100ms-1s latency and is meant for massive, infrequently-queried sets - it also means building a separate store and sync pipeline away from where the operational data already lives, which doesn't match the low-overhead goal.",
      },
      {
        label: "D",
        text: "Keep using plain DynamoDB Query/Scan with keyword matching on conversation text instead of embeddings.",
        isCorrect: false,
        rubric:
          "Wrong: keyword matching cannot find semantically similar past conversations phrased differently - that's precisely the capability gap the team is trying to close by asking for semantic recall.",
      },
    ],
  },
  {
    slug: "guardrails-automated-reasoning-mortgage",
    title: "Preventing hallucinated mortgage eligibility answers",
    type: "ARCHITECTURE",
    difficulty: "HARD",
    domainSlug: "fundamentals-bedrock",
    situation:
      "A bank is building a GenAI assistant that tells loan officers whether an applicant is eligible for a specific mortgage product, based on a 40-page underwriting policy document with nested conditional rules (income thresholds, employment history, debt-to-income ratios, exceptions for specific applicant categories). Loan officers have reported that a RAG-only prototype sometimes gives confident but logically inconsistent eligibility answers.",
    constraints:
      "- Underwriting policy is a well-organized, if complex, PDF with clear conditional logic\n- Regulatory requirement: eligibility determinations must be consistent and explainable\n- RAG-only prototype has shown hallucination/logical-inconsistency failures\n- Policy changes a few times per year (not frequently)",
    question:
      "What should be added to the architecture to fix the logical-inconsistency problem, and why is RAG alone insufficient here?",
    referenceSolution:
      "Add Bedrock Guardrails' Automated Reasoning checks on top of the existing RAG setup. Automated Reasoning checks are specifically designed for enforcing complex policies with conditional logic (the course's own example is mortgage approval) - you provide the 40-page policy as a clear, well-organized PDF, call CreateAutomatedReasoningPolicy, and Bedrock derives structured rules/logic that can be evaluated deterministically rather than left to the model's free-text reasoning. RAG alone is insufficient here because it only retrieves relevant policy text and hands it to the model to reason over in natural language - the model can still misapply nested conditional logic (e.g., mishandle an exception clause), which is exactly the 'confident but logically inconsistent' failure mode reported. The regulatory requirement for consistent, explainable determinations also favors a rules-derived check over a purely generative one. Recommended rollout: start with the simpler top-level rules and increase policy complexity gradually, as recommended for Automated Reasoning checks generally.",
    rubricNotes:
      "Correctness: must specifically name Automated Reasoning checks (not just 'better prompting' or 'more guardrails' generically) and explain why plain RAG/generative reasoning over retrieved text fails for nested conditional logic. Reliability: should mention the recommendation to start simple and increase complexity gradually. Compliance: should connect the regulatory 'explainable and consistent' requirement to the deterministic, rules-derived nature of Automated Reasoning checks vs. free-text generation.",
    tags: ["guardrails", "responsible-ai", "compliance-governance"],
    services: ["bedrock-guardrails", "bedrock-knowledge-bases"],
    patterns: ["rag-ingestion-pipeline"],
    options: [
      {
        label: "A",
        text: "Add Bedrock Guardrails' Automated Reasoning checks, deriving structured rules from the underwriting policy PDF via CreateAutomatedReasoningPolicy.",
        isCorrect: true,
        rubric:
          "Correct: this is the purpose-built feature for enforcing complex conditional policy logic deterministically and catching hallucinations in exactly this kind of scenario (the course cites mortgage approval as the canonical example).",
      },
      {
        label: "B",
        text: "Switch from RAG to fine-tuning the model directly on historical eligibility decisions.",
        isCorrect: false,
        rubric:
          "Wrong: fine-tuning on past decisions doesn't guarantee correct application of current conditional policy logic, and it reintroduces the 'policy changes a few times a year' update-cost problem RAG was chosen to avoid - it also doesn't give the regulator-friendly explainability the bank needs.",
      },
      {
        label: "C",
        text: "Add a standard content-filtering guardrail (profanity/topic filters) in front of the existing RAG pipeline.",
        isCorrect: false,
        rubric:
          "Wrong: standard content filters address inappropriate language/topics, not logical consistency of conditional policy application - they don't touch the actual failure mode described.",
      },
      {
        label: "D",
        text: "Increase the number of retrieved chunks per query so the model sees more of the policy document at once.",
        isCorrect: false,
        rubric:
          "Wrong: more context doesn't fix logical reasoning errors over conditional rules, and it increases token cost/latency while only incidentally (and unreliably) improving accuracy - it doesn't address the root cause.",
      },
    ],
  },
  {
    slug: "multimodal-bda-intake-forms",
    title: "Extracting structured data from scanned intake forms",
    type: "ARCHITECTURE",
    difficulty: "MEDIUM",
    domainSlug: "fundamentals-bedrock",
    situation:
      "A clinic receives scanned intake forms (PDFs and JPEGs, typed and handwritten) and must extract patient name, DOB, insurance ID, and allergies into structured EHR records, validating the insurance ID format. The ops team is small and doesn't want to build a custom OCR/ML pipeline.",
    constraints: "",
    question:
      "Which AWS service should do the extraction, and how should the field and validation requirements be configured?",
    referenceSolution:
      "Use Amazon Bedrock Data Automation (BDA) with a custom Blueprint defining the exact fields needed (patient name, DOB, insurance ID, allergies list) as basic/custom fields, including a validation rule on the insurance ID field to check it matches the expected format. BDA's document processing accepts PDF/JPEG/PNG/TIFF/DOCX directly and can produce JSON output at the needed granularity. A custom Blueprint (rather than relying on 'standard output' guessing) is required because the clinic needs specific named fields, not just a generic text/JSON dump - Blueprints explicitly support field-level extraction, normalization, and validation (checking size/format/range). Processing is kicked off via InvokeDataAutomationAsync against a Project bundling this blueprint. This avoids building a custom OCR + NER + validation pipeline from scratch, which a small ops team shouldn't take on when a managed service does it directly.",
    rubricNotes:
      "Correctness: must name Bedrock Data Automation specifically (not Textract alone, not a generic 'OCR + Comprehend' pipeline) and must mention using a custom Blueprint for field-level extraction + validation (standard output alone isn't sufficient since specific named fields are required). Should mention InvokeDataAutomationAsync and Projects. Reliability: should note this avoids building custom infrastructure, matching the small-team constraint.",
    tags: ["rag", "data-pipeline"],
    services: ["aws-glue", "amazon-comprehend"],
    patterns: ["rag-ingestion-pipeline"],
    options: [
      {
        label: "A",
        text: "Bedrock Data Automation with a custom Blueprint defining the required fields and a validation rule on the insurance ID field.",
        isCorrect: true,
        rubric:
          "Correct: BDA is purpose-built for exactly this (multi-modal document field extraction with validation), and a custom Blueprint is required because specific named fields - not generic OCR text - are needed.",
      },
      {
        label: "B",
        text: "Run Amazon Textract for OCR, then write custom regex logic to find and validate each named field.",
        isCorrect: false,
        rubric:
          "Workable but not the best fit given the stated constraint: this requires the small ops team to build and maintain custom field-location and validation logic themselves, which is exactly the 'avoid building custom pipelines' requirement BDA's Blueprint feature exists to remove.",
      },
      {
        label: "C",
        text: "Use BDA's standard output mode without a custom Blueprint, since it will automatically guess the right fields.",
        isCorrect: false,
        rubric:
          "Wrong: standard output just guesses a reasonable general format (e.g., generic JSON/transcript) - it does not guarantee the specific named fields and format validation the clinic explicitly needs. That requires a custom Blueprint.",
      },
      {
        label: "D",
        text: "Fine-tune a Bedrock multimodal embedding model on sample intake forms to extract the fields.",
        isCorrect: false,
        rubric:
          "Wrong tool: multimodal embeddings are for similarity search/retrieval across media types, not structured field extraction and validation - that's what BDA Blueprints are for.",
      },
    ],
  },

  // ---------------------------------------------------------------------
  // Domain 2: Managing Data for Generative AI
  // ---------------------------------------------------------------------
  {
    slug: "vector-store-massive-archive",
    title: "Cost-optimizing a huge, rarely-queried embedding archive",
    type: "OPTIMIZE",
    difficulty: "HARD",
    domainSlug: "managing-data",
    situation:
      "A media company has embedded 500 million historical article paragraphs for an internal research tool. Only about 2% of this archive is queried in a typical month (recent/popular articles); the rest is queried only occasionally for deep research. The current setup uses a large provisioned OpenSearch cluster sized for the full 500M vectors, and the team wants to cut costs significantly.",
    constraints:
      "- 500M vectors total, only ~2% queried regularly\n- Currently on a large provisioned OpenSearch cluster (expensive, sized for full volume)\n- Still need reasonably fast search for the frequently-queried 2%\n- Must not meaningfully degrade the experience for the actively-used subset",
    question:
      "How should the architecture change to cut costs while keeping the actively-used subset fast?",
    referenceSolution:
      "Adopt a tiered strategy: move the bulk of the rarely-queried 98% of vectors to Amazon S3 Vectors (up to ~90% cheaper, appropriate for exactly this 'massive, infrequently-queried' profile), and keep the actively-used, frequently-queried ~2% in OpenSearch (sized much smaller now) for fast hybrid/low-latency search. AWS explicitly supports this as a 'tiered search strategy' with S3 Vectors' OpenSearch connectivity. The important nuance: this connectivity COPIES data from S3 Vectors into OpenSearch, so the team must be deliberate about which subset actually lives in OpenSearch (the hot 2%) rather than mirroring everything into both stores, or they'll end up paying for both at full scale and defeat the purpose of the optimization. A wrong (but plausible-sounding) answer would be moving everything to S3 Vectors uniformly - that would hurt the actively-queried subset's latency (S3 Vectors is 100ms-1s, not comparable to a tuned OpenSearch index).",
    rubricNotes:
      "Correctness: must recommend a tiered/hybrid split (S3 Vectors for the cold 98%, right-sized OpenSearch for the hot 2%), not a uniform move to either store alone. Cost: should quantify the S3 Vectors savings (~90% cheaper) and note the OpenSearch cluster can now be sized much smaller. Reliability: must flag the 'bridging copies data, don't mirror everything' trap - a design that keeps the full 500M in both stores has failed to actually reduce cost.",
    tags: ["vector-stores", "cost-optimization", "s3-storage"],
    services: ["s3-vectors", "opensearch-managed", "opensearch-serverless"],
    patterns: ["rag-ingestion-pipeline"],
    options: [
      {
        label: "A",
        text: "Move the ~98% rarely-queried vectors to S3 Vectors, keep a much smaller, right-sized OpenSearch index for just the actively-queried ~2%.",
        isCorrect: true,
        rubric:
          "Correct: matches AWS's own recommended tiered search strategy - cheap bulk storage for the cold data, fast dedicated search for the hot subset, without paying full-scale OpenSearch costs for data that's rarely touched.",
      },
      {
        label: "B",
        text: "Move all 500M vectors uniformly to S3 Vectors and drop OpenSearch entirely to maximize savings.",
        isCorrect: false,
        rubric:
          "Wrong: this would push the actively-queried 2% onto S3 Vectors' 100ms-1s latency profile too, degrading the experience for the subset the team explicitly said must not degrade.",
      },
      {
        label: "C",
        text: "Keep all 500M vectors in OpenSearch but switch from managed/provisioned to OpenSearch Serverless to save cost.",
        isCorrect: false,
        rubric:
          "Wrong framing: Serverless OCU billing still scales with index size/query load across the full 500M vectors - it doesn't exploit the fact that 98% of the data is barely used, so it leaves most of the achievable savings on the table.",
      },
      {
        label: "D",
        text: "Replicate all 500M vectors into both OpenSearch and S3 Vectors so queries can be served from whichever is faster at the time.",
        isCorrect: false,
        rubric:
          "Wrong: S3 Vectors' OpenSearch connectivity copies (exports) data, so mirroring everything into both stores means paying for both at full scale - the opposite of a cost optimization.",
      },
    ],
  },
  {
    slug: "dynamodb-capacity-calc",
    title: "Sizing DynamoDB write capacity for an ingestion pipeline",
    type: "OPTIMIZE",
    difficulty: "MEDIUM",
    domainSlug: "managing-data",
    situation:
      "A pipeline writes 15 items per second to a provisioned-capacity DynamoDB table, each item about 3.5 KB.",
    constraints: "",
    question:
      "How many WCUs should be provisioned for steady state, and how is the number derived?",
    referenceSolution:
      "60 WCUs. One WCU covers one write/second for an item up to 1 KB; larger items consume proportionally more WCUs, rounded up to the next whole KB. A 3.5 KB item rounds up to 4 KB, which consumes 4 WCUs per write (4 KB / 1 KB = 4). At 15 writes/second, that's 15 * 4 = 60 WCUs. Provisioning less than 60 WCUs risks ProvisionedThroughputExceededException once burst capacity is exhausted; provisioning meaningfully more than 60 is paying for unused capacity. (If traffic were bursty/unpredictable rather than steady, on-demand mode - at roughly 2.5x the per-request cost of correctly-sized provisioned capacity - would be the better trade-off, but that's not what's described here.)",
    rubricNotes:
      "Correctness: the numeric answer must be 60 WCUs with the rounding step shown explicitly (3.5 KB rounds up to 4 KB, not left at 3.5 or rounded down). Cost: should note that over-provisioning wastes money and under-provisioning causes throttling exceptions. A good answer may also mention that steady, predictable load like this is exactly when provisioned (vs. on-demand) capacity makes the most economic sense.",
    tags: ["dynamodb-capacity", "cost-optimization"],
    services: ["dynamodb"],
    patterns: [],
    options: [
      {
        label: "A",
        text: "60 WCUs - 15 writes/sec times 4 WCUs/item (3.5 KB rounds up to 4 KB, i.e. 4 WCUs per item).",
        isCorrect: true,
        rubric:
          "Correct: applies the WCU rounding rule properly (round up to the next whole KB) before multiplying by the write rate.",
      },
      {
        label: "B",
        text: "52.5 WCUs - 15 writes/sec times 3.5 WCUs/item, using the exact item size without rounding.",
        isCorrect: false,
        rubric:
          "Wrong: WCU billing always rounds item size up to the next whole KB boundary before computing capacity - 3.5 KB must become 4 KB, not be used as a fractional 3.5.",
      },
      {
        label: "C",
        text: "15 WCUs - one WCU per write per second regardless of item size, since the item is still under 4KB.",
        isCorrect: false,
        rubric:
          "Wrong: one WCU only covers up to 1 KB per write; a 3.5 KB item (rounded to 4 KB) needs 4 WCUs per write, not 1 - this answer ignores the item-size multiplier entirely.",
      },
      {
        label: "D",
        text: "120 WCUs, doubling the calculated value as a general safety margin.",
        isCorrect: false,
        rubric:
          "Wrong: this isn't derived from the stated numbers at all, and arbitrarily doubling provisioned capacity for steady, known traffic is needless over-spend - burst capacity and monitoring/alarms are the correct way to handle real variability, not blanket doubling.",
      },
    ],
  },
  {
    slug: "s3-lifecycle-thumbnails",
    title: "S3 storage-class lifecycle for source images and thumbnails",
    type: "OPTIMIZE",
    difficulty: "MEDIUM",
    domainSlug: "managing-data",
    situation:
      "An application generates image thumbnails on EC2 right after profile photos are uploaded to S3. Thumbnails are cheap/fast to regenerate and only need to be kept for 60 days. The original source images must be retrievable immediately for those same 60 days; after that, the team is fine waiting up to about 6 hours to retrieve an older source image if ever needed again.",
    constraints:
      "- Thumbnails: needed for 60 days only, cheaply regenerable\n- Source images: must be instantly retrievable for 60 days, then up to ~6-hour retrieval is acceptable afterward\n- Want to minimize storage cost without violating either retrieval-time requirement",
    question:
      "What S3 storage-class and lifecycle configuration satisfies both requirements at the lowest cost?",
    referenceSolution:
      "Source images: start in S3 Standard (instant retrieval, matching the 60-day instant-access requirement), with a Lifecycle rule transitioning them to S3 Glacier Flexible Retrieval after 60 days - its Standard retrieval tier (3-5 hours) comfortably satisfies the 'up to ~6 hours is fine' requirement at Glacier's much lower storage cost. Thumbnails: store in S3 One Zone-IA (cheaper than Standard, acceptable since thumbnails are easily regenerable and don't need multi-AZ durability guarantees for irreplaceable data), with a Lifecycle expiration rule deleting them after exactly 60 days, since they're not needed beyond that point at all. This is a close match to the classic two-part S3 lifecycle exam scenario: transition for data you still need occasionally, expire for data you no longer need at all.",
    rubricNotes:
      "Correctness: must separate the two assets' treatment - source images get a storage-class *transition* (Standard to Glacier Flexible Retrieval) because they're still needed (just with relaxed latency) after 60 days; thumbnails get an *expiration* (deletion) because they're not needed at all after 60 days. Cost: should justify One Zone-IA for thumbnails specifically because they're cheaply regenerable (so single-AZ durability risk is acceptable) and Glacier Flexible Retrieval's Standard tier for source images because it fits the ~6-hour tolerance at much lower storage cost than Standard-IA or Glacier Instant Retrieval.",
    tags: ["s3-storage", "cost-optimization"],
    services: [],
    patterns: [],
    options: [
      {
        label: "A",
        text: "Source images: Standard, then Lifecycle-transition to Glacier Flexible Retrieval after 60 days. Thumbnails: One Zone-IA, Lifecycle-expire (delete) after 60 days.",
        isCorrect: true,
        rubric:
          "Correct: matches each asset's actual requirement - transition (not delete) for still-needed source images at relaxed latency, expire (not transition) for no-longer-needed thumbnails, each on the cheapest class that satisfies its retrieval requirement.",
      },
      {
        label: "B",
        text: "Keep both source images and thumbnails in S3 Standard indefinitely to guarantee instant retrieval for everything.",
        isCorrect: false,
        rubric:
          "Wrong: ignores the stated requirements that both the thumbnail retention window and the source images' post-60-day retrieval time have relaxed needs - this overpays for latency nobody asked for.",
      },
      {
        label: "C",
        text: "Source images: transition to Glacier Deep Archive after 60 days. Thumbnails: expire after 60 days.",
        isCorrect: false,
        rubric:
          "Wrong retrieval tier: Glacier Deep Archive's retrieval times (12-48 hours) exceed the stated ~6-hour tolerance for source images - Glacier Flexible Retrieval's Standard tier (3-5 hours) is the correct fit, not Deep Archive.",
      },
      {
        label: "D",
        text: "Store both assets in S3 Intelligent-Tiering and let AWS handle all transitions automatically with no explicit Lifecycle rules.",
        isCorrect: false,
        rubric:
          "Wrong for the thumbnails specifically: Intelligent-Tiering only moves objects between *access tiers*, it never deletes/expires them - thumbnails explicitly need to be deleted after 60 days, which requires an explicit Lifecycle expiration rule regardless of storage class.",
      },
    ],
  },
  {
    slug: "glue-comprehend-pipeline-pii",
    title: "PII-safe ingestion pipeline for call-center transcripts",
    type: "ARCHITECTURE",
    difficulty: "MEDIUM",
    domainSlug: "managing-data",
    situation:
      "A company records customer support calls and wants to feed the transcripts into a Bedrock Knowledge Base so agents can search past resolutions. Raw audio needs to become searchable text, but transcripts frequently contain customers' names, account numbers, and other PII that must be scrubbed before anything reaches the Knowledge Base, for compliance reasons.",
    constraints:
      "- Input is raw call audio, not text\n- PII must be removed before data reaches the Knowledge Base (hard compliance requirement)\n- Should integrate cleanly with S3-based ingestion AWS already uses elsewhere\n- Team wants managed services over building custom ML models",
    question:
      "What pipeline should convert audio to clean, PII-free searchable text before it reaches the Knowledge Base?",
    referenceSolution:
      "Amazon Transcribe converts the call audio to text, using its built-in automatic PII redaction during transcription as the first line of defense. The resulting transcript is then passed through Amazon Comprehend (invoked from a Lambda function) to catch any remaining PII/entities that Transcribe's redaction might have missed and to perform additional cleanup (e.g., custom entity recognition for account numbers in whatever format this company uses) before the cleaned transcript lands in S3 and is picked up by the Bedrock Knowledge Base's ingestion job. This two-layer approach (Transcribe's built-in redaction + a Comprehend/Lambda pass) matches the course's explicit guidance that a Lambda function can call Comprehend before data hits Bedrock specifically to redact PII and clean up transcripts before they enter a Knowledge Base - belt-and-suspenders defense in depth rather than relying on a single redaction pass.",
    rubricNotes:
      "Correctness: must include both Transcribe (for the audio-to-text step, with its built-in PII redaction noted) and a Comprehend-based cleanup pass (ideally via Lambda) as a second layer before the Knowledge Base ingests anything - a single-layer answer (just Transcribe, or just Comprehend on already-existing text) misses either the audio conversion step or the defense-in-depth redaction the compliance requirement calls for. Security: should explicitly treat PII removal as a hard gate before Knowledge Base ingestion, not an afterthought applied after indexing.",
    tags: ["data-pipeline", "compliance-governance"],
    services: ["amazon-comprehend", "aws-glue"],
    patterns: ["rag-ingestion-pipeline"],
    options: [
      {
        label: "A",
        text: "Amazon Transcribe (with built-in PII redaction) for audio-to-text, then a Lambda-invoked Amazon Comprehend pass for additional entity cleanup, before landing in S3 for Knowledge Base ingestion.",
        isCorrect: true,
        rubric:
          "Correct: covers both the required audio-to-text conversion and layered PII defense (Transcribe's redaction plus a Comprehend cleanup pass) before data ever reaches the Knowledge Base, matching the course's explicit guidance on this exact pattern.",
      },
      {
        label: "B",
        text: "Feed raw call audio directly into the Bedrock Knowledge Base and rely on Bedrock Guardrails to filter PII at query time.",
        isCorrect: false,
        rubric:
          "Wrong: Bedrock Knowledge Bases don't ingest raw audio for this purpose, and relying on query-time guardrails means the PII is still stored and indexed in the Knowledge Base itself - the compliance requirement is that PII must be removed before ingestion, not filtered after the fact at response time.",
      },
      {
        label: "C",
        text: "Use Amazon Transcribe alone and trust its built-in PII redaction as sufficient without any additional cleanup step.",
        isCorrect: false,
        rubric:
          "Incomplete: while Transcribe's redaction is a good first layer, the course explicitly recommends an additional Comprehend-based pass for cleanup/entity extraction before Knowledge Base ingestion - relying on a single layer for a hard compliance requirement is weaker defense in depth.",
      },
      {
        label: "D",
        text: "Manually transcribe a sample of calls to train a custom PII-detection model from scratch before processing the full dataset.",
        isCorrect: false,
        rubric:
          "Wrong approach given the stated constraint: the team explicitly wants managed services over building custom ML models, and Transcribe + Comprehend already provide this capability without custom model training.",
      },
    ],
  },

  // ---------------------------------------------------------------------
  // Domain 3: Agentic AI
  // ---------------------------------------------------------------------
  {
    slug: "agent-framework-choice-new-build",
    title: "Choosing an agent framework for a new production build",
    type: "AGENTIC_DESIGN",
    difficulty: "EASY",
    domainSlug: "agentic-ai",
    situation:
      "A team is starting a brand-new agentic system from scratch: a single agent that looks up order status, checks inventory, and can issue refunds via a few well-defined tools. They've read older Bedrock documentation that describes 'Bedrock Agents' with Action Groups and are about to build on that foundation.",
    constraints:
      "- Brand-new build, no existing legacy agent to maintain\n- Needs to be production-grade and maintainable going forward\n- A handful of clear, well-scoped tools (not dozens)\n- Wants AWS's currently-recommended path, not a soon-to-be-legacy one",
    question:
      "Should this team build on classic Bedrock Agents, or something else? Justify the model/orchestration/deployment choice.",
    referenceSolution:
      "Build on Amazon Bedrock AgentCore with Strands Agents as the underlying agent framework, not classic Bedrock Agents. AWS has explicitly moved to recommending AgentCore for new agent builds - classic Bedrock Agents is being phased out/deprecated for new customers, with a documented migration path (agentcore create --type import) specifically for teams that already have a classic agent to move off of. Since this team has no existing legacy agent, there's no reason to start on a path AWS is actively moving people away from. Strands is appropriate here because this is a single agent with a handful of well-defined tools (order lookup, inventory check, refund issuance) - exactly the single-agent tool-use loop Strands is designed for, as opposed to a multi-agent routing need (which would call for Agent Squad instead). Deploying via AgentCore's Agent Runtime gives serverless endpoints, built-in Memory, and Observability without the team needing to manage Docker/ECR/ECS themselves.",
    rubricNotes:
      "Correctness: must recommend AgentCore + Strands over classic Bedrock Agents, and explicitly justify it via the deprecation/migration guidance rather than just a vague 'newer is better.' Should distinguish this from a multi-agent routing scenario (where Agent Squad would be relevant instead) since this is explicitly a single agent with a few tools. A reasonable answer should also mention AgentCore's Memory/Runtime/Observability as the deployment layer.",
    tags: ["agentcore", "multi-agent-orchestration"],
    services: ["bedrock-agentcore", "strands-agents"],
    patterns: ["agentic-single-agent-tools"],
    options: [
      {
        label: "A",
        text: "Build a Strands Agent with the three tools, deployed on Amazon Bedrock AgentCore - not classic Bedrock Agents.",
        isCorrect: true,
        rubric:
          "Correct: matches AWS's current recommended path for new agent builds (AgentCore), and Strands fits the single-agent, few-tools shape of this problem rather than over-engineering with a multi-agent routing framework.",
      },
      {
        label: "B",
        text: "Build on classic Bedrock Agents with Action Groups, since the documentation the team already read describes it clearly.",
        isCorrect: false,
        rubric:
          "Wrong: classic Bedrock Agents is being deprecated for new customers in favor of AgentCore - starting a brand-new build on a path AWS is actively moving people away from creates unnecessary future migration work.",
      },
      {
        label: "C",
        text: "Use AWS Agent Squad to route between several specialized agents, one per tool.",
        isCorrect: false,
        rubric:
          "Over-engineered: Agent Squad solves multi-agent routing, but this is a single agent with three well-defined tools - exactly the shape Strands' single-agent tool-use loop is designed for, not a routing problem across multiple specialized agents.",
      },
      {
        label: "D",
        text: "Build the agent logic entirely in a custom Lambda function with hand-written if/else branching instead of using an agent framework.",
        isCorrect: false,
        rubric:
          "Wrong direction: hand-rolled branching logic reinvents what agent frameworks already provide (tool selection, reasoning loop, memory) and won't scale well as requirements grow, when a managed framework like Strands is readily available.",
      },
    ],
  },
  {
    slug: "multi-agent-pattern-customer-service",
    title: "Picking a multi-agent pattern for varied support tickets",
    type: "AGENTIC_DESIGN",
    difficulty: "MEDIUM",
    domainSlug: "agentic-ai",
    situation:
      "A support platform receives tickets spanning very different categories: billing questions, technical bug reports, and account-security concerns. Each category benefits from a differently-specialized agent (different tools, different tone, different escalation rules), but a ticket's category is usually clear from its content alone.",
    constraints:
      "- Three distinct ticket categories, each needing different tools/behavior\n- Ticket category is a single, discrete classification decision made up front\n- Want to avoid one agent trying to juggle all three categories' tools and rules at once\n- Moderate ticket volume, no need for parallel processing of a single ticket",
    question:
      "Which multi-agent orchestration pattern fits best, and which AWS framework would you use to implement it?",
    referenceSolution:
      "This is a textbook case for the Routing pattern: a router/classifier determines which single specialized agent (billing, technical, or security) should handle a given ticket, then sends it there - no decomposition into subtasks or parallel work is needed, since each ticket belongs to exactly one category. AWS Agent Squad is the natural implementation choice: it's explicitly built for intelligent intent classification and routing to the right specialized agent, with a Supervisor Agent coordinating the specialists. This is a clean fit over Strands alone (which handles a single agent's tool-use loop, not classification/routing across agents) and over an Orchestrator-Workers pattern (which is for decomposing one task into parallel sub-tasks synthesized back together - not applicable when a ticket is handled end-to-end by one specialist agent).",
    rubricNotes:
      "Correctness: must identify the Routing pattern specifically (not Orchestrator-Workers, not Parallelization) and justify it via the 'single discrete classification, one agent handles the whole ticket' shape of the problem. Should recommend Agent Squad as the routing framework and correctly distinguish it from Strands (single-agent tool loop) as the implementation layer for each specialist agent underneath the router.",
    tags: ["multi-agent-orchestration"],
    services: ["agent-squad", "strands-agents"],
    patterns: ["multi-agent-orchestrator-worker"],
    options: [
      {
        label: "A",
        text: "Routing pattern: a classifier/router sends each ticket to exactly one specialized agent (billing, technical, or security), implemented with AWS Agent Squad.",
        isCorrect: true,
        rubric:
          "Correct: matches the 'one discrete classification, one agent handles it end-to-end' shape of the problem, and Agent Squad is purpose-built for this intent-classification-and-routing use case.",
      },
      {
        label: "B",
        text: "Orchestrator-Workers pattern: decompose every ticket into billing, technical, and security sub-tasks handled in parallel, then synthesize the results.",
        isCorrect: false,
        rubric:
          "Wrong pattern: tickets belong to one category each and don't need to be decomposed into parallel sub-tasks across all three specialties - that adds unnecessary complexity and cost (running all three specialist agents on every ticket) for no benefit here.",
      },
      {
        label: "C",
        text: "One single generalist agent configured with all billing, technical, and security tools and instructions at once.",
        isCorrect: false,
        rubric:
          "Wrong: this is exactly the 'too many tools / too-complex conditional prompt logic' situation the course flags as the trigger for moving to multi-agent patterns instead of growing one agent indefinitely.",
      },
      {
        label: "D",
        text: "Parallelization pattern with voting: run all three specialist agents on every ticket and let them vote on the right response.",
        isCorrect: false,
        rubric:
          "Wrong: voting is for improving robustness/consensus when multiple agents attempt the *same* task - it's not suited to tickets that each belong to a single, already-determinable category, and it triples cost for no accuracy benefit here.",
      },
    ],
  },
  {
    slug: "orchestrator-worker-report-generation",
    title: "Designing a multi-source research-report agent",
    type: "AGENTIC_DESIGN",
    difficulty: "HARD",
    domainSlug: "agentic-ai",
    situation:
      "A market-research team wants an agentic system that, given a company name, researches that company across several distinct sources (recent news, financial filings, competitor landscape, customer sentiment) and produces a single synthesized report. Each research area requires different tools/sources and can be researched independently of the others.",
    constraints:
      "- Four distinct, independent research sub-tasks per report\n- Sub-tasks can run concurrently (none depends on another's output)\n- Final output must be one coherent, synthesized report, not four disconnected sections\n- Moderate latency tolerance (a couple of minutes is fine) but not multiple sequential rounds",
    question:
      "Design the multi-agent orchestration for this system: what pattern, what roles, and why?",
    referenceSolution:
      "Use the Orchestrator-Workers pattern: an orchestrator agent decomposes the request into the four independent research sub-tasks (news, filings, competitors, sentiment) and delegates each to its own specialized worker agent, each with its own tools (e.g., a news-search tool, a financial-filings retrieval tool, a competitor-analysis tool, a sentiment-analysis tool over review/social data) and possibly its own short-term memory. Because the four sub-tasks are independent, the workers should run concurrently rather than sequentially, which fits within the couple-of-minutes latency tolerance. A synthesizer step then combines the four workers' outputs into one coherent report, resolving any redundancy or contradiction between sections rather than just concatenating them. This is explicitly the shape of problem Orchestrator-Workers is designed for (vs. Routing, which would only pick one worker; vs. Prompt Chaining, which assumes a sequential dependency between steps that doesn't exist here).",
    rubricNotes:
      "Correctness: must name Orchestrator-Workers specifically and describe four independent, concurrently-run worker agents plus a synthesis step. Should explicitly reject Routing (wrong because all four sub-tasks are needed, not just one) and Prompt Chaining (wrong because the sub-tasks aren't sequentially dependent) as alternatives, showing the reasoning for why Orchestrator-Workers fits and the others don't. Performance: should note the sub-tasks run in parallel/concurrently to respect the latency tolerance, not sequentially.",
    tags: ["multi-agent-orchestration", "agent-memory"],
    services: ["strands-agents", "agent-squad"],
    patterns: ["multi-agent-orchestrator-worker"],
    options: [
      {
        label: "A",
        text: "Orchestrator-Workers: an orchestrator delegates the four independent research sub-tasks to concurrent specialized worker agents, then a synthesizer combines their outputs into one report.",
        isCorrect: true,
        rubric:
          "Correct: matches the independent-subtasks-plus-synthesis shape exactly, and running workers concurrently respects the latency tolerance for four independent research streams.",
      },
      {
        label: "B",
        text: "Prompt Chaining: research news first, then feed that output into researching filings, then competitors, then sentiment, in sequence.",
        isCorrect: false,
        rubric:
          "Wrong: the four research areas are explicitly independent of each other - forcing them into a sequential chain adds unnecessary latency (serial instead of concurrent) without any actual data dependency requiring it.",
      },
      {
        label: "C",
        text: "Routing: classify the request and send it to whichever single research agent (news, filings, competitors, or sentiment) seems most relevant.",
        isCorrect: false,
        rubric:
          "Wrong: the task requires all four research areas to appear in the final report, not a single best-matching one - Routing is for picking exactly one specialist, which would produce an incomplete report here.",
      },
      {
        label: "D",
        text: "A single generalist agent with four different tools, handling all research and synthesis itself in one continuous reasoning loop.",
        isCorrect: false,
        rubric:
          "Workable at small scale but a weaker design here: one agent juggling four distinct research domains and then self-synthesizing loses the benefit of true concurrency across independent sub-tasks and risks the 'too many tools/too much conditional logic' problem multi-agent decomposition exists to avoid.",
      },
    ],
  },
  {
    slug: "internal-hr-assistant-permissions",
    title: "Internal HR assistant that must respect document permissions",
    type: "ARCHITECTURE",
    difficulty: "MEDIUM",
    domainSlug: "agentic-ai",
    situation:
      "An internal assistant answers HR, IT, and policy questions from documents in SharePoint, Confluence, and S3, each with different access restrictions (for example, compensation bands visible only to HR). It must never reveal content from a document the asking employee can't already open, and a small platform team wants a managed solution.",
    constraints: "",
    question:
      "What should it be built on, and which integration enforces the permission requirement?",
    referenceSolution:
      "Build this on Amazon Q Business, using its built-in data connectors for SharePoint, Confluence, and S3 (all explicitly supported, fully-managed RAG sources) rather than building a custom Knowledge Base + authorization layer. The critical integration is IAM Identity Center: when users authenticate through it, Q Business returns responses generated only from documents the authenticated user already has access to - this 'permission-aware answers' behavior is exactly the hard requirement stated (never leak restricted content). Admin Controls can additionally restrict the assistant to internal-only knowledge and block specific topics if needed, but the permission-awareness itself comes from the Identity Center integration, not from guardrails. This avoids the platform team building custom per-document ACL-checking logic themselves. (Caveat worth flagging even though not relevant to this specific scenario: this entire approach is unavailable in AWS GovCload, which only supports classic QuickSight BI with no AI features - if this company ever needed a GovCloud deployment, this architecture would need to be rebuilt.)",
    rubricNotes:
      "Correctness: must recommend Amazon Q Business specifically (not a custom Bedrock Knowledge Base) and must identify IAM Identity Center integration as the specific mechanism that enforces per-document permission-aware answers - a generic 'use guardrails to block sensitive info' answer misses the actual mechanism. Security: the permission-awareness point is the crux of grading this correctly; answers that don't mention how per-user document access is actually enforced should be marked down even if they correctly pick Q Business.",
    tags: ["amazon-q", "compliance-governance", "iam-security"],
    services: ["amazon-q-business"],
    patterns: ["compliance-enterprise-assistant"],
    options: [
      {
        label: "A",
        text: "Amazon Q Business with its SharePoint/Confluence/S3 connectors, authenticated via IAM Identity Center so answers are generated only from documents the requesting employee can already access.",
        isCorrect: true,
        rubric:
          "Correct: Q Business's managed connectors avoid custom RAG-building, and IAM Identity Center integration is the specific mechanism that provides permission-aware answers - directly satisfying the hard leakage requirement.",
      },
      {
        label: "B",
        text: "A custom Bedrock Knowledge Base over all three sources, with a Bedrock Guardrail configured to block mentions of 'compensation' as a topic.",
        isCorrect: false,
        rubric:
          "Wrong mechanism: topic-blocking guardrails are a blunt content filter, not a permissions system - they can't correctly handle arbitrary per-document access rules (e.g., some HR staff should see compensation docs, others shouldn't), and they require building the whole RAG+authorization layer from scratch, which the team wants to avoid.",
      },
      {
        label: "C",
        text: "Amazon Q Business, but have all employees share one generic service-account login so everyone gets the same broad document access.",
        isCorrect: false,
        rubric:
          "Wrong: a shared generic login defeats the entire permission-aware-answers mechanism, which depends on authenticating each individual user through IAM Identity Center so Q Business knows exactly what that specific person can see.",
      },
      {
        label: "D",
        text: "Amazon Quick's Research feature to answer HR/IT/policy questions by crawling the same document sources on demand.",
        isCorrect: false,
        rubric:
          "Wrong tool: Quick Research is for ad-hoc multi-source investigation/reporting, not a permission-aware, continuously-available internal assistant - it's not described as enforcing per-document access control the way Q Business's Identity Center integration does.",
      },
    ],
  },
  {
    slug: "agent-memory-design-personal-assistant",
    title: "Designing short- and long-term memory for a personal assistant agent",
    type: "AGENTIC_DESIGN",
    difficulty: "MEDIUM",
    domainSlug: "agentic-ai",
    situation:
      "A personal productivity agent built with Strands must hold a coherent conversation within a session and remember preferences stated in earlier sessions.",
    constraints: "- Managed, serverless memory preferred over a hand-rolled database schema",
    question:
      "How should short-term and long-term memory be designed?",
    referenceSolution:
      "Short-term memory: the current session's chat history/events, which Strands handles naturally as part of its agent loop (conversation context carried through the current interaction). Long-term memory: facts and preferences extracted across sessions need to persist beyond a single conversation - this is what AgentCore Memory (or, since Strands natively integrates with it, Mem0) is for: it stores 'Memory Records' representing extracted insights (user preferences, semantic facts, session summaries) as 'Strategies,' separate from raw chat transcripts. The key design point the question is testing: don't just keep appending to one long chat-history blob and hope the model 'remembers' - that's short-term memory only and doesn't survive a new session cleanly, nor does it scale well as history grows. A managed option (AgentCore Memory or Mem0) avoids the team hand-building a custom facts/preferences database and retrieval logic themselves, fitting the 'managed, serverless' requirement.",
    rubricNotes:
      "Correctness: must explicitly separate short-term (within-session chat history) from long-term (cross-session extracted facts/preferences via Memory Records/Strategies) memory, and must name a managed solution (AgentCore Memory or Mem0, since Strands uses Mem0) for the long-term piece rather than just 'store everything in a database.' A design that only extends the session's chat-history window to simulate long-term memory should be marked down as not actually solving the cross-session requirement.",
    tags: ["agent-memory", "agentcore"],
    services: ["bedrock-agentcore", "strands-agents"],
    patterns: ["agentic-single-agent-tools"],
    options: [
      {
        label: "A",
        text: "Short-term: Strands' native within-session chat history. Long-term: AgentCore Memory (or Mem0) storing extracted preference/fact 'Memory Records' that persist and are retrieved across sessions.",
        isCorrect: true,
        rubric:
          "Correct: cleanly separates the two memory types by their actual requirements and uses a managed, serverless long-term memory solution rather than hand-rolling a facts database.",
      },
      {
        label: "B",
        text: "Keep a single growing chat-history log per user and feed the entire history into every prompt, regardless of session boundaries.",
        isCorrect: false,
        rubric:
          "Wrong: this doesn't scale (unbounded context growth, rising token cost) and conflates short- and long-term memory into one undifferentiated blob rather than extracting durable facts/preferences the way long-term memory is meant to work.",
      },
      {
        label: "C",
        text: "Use only short-term session memory and accept that the user will need to restate preferences each new session.",
        isCorrect: false,
        rubric:
          "Wrong: this fails the explicit requirement that the agent recall facts from *previous* sessions without the user repeating themselves - it only solves half the problem.",
      },
      {
        label: "D",
        text: "Store all conversation history in a Bedrock Knowledge Base and treat the entire thing as RAG context for every new message.",
        isCorrect: false,
        rubric:
          "Workable in spirit (the course does note Knowledge Bases can be framed as a form of long-term memory) but a weaker fit than purpose-built agent memory here: raw transcripts aren't the same as the extracted 'Strategies'/preference records long-term agent memory is designed to produce, and this doesn't address short-term session coherence at all.",
      },
    ],
  },

  // ---------------------------------------------------------------------
  // Domain 4: Operational Efficiency and Optimization
  // ---------------------------------------------------------------------
  {
    slug: "caching-tier-choice-faq-bot",
    title: "Cutting latency and cost for a high-repeat FAQ bot",
    type: "OPTIMIZE",
    difficulty: "MEDIUM",
    domainSlug: "operational-efficiency",
    situation:
      "A product's in-app help bot answers a lot of near-duplicate questions phrased in different ways ('how do I cancel my plan', 'cancel subscription steps', 'how to stop my subscription'). The team wants to cut both latency and per-query Bedrock cost for this highly repetitive query pattern, without risking stale or irrelevant answers slipping through.",
    constraints:
      "- Questions are semantically repetitive but rarely phrased identically\n- Want both latency and cost improvement\n- Must not silently return an irrelevant cached answer just because two phrasings seem superficially similar\n- Underlying FAQ answers change occasionally (policy updates)",
    question:
      "What caching approach fits, and what's the key risk to manage?",
    referenceSolution:
      "Semantic caching is the right fit: cache embeddings of prompt+response pairs in an in-memory vector store (ElastiCache for Valkey or MemoryDB), and for each new question, embed it and look for a nearest-neighbor cache hit above a similarity threshold before calling the model at all - this directly targets the 'differently phrased but semantically identical' repeat-question pattern that a literal string/edge cache (which only matches identical requests) would miss. The key risk to manage explicitly is similarity-threshold tuning: set it too loose and the cache will confidently return a stale or subtly-wrong answer for a question that's similar-but-not-identical in intent (a 'looks plausible but silently wrong' failure mode); set it too tight and the cache rarely hits, losing most of the latency/cost benefit. The team should also plan to invalidate/refresh cached entries when underlying FAQ answers change, since a semantic cache has no automatic awareness of upstream content updates. Edge caching (CloudFront) is a weaker fit here specifically because it typically keys off exact request fingerprints, not semantic similarity, so differently-phrased repeat questions wouldn't be recognized as cache hits.",
    rubricNotes:
      "Correctness: must recommend semantic caching (embedding-based, similarity threshold) specifically - not edge/CloudFront caching (which needs near-identical requests) and not prompt caching (which caches a static prefix, not full differently-worded queries). Reliability: must explicitly flag similarity-threshold mis-tuning as the central risk, and should mention a plan for invalidating cache entries when the underlying FAQ content changes.",
    tags: ["caching", "cost-optimization"],
    services: [],
    patterns: ["cost-optimized-tiered-routing"],
    options: [
      {
        label: "A",
        text: "Semantic caching: embed each incoming question, check a vector-store cache for a similarity-threshold match, and return the cached answer on a hit; tune the threshold carefully and refresh cached entries when FAQ content changes.",
        isCorrect: true,
        rubric:
          "Correct: directly targets differently-phrased-but-same-intent repeat questions (which only an embedding-based cache can recognize), and explicitly names the threshold-tuning risk and staleness-management need.",
      },
      {
        label: "B",
        text: "Put CloudFront in front of the API so repeat requests are served from the edge cache automatically.",
        isCorrect: false,
        rubric:
          "Wrong fit: CloudFront/edge caching typically keys off exact or fingerprinted request matches - it won't recognize 'how do I cancel my plan' and 'how to stop my subscription' as the same cacheable query the way a semantic cache would.",
      },
      {
        label: "C",
        text: "Use Bedrock's native prompt caching to cache the system prompt and few-shot examples used for every FAQ query.",
        isCorrect: false,
        rubric:
          "Partially useful but not the main answer: prompt caching speeds up the static prefix (instructions/examples) on every call, but it still invokes the model fully for each differently-worded question - it doesn't avoid the repeat-model-call cost/latency the way returning a cached full response would.",
      },
      {
        label: "D",
        text: "Set a very loose similarity threshold so the cache hit rate is as high as possible, maximizing cost savings.",
        isCorrect: false,
        rubric:
          "Wrong: this is the specific trap the scenario warns about - a too-loose threshold will return stale or subtly-irrelevant cached answers that still look plausible, which is a worse outcome than a lower cache-hit rate with a properly-tuned threshold.",
      },
    ],
  },
  {
    slug: "cost-tiered-routing-support-queries",
    title: "Right-sizing model choice across a mixed-complexity query stream",
    type: "OPTIMIZE",
    difficulty: "MEDIUM",
    domainSlug: "operational-efficiency",
    situation:
      "A support chat sends every query to the largest Bedrock model, yet about 70% of queries are simple lookups and 30% need multi-step reasoning. Quality on the hard 30% must not drop, and the team wants to measure the cost/quality trade-off with data.",
    constraints: "",
    question:
      "Which change cuts cost the MOST without degrading quality on the complex queries?",
    referenceSolution:
      "Introduce tiered/dynamic model routing: route the ~70% of simple queries to a smaller, cheaper model, and reserve the large model for the ~30% that are genuinely complex, using either Bedrock's native Intelligent Prompt Routing or a custom router (a Flow condition, Lambda, or a Strands/Agent Squad agent equipped with a 'complexity scoring' tool). Before rolling this out, validate the approach with Bedrock Evaluations' model-comparison feature against the team's own prompt dataset, paired with token-count/cost tracking, to confirm the smaller model genuinely performs well enough on the simple-query subset and that quality on the complex subset is unaffected (since complex queries still go to the large model, not because the small model magically handles them). This directly exploits the fact that 'smarts' aren't needed for simple lookups, cutting cost on the 70% majority without touching how the 30% complex tier is served.",
    rubricNotes:
      "Correctness: must recommend tiered/dynamic model routing by complexity (naming Intelligent Prompt Routing or an equivalent custom router), explicitly keeping the large model for the complex 30% rather than downgrading everything uniformly. Should mention validating the approach via Bedrock Evaluations' model-comparison feature with real data before/alongside rollout, not just switching based on assumption.",
    tags: ["cost-optimization", "model-evaluation"],
    services: ["bedrock-provisioned-throughput"],
    patterns: ["cost-optimized-tiered-routing"],
    options: [
      {
        label: "A",
        text: "Add complexity-based routing (Intelligent Prompt Routing or a custom router) sending simple queries to a smaller model and complex queries to the large model, validated with Bedrock Evaluations' model comparison on real data.",
        isCorrect: true,
        rubric:
          "Correct: targets the actual cost driver (the 70% simple-query majority needlessly using the expensive model) while explicitly preserving large-model quality for the complex 30%, and validates the change with data rather than guesswork.",
      },
      {
        label: "B",
        text: "Switch all traffic to a smaller, cheaper model uniformly to cut costs across the board.",
        isCorrect: false,
        rubric:
          "Wrong: this would degrade quality on the complex 30% of queries, directly violating the stated requirement to not degrade quality on harder questions - there's no differentiation by complexity at all.",
      },
      {
        label: "C",
        text: "Keep every query on the large model, but add aggressive prompt-size reduction and maxTokens limits to cut cost.",
        isCorrect: false,
        rubric:
          "Addresses a different cost lever (token efficiency) but misses the much bigger opportunity described: 70% of traffic doesn't need the large model's capability at all - trimming tokens on every call is a smaller win than right-sizing model choice by query complexity.",
      },
      {
        label: "D",
        text: "Manually review and hand-tag each incoming query as 'simple' or 'complex' before routing, since automated classification could be unreliable.",
        isCorrect: false,
        rubric:
          "Not scalable: manual review of every query defeats the purpose of automating a chat support system and would itself become the new bottleneck/cost center - an automated router (validated with evaluation data) is the appropriate mechanism.",
      },
    ],
  },
  {
    slug: "cross-region-inference-scp-trap",
    title: "Troubleshooting a cross-region inference failure",
    type: "OPTIMIZE",
    difficulty: "HARD",
    domainSlug: "operational-efficiency",
    situation:
      "An engineering team configured a Bedrock global cross-region inference profile to improve throughput and shave cost, expecting calls to be routed to whichever commercial AWS region is optimal. In testing, calls intermittently fail or silently never route outside the home region, even though the inference profile is configured correctly according to the documentation.",
    constraints:
      "- Inference profile configuration itself has been double-checked and looks correct\n- The company's AWS Organization has several Service Control Policies (SCPs) in place for general governance\n- Failures are intermittent / inconsistent with 'just a typo in config'\n- Team wants the actual root cause, not just a workaround",
    question:
      "What is the most likely root cause of this failure, and how should it be diagnosed/fixed?",
    referenceSolution:
      "The most likely root cause is an Organizations Service Control Policy (SCP) restricting which regions are allowed for the account, which silently blocks cross-region inference from actually reaching the regions the profile would otherwise route to - this is explicitly called out as a common real-world gotcha with Bedrock cross-region inference. Since inference-profile configuration looks correct, the fix is to review the account's effective SCPs (not just the Bedrock-side config) and ensure every region the cross-region profile might route to is allowed; if full flexibility is needed, either broaden the SCP's allowed-region list appropriately or leave the region unspecified so routing only considers permitted regions. This also explains the intermittent nature of the failures: calls succeed when they happen to route to an SCP-allowed region, and fail (or silently don't cross regions) when they'd route to a blocked one.",
    rubricNotes:
      "Correctness: must name Organizations SCPs restricting allowed regions as the specific, most likely root cause (not a generic 'check your IAM permissions' or 'check your network config' answer) - this is a named exam trap and the diagnostic reasoning should connect the intermittent symptom pattern to region-dependent blocking. Reliability: should recommend checking effective SCPs account-wide, not just the Bedrock configuration, and suggest a concrete fix (broaden allowed regions, or leave the profile's region unspecified).",
    tags: ["cross-region-inference", "iam-security"],
    services: ["bedrock-cross-region-inference"],
    patterns: ["realtime-low-latency-inference"],
    options: [
      {
        label: "A",
        text: "An Organizations SCP is restricting allowed regions for the account, silently blocking the cross-region profile from routing to some regions - review and adjust the SCP's region allow-list.",
        isCorrect: true,
        rubric:
          "Correct: this is the documented, common real-world cause of exactly this symptom pattern (correct-looking inference-profile config, intermittent region-dependent failures) - the fix lives at the Organizations/SCP layer, not in Bedrock configuration itself.",
      },
      {
        label: "B",
        text: "The IAM role used to call Bedrock is missing the InvokeModel permission.",
        isCorrect: false,
        rubric:
          "Wrong: a missing InvokeModel permission would cause consistent, not intermittent, failures, and wouldn't be specific to cross-region routing behavior - the symptom pattern described points to a region-availability issue, not a basic permissions gap.",
      },
      {
        label: "C",
        text: "Global cross-region inference profiles are incompatible with Provisioned Throughput, so Provisioned Throughput must be disabled.",
        isCorrect: false,
        rubric:
          "A true fact about cross-region inference in general, but not the right diagnosis for *this* symptom - the scenario doesn't mention Provisioned Throughput being in use at all, so this doesn't explain the described intermittent, region-dependent failures.",
      },
      {
        label: "D",
        text: "The team should switch to a single-region deployment entirely, since cross-region inference is inherently unreliable.",
        isCorrect: false,
        rubric:
          "Wrong conclusion: cross-region inference itself is a well-supported, documented feature - the actual problem is a governance-layer (SCP) misconfiguration, which should be fixed rather than abandoning the throughput/cost benefits of cross-region inference altogether.",
      },
    ],
  },
  {
    slug: "provisioned-throughput-vs-ondemand-finetuned",
    title: "Serving a fine-tuned model cost-effectively",
    type: "OPTIMIZE",
    difficulty: "MEDIUM",
    domainSlug: "operational-efficiency",
    situation:
      "A team fine-tuned a Titan model in Bedrock for steady, moderate-volume classification and wants to serve it on standard on-demand pay-per-call pricing, like their other models.",
    constraints: "",
    question:
      "Can it be served on-demand, and what is the most cost-effective deployment path?",
    referenceSolution:
      "No - customized/fine-tuned Bedrock models cannot be served on standard on-demand pricing; they require Provisioned Throughput (provisioned by Tokens or Model Units), and inference calls must reference the provisioned model's ARN as the modelId. This is a hard platform requirement, not a cost-optimization choice the team gets to make. Given that Provisioned Throughput is mandatory here, the actual cost-effective path is to right-size the Provisioned Throughput commitment to the steady, moderate traffic volume described (rather than over-provisioning for a hypothetical peak), and to validate with Bedrock Evaluations / CloudWatch monitoring that the fine-tuned model is genuinely needed for this task (vs. a prompt-engineered or RAG-based approach on a stock on-demand model, which would avoid the Provisioned Throughput requirement entirely if it could achieve comparable accuracy).",
    rubricNotes:
      "Correctness: must state clearly that fine-tuned/customized models cannot run on on-demand pricing and require Provisioned Throughput - an answer that proposes on-demand serving for this model is factually wrong regardless of how well-argued it is. A strong answer also questions whether fine-tuning was the right call in the first place given the mandatory PT cost, and suggests right-sizing PT to the described steady/moderate volume rather than over-provisioning.",
    tags: ["cost-optimization", "fine-tuning"],
    services: ["bedrock-provisioned-throughput"],
    patterns: ["model-customization-pipeline"],
    options: [
      {
        label: "A",
        text: "No - customized models require Provisioned Throughput by platform rule; right-size the PT commitment (by Tokens or Model Units) to the steady, moderate traffic described rather than over-provisioning.",
        isCorrect: true,
        rubric:
          "Correct: states the hard platform constraint accurately and gives the actual available cost lever (right-sizing PT) rather than proposing something not permitted (on-demand serving of a customized model).",
      },
      {
        label: "B",
        text: "Yes - request a quota increase through Service Quotas so the fine-tuned model can be called via standard on-demand InvokeModel.",
        isCorrect: false,
        rubric:
          "Wrong: this isn't a quota limitation that can be lifted - customized/fine-tuned models structurally require Provisioned Throughput to serve, regardless of account-level quotas.",
      },
      {
        label: "C",
        text: "Yes, but only if Bedrock Batch Inference is used instead of real-time calls, since batch avoids the Provisioned Throughput requirement.",
        isCorrect: false,
        rubric:
          "Wrong: the Provisioned Throughput requirement for customized models isn't specific to real-time vs. batch invocation style - it's a property of serving a customized model at all.",
      },
      {
        label: "D",
        text: "Yes, by enabling a global cross-region inference profile, which allows on-demand pricing even for customized models.",
        isCorrect: false,
        rubric:
          "Wrong on two counts: customized models still require Provisioned Throughput regardless of region routing, and in fact Provisioned Throughput and cross-region inference profiles are mutually exclusive, not combinable.",
      },
    ],
  },

  // ---------------------------------------------------------------------
  // Domain 5: Managing Models with SageMaker AI
  // ---------------------------------------------------------------------
  {
    slug: "deployment-guardrail-strategy-fraud-model",
    title: "Safely rolling out a new fraud-detection model",
    type: "ARCHITECTURE",
    difficulty: "MEDIUM",
    domainSlug: "sagemaker",
    situation:
      "A payments company wants to replace its production fraud-detection model with a new version. False declines of legitimate transactions are costly, so regressions must be caught before they affect most traffic, with automatic rollback.",
    constraints: "",
    question:
      "Which SageMaker deployment strategy provides the SAFEST rollout?",
    referenceSolution:
      "Use a Canary deployment guardrail strategy: shift a small portion of live traffic to the new model version first, closely monitor its behavior (false-decline rate, latency, error rate) via SageMaker Model Monitor/CloudWatch, and only proceed to shift the rest of traffic once the canary slice looks healthy - with auto-rollback configured to revert to the previous (blue) model version automatically if monitoring detects a regression. This fits the stated risk profile better than 'all at once' (which exposes 100% of traffic immediately to a potential regression) or a fast linear ramp (which moves through traffic increments faster than Canary's initial small-slice validation). Shadow Testing is a complementary technique worth mentioning (comparing the new model's predictions against production traffic without actually serving its decisions) as an even more conservative pre-step before canary, but Canary with auto-rollback is the core answer to 'control the blast radius of a regression and auto-recover.'",
    rubricNotes:
      "Correctness: must recommend Canary deployment (small-slice-first, monitor, then proceed) with auto-rollback configured, and explain why it fits the stated risk tolerance better than All-at-once or Linear. Mentioning Shadow Testing as an additional pre-canary safety step is a bonus, not a requirement, but should not be presented as a *replacement* for canary/auto-rollback.",
    tags: ["sagemaker-deployment", "responsible-ai"],
    services: ["sagemaker-model-monitor"],
    patterns: [],
    options: [
      {
        label: "A",
        text: "Canary deployment: shift a small percentage of traffic to the new model first, monitor closely, and configure auto-rollback to the previous version if a regression is detected.",
        isCorrect: true,
        rubric:
          "Correct: directly matches the stated risk profile - limits blast radius via the small initial slice, and auto-rollback satisfies the 'back out automatically' requirement.",
      },
      {
        label: "B",
        text: "All-at-once deployment: shift all traffic immediately and monitor afterward, terminating the old fleet right away.",
        isCorrect: false,
        rubric:
          "Wrong: this exposes 100% of fraud-decision traffic to a potential regression immediately, which is precisely the risk the scenario says must be avoided ('catch any regression before it affects most of their traffic').",
      },
      {
        label: "C",
        text: "Linear deployment with large, fast traffic-shift increments to get the new model fully live as quickly as possible.",
        isCorrect: false,
        rubric:
          "Wrong fit: the scenario explicitly accepts a slower rollout in exchange for safety - large fast increments reduce the opportunity to catch a regression early compared to Canary's deliberately small initial slice.",
      },
      {
        label: "D",
        text: "Train the new model further until it is judged perfect offline, then deploy it directly with no live-traffic validation step at all.",
        isCorrect: false,
        rubric:
          "Wrong: offline evaluation can't fully substitute for live-traffic deployment guardrails - the entire point of Canary/Shadow Testing is that real production behavior can differ from offline metrics, and the scenario specifically wants a live rollout safety mechanism.",
      },
    ],
  },
  {
    slug: "model-monitor-clarify-bias-loan",
    title: "Monitoring a loan-approval model for drift and bias",
    type: "ARCHITECTURE",
    difficulty: "MEDIUM",
    domainSlug: "sagemaker",
    situation:
      "A bank has deployed a SageMaker model that recommends loan approval/denial. Regulators require ongoing monitoring both for performance drift (is the model still accurate as the applicant population changes over time) and for demographic bias (is the model's approval rate becoming skewed across protected groups like age or income bracket).",
    constraints:
      "- Regulatory requirement: both drift monitoring AND bias monitoring are mandatory, continuously\n- Need alerting when either drifts outside acceptable bounds\n- Must be able to explain which features are driving a given prediction, for adverse-action notices\n- Already has a baseline dataset from when the model was first validated",
    question:
      "What combination of SageMaker capabilities satisfies both the drift and bias/explainability requirements?",
    referenceSolution:
      "Use SageMaker Model Monitor for ongoing drift detection (data-quality drift and model-quality drift against the existing baseline, plus feature-attribution drift via the NDCG-based comparison of training vs. live feature rankings), integrated with CloudWatch alarms so the team is alerted when any drift metric crosses an acceptable threshold. Pair this with SageMaker Clarify for the bias and explainability requirements specifically: Clarify's pre-training bias metrics (Class Imbalance, Difference in Proportions of Labels, KL/JS Divergence, Lp-norm, Total Variation Distance, Kolmogorov-Smirnov, Conditional Demographic Disparity) can be computed against the defined demographic facets (age, income bracket) on an ongoing basis via Model Monitor's bias-drift integration, and Clarify's explainability output (feature attribution) directly supports the adverse-action-notice requirement to explain which features drove a specific approval/denial decision. Model Monitor alone covers drift but not demographic bias/explainability; Clarify alone doesn't provide the continuous monitoring/alerting loop - both are needed together.",
    rubricNotes:
      "Correctness: must name both SageMaker Model Monitor (for drift, including bias-drift integration) AND SageMaker Clarify (for the bias metrics and feature-attribution explainability) - an answer naming only one of the two has not fully satisfied the regulatory requirement as stated. Should connect Clarify's explainability output specifically to the adverse-action-notice/feature-explanation requirement.",
    tags: ["bias-detection", "responsible-ai", "compliance-governance"],
    services: ["sagemaker-model-monitor", "sagemaker-clarify"],
    patterns: [],
    options: [
      {
        label: "A",
        text: "SageMaker Model Monitor for continuous data/model/bias drift detection with CloudWatch alerting, plus SageMaker Clarify for bias metrics against defined demographic facets and feature-attribution explainability for adverse-action notices.",
        isCorrect: true,
        rubric:
          "Correct: covers both stated regulatory requirements (drift and bias/explainability) using the two purpose-built, complementary services together.",
      },
      {
        label: "B",
        text: "SageMaker Model Monitor alone, configured with a data-quality baseline, since it covers all drift-related monitoring needs.",
        isCorrect: false,
        rubric:
          "Incomplete: Model Monitor's bias-drift integration still relies on Clarify's bias metrics/facets under the hood, and feature-attribution explainability for adverse-action notices is a Clarify capability specifically - Model Monitor alone doesn't fully satisfy the bias/explainability half of the requirement.",
      },
      {
        label: "C",
        text: "SageMaker Clarify alone, run as a one-time analysis before the model's initial deployment.",
        isCorrect: false,
        rubric:
          "Incomplete: the requirement is explicitly for *ongoing* monitoring, not a one-time pre-deployment check - Clarify needs to be paired with Model Monitor's continuous monitoring/alerting loop to satisfy the regulatory requirement as stated.",
      },
      {
        label: "D",
        text: "Manually re-run the original validation test suite on a quarterly schedule and review the results by hand.",
        isCorrect: false,
        rubric:
          "Wrong approach: manual quarterly spot-checks don't provide continuous monitoring or automated alerting, and don't produce the per-prediction feature-attribution explanations needed for adverse-action notices - purpose-built tooling (Model Monitor + Clarify) is required here.",
      },
    ],
  },
  {
    slug: "ground-truth-labeling-cost",
    title: "Labeling a million images cost-effectively",
    type: "OPTIMIZE",
    difficulty: "EASY",
    domainSlug: "sagemaker",
    situation:
      "A retailer must label 1 million product photos by category. A fully outsourced labeling quote is too expensive and the team won't build custom active-learning infrastructure, but label quality must stay high.",
    constraints: "",
    question:
      "Which labeling approach is the MOST cost-effective?",
    referenceSolution:
      "Use SageMaker Ground Truth (not the fully turnkey Ground Truth Plus, and not a custom-built active-learning system). Ground Truth's built-in active-learning behavior trains its own model as labeling progresses and routes only the ambiguous images (ones the model isn't yet confident about) to human labelers, which can cut labeling cost by up to ~70% compared to having humans label every single image - without the team having to build that active-learning loop themselves, since it's a managed capability of the service. Human labelers can be sourced via Mechanical Turk, the team's own staff, or a professional labeling vendor, whichever fits budget/quality needs best. Ground Truth Plus (the fully outsourced, AWS-managed turnkey option) is the pricier option the team already found too expensive in spirit - standard Ground Truth with its active-learning cost reduction is the better fit for 'cut cost substantially without building custom infrastructure.'",
    rubricNotes:
      "Correctness: must recommend SageMaker Ground Truth specifically (not Ground Truth Plus, not a fully custom active-learning build) and should cite the ~70% potential cost reduction from its active-learning behavior (only ambiguous examples go to humans) as the specific mechanism, not just 'it's cheaper.' Should distinguish Ground Truth from Ground Truth Plus explicitly given the 'outsourced quote was too expensive' framing in the prompt.",
    tags: ["sagemaker-deployment", "data-pipeline"],
    services: ["sagemaker-ground-truth"],
    patterns: [],
    options: [
      {
        label: "A",
        text: "SageMaker Ground Truth, letting its active-learning model send only ambiguous images to human labelers (own staff, Mechanical Turk, or a vendor) - potentially cutting labeling cost by up to ~70%.",
        isCorrect: true,
        rubric:
          "Correct: directly matches the stated need (cut cost substantially, no custom active-learning build) using Ground Truth's specific, documented active-learning cost-reduction mechanism.",
      },
      {
        label: "B",
        text: "Ground Truth Plus, since it's the fully managed AWS option and therefore the most hands-off.",
        isCorrect: false,
        rubric:
          "Wrong direction: Ground Truth Plus is the pricier, fully-turnkey white-glove option - the scenario explicitly says an outsourced/turnkey quote already came back too expensive, so this doesn't address the cost concern.",
      },
      {
        label: "C",
        text: "Build a custom active-learning pipeline in-house using SageMaker training jobs to decide which images need human review.",
        isCorrect: false,
        rubric:
          "Wrong given the stated constraint: the team explicitly doesn't want to build custom active-learning infrastructure themselves - Ground Truth already provides this as a managed capability, making a custom build unnecessary extra engineering effort.",
      },
      {
        label: "D",
        text: "Have every image labeled manually by the team's own staff with no automated triage of which images need review.",
        isCorrect: false,
        rubric:
          "Wrong: labeling all 1 million images by hand with no triage forgoes the entire cost-saving mechanism (routing only ambiguous images to humans) that Ground Truth's active learning specifically provides.",
      },
    ],
  },
  {
    slug: "edge-deployment-factory-defect-detection",
    title: "Offline defect-detection inference on a factory floor",
    type: "ARCHITECTURE",
    difficulty: "MEDIUM",
    domainSlug: "sagemaker",
    situation:
      "A manufacturer needs real-time visual defect detection on a production line using a SageMaker-trained model. The factory has unreliable internet, and decisions must be made locally with very low latency.",
    constraints: "",
    question:
      "How should the model be deployed?",
    referenceSolution:
      "Compile the trained model with SageMaker Neo for the target edge hardware (matching the appropriate chip family - ARM/Intel/Nvidia), then deploy it to the factory floor via AWS IoT Greengrass, which is exactly how 'train once in the cloud, run anywhere, including a true edge device with unreliable connectivity' is achieved - inference then happens locally using Lambda inference applications on the Greengrass device, with no dependency on round-tripping to a cloud endpoint for every frame. This is the correct choice over deploying a Neo-compiled model to a standard HTTPS endpoint, because an HTTPS endpoint still requires network connectivity for every inference call (even though it's on a Neo-optimized, matched instance type in the cloud) - which doesn't solve the 'unreliable connectivity, must run locally' requirement. IoT Greengrass is specifically the path to genuine on-device edge inference.",
    rubricNotes:
      "Correctness: must specify SageMaker Neo for compilation AND AWS IoT Greengrass for actual on-device deployment - an answer that stops at 'compile with Neo' without specifying Greengrass (or that proposes a Neo-compiled HTTPS endpoint) hasn't actually solved the offline/local-inference requirement, since HTTPS endpoints still need network connectivity per call.",
    tags: ["edge-inference", "sagemaker-deployment"],
    services: ["sagemaker-neo"],
    patterns: ["edge-iot-inference"],
    options: [
      {
        label: "A",
        text: "Compile the model with SageMaker Neo for the target edge hardware, then deploy to the factory floor via AWS IoT Greengrass for true local, offline inference.",
        isCorrect: true,
        rubric:
          "Correct: this is the documented path for genuine on-device edge inference - Neo compiles for the hardware, Greengrass is what actually runs inference locally without needing a network round-trip per frame.",
      },
      {
        label: "B",
        text: "Compile the model with SageMaker Neo and deploy it to a standard HTTPS endpoint on a matched EC2 instance type in the cloud.",
        isCorrect: false,
        rubric:
          "Wrong: an HTTPS endpoint, even Neo-optimized, still requires network connectivity for every inference call - this doesn't solve the stated 'unreliable connectivity, must run locally' requirement at all.",
      },
      {
        label: "C",
        text: "Keep the model in a standard SageMaker real-time endpoint and add a local caching layer at the factory to reduce round-trips.",
        isCorrect: false,
        rubric:
          "Wrong: a cache only helps for repeated/identical inputs, not genuinely novel camera frames on a production line - this doesn't provide real local inference capability when connectivity drops, which is the core requirement.",
      },
      {
        label: "D",
        text: "Use SageMaker Batch Transform to process recorded footage from the factory floor once per day instead of real-time inference.",
        isCorrect: false,
        rubric:
          "Wrong: this abandons the explicit real-time, low-latency inspection requirement entirely in favor of offline batch processing - defects would only be caught a day later, not during production.",
      },
    ],
  },

  // ---------------------------------------------------------------------
  // Domain 6: More Tools for Building AI Applications
  // ---------------------------------------------------------------------
  {
    slug: "step-functions-human-in-loop-approval",
    title: "A multi-step workflow with a required human approval gate",
    type: "ARCHITECTURE",
    difficulty: "MEDIUM",
    domainSlug: "more-tools",
    situation:
      "A GenAI system drafts refund-approval recommendations: it reads a customer's case, drafts a recommended refund amount and justification, but company policy requires a human supervisor to review and approve any refund over $500 before it's actually issued. Refunds under $500 can be issued automatically.",
    constraints:
      "- Multi-step workflow: draft recommendation -> conditional human review -> issue or reject\n- Conditional branching based on refund amount ($500 threshold)\n- Must not silently skip the human approval step for amounts over threshold\n- Needs to track workflow state reliably (draft issued, awaiting approval, approved, issued, rejected)",
    question:
      "What AWS service should orchestrate this multi-step, conditionally-human-gated workflow, and how should the human step be modeled?",
    referenceSolution:
      "Use AWS Step Functions as the state machine orchestrating the workflow: draft generation (invoking Bedrock) -> a Choice state branching on the $500 threshold -> for amounts under $500, auto-transition directly to the 'issue refund' state; for amounts at or above $500, transition to a 'wait for human approval' state. The human-in-the-loop step is modeled as a Step Functions task using the callback pattern (task token) - the workflow pauses at that state until an external system (e.g., a supervisor's approval action via a simple UI backed by API Gateway + Lambda) sends the task token back to resume the state machine, either continuing to 'issue refund' or moving to 'rejected.' This reliably tracks workflow state throughout (Step Functions execution history shows exactly which state a given case is in) and guarantees the human gate can't be silently skipped, since the state machine literally cannot proceed past that state without the callback.",
    rubricNotes:
      "Correctness: must name Step Functions specifically (not just 'a Lambda function with if/else logic') and should describe the conditional branch (Choice state on the $500 threshold) plus the human-in-the-loop callback/task-token pattern for the required-approval branch. Reliability: should note that this reliably tracks workflow state and that the callback pattern guarantees the human step can't be silently skipped.",
    tags: ["multi-agent-orchestration"],
    services: [],
    patterns: [],
    options: [
      {
        label: "A",
        text: "AWS Step Functions with a Choice state branching on the $500 threshold, using the callback (task token) pattern to pause and wait for human approval on amounts at or above the threshold.",
        isCorrect: true,
        rubric:
          "Correct: Step Functions reliably tracks workflow state, the Choice state implements the conditional branch, and the callback pattern is the standard, non-skippable way to model a human-in-the-loop gate.",
      },
      {
        label: "B",
        text: "A single Lambda function that checks the refund amount and either issues the refund or sends a Slack message asking for approval, with no persistent workflow state.",
        isCorrect: false,
        rubric:
          "Fragile: a stateless Lambda function with no durable workflow tracking can't reliably guarantee the approval step isn't skipped if the Lambda invocation ends before approval comes back (e.g., on a timeout or crash) - there's no durable 'awaiting approval' state being tracked.",
      },
      {
        label: "C",
        text: "Amazon EventBridge alone, publishing a 'refund requested' event that various subscribers react to independently.",
        isCorrect: false,
        rubric:
          "Wrong tool for this shape: EventBridge is great for loose pub/sub coupling, but it doesn't natively express 'pause here until a human responds, then branch based on that response' the way a Step Functions state machine with a callback does - modeling a required, ordered approval gate this way is awkward and harder to track reliably.",
      },
      {
        label: "D",
        text: "Always require human approval for every refund regardless of amount, to avoid building conditional logic entirely.",
        isCorrect: false,
        rubric:
          "Wrong: this doesn't meet the stated policy (refunds under $500 should be auto-issued) and unnecessarily adds human review load for the majority of low-risk cases - the conditional branch is a real requirement, not something to engineer around.",
      },
    ],
  },
  {
    slug: "async-decoupling-high-volume-ingestion",
    title: "Decoupling bursty document ingestion from slower processing",
    type: "ARCHITECTURE",
    difficulty: "EASY",
    domainSlug: "more-tools",
    situation:
      "A document pipeline receives bursts of hundreds of uploads within minutes, each needing a few seconds of Bedrock Data Automation and embedding work, which is slower than the arrival rate. No document may be lost, and the team won't over-provision for rare peaks.",
    constraints: "",
    question:
      "What should sit between document arrival and processing?",
    referenceSolution:
      "Insert an Amazon SQS queue between the upload/ingestion step and the BDA+embedding processing step: uploads enqueue a processing message (e.g., an S3 object reference) immediately regardless of burst size, and a pool of workers (Lambda or similar, scaled by queue depth) drains the queue at a sustainable rate, calling BDA and then the embedding/Knowledge-Base-ingestion step per document. This decouples the bursty arrival rate from the steadier processing rate: no documents are lost during a burst (they simply queue up briefly), and the team doesn't need to over-provision processing capacity for peak bursts that are rare - the queue absorbs the burst and smooths it into sustainable throughput. This is the textbook event-driven decoupling pattern the course repeatedly points to SQS for.",
    rubricNotes:
      "Correctness: must recommend an SQS queue (or equivalent durable queue) between ingestion and processing specifically to decouple burst arrival from steady processing capacity - an answer that just says 'add more Lambda concurrency' without a queue misses the durability/no-document-loss benefit of a queue-based buffer.",
    tags: ["data-pipeline", "cost-optimization"],
    services: [],
    patterns: [],
    options: [
      {
        label: "A",
        text: "An SQS queue between ingestion and processing: uploads enqueue immediately, and a worker pool drains the queue at a sustainable, cost-appropriate rate.",
        isCorrect: true,
        rubric:
          "Correct: this is exactly the decoupling pattern needed - bursts are absorbed by the queue without document loss, and processing capacity doesn't need to be over-provisioned for rare peaks.",
      },
      {
        label: "B",
        text: "Provision enough BDA/processing capacity to handle the largest expected burst instantaneously, with no queue at all.",
        isCorrect: false,
        rubric:
          "Wrong given the stated constraint: the team explicitly wants to avoid over-provisioning for rare peak bursts - sizing for worst-case instantaneous bursts is the opposite of that goal, and a queue achieves the same no-document-loss outcome far more cheaply.",
      },
      {
        label: "C",
        text: "Process documents synchronously as they arrive, and simply reject any uploads that occur while a previous batch is still processing.",
        isCorrect: false,
        rubric:
          "Wrong: this risks losing/rejecting documents during a burst, which violates the explicit 'must not lose documents' requirement.",
      },
      {
        label: "D",
        text: "Use CloudFront to cache processing results so repeated bursts don't need to reprocess the same documents.",
        isCorrect: false,
        rubric:
          "Wrong tool: these are newly-uploaded, presumably unique documents each time, not repeated identical requests - edge caching doesn't address a burst-vs-sustained-throughput mismatch at all.",
      },
    ],
  },
  {
    slug: "secure-public-api-genai-app",
    title: "Securing and scaling a public-facing GenAI API",
    type: "ARCHITECTURE",
    difficulty: "MEDIUM",
    domainSlug: "more-tools",
    situation:
      "A startup is launching a public GenAI writing-assistant app. It needs user sign-up/login, protection against common web attacks and scraping/abuse, and wants to avoid re-computing identical responses for the small number of genuinely common, deterministic requests (e.g., a 'generate a thank-you note template' feature with no user-specific input).",
    constraints:
      "- Public internet-facing app, needs real user accounts (sign-up, login, password reset)\n- Needs protection against common web exploits and abusive/scraping traffic\n- A small subset of requests are genuinely deterministic/cacheable (no user-specific input)\n- Startup-scale team, wants managed services over custom auth/security code",
    question:
      "What combination of services should front this API?",
    referenceSolution:
      "Amazon Cognito User Pools provide managed sign-up/login/password-reset/MFA without the team building custom auth. AWS WAF, deployed on the API Gateway (or CloudFront) in front of the API, provides Layer-7 protection against common exploits (SQLi/XSS via pattern matching) and rate-based rules to mitigate scraping/abusive traffic. For the genuinely deterministic/cacheable subset of requests, Amazon CloudFront in front of API Gateway can edge-cache responses keyed on a fingerprint of the deterministic request, avoiding repeated Bedrock calls for identical no-user-input requests - while non-deterministic, user-specific requests simply bypass the cache and hit the API/Bedrock normally. Together: Cognito (identity) + API Gateway (the API layer, integrated with Cognito for auth) + WAF (attached to API Gateway/CloudFront, protection) + CloudFront (edge caching for the cacheable subset) is the standard composition for exactly this set of requirements.",
    rubricNotes:
      "Correctness: must include all three concerns with the right service for each - Cognito for identity/auth, WAF for exploit/abuse protection, and CloudFront edge caching specifically for the deterministic/cacheable request subset (not applied blindly to all traffic, since most requests are user-specific and not cacheable). Missing any one of the three means the scenario's full requirement set isn't satisfied.",
    tags: ["iam-security", "caching"],
    services: ["amazon-cognito", "aws-waf"],
    patterns: ["realtime-low-latency-inference"],
    options: [
      {
        label: "A",
        text: "Cognito User Pools for sign-up/login, API Gateway integrated with Cognito for auth, AWS WAF attached for exploit/abuse protection, and CloudFront edge-caching only the deterministic/cacheable requests.",
        isCorrect: true,
        rubric:
          "Correct: addresses all three stated needs (managed auth, exploit/abuse protection, selective caching) with the right purpose-built service for each, without blanket-caching non-cacheable user-specific requests.",
      },
      {
        label: "B",
        text: "Build custom username/password authentication and a custom rate-limiting middleware, since it gives full control over the user experience.",
        isCorrect: false,
        rubric:
          "Wrong given the stated constraint: a startup-scale team explicitly wants managed services over custom auth/security code - Cognito and WAF already provide this out of the box with far less engineering effort and better-tested security properties.",
      },
      {
        label: "C",
        text: "Put CloudFront in front of the entire API and cache every response by default to maximize performance.",
        isCorrect: false,
        rubric:
          "Wrong: most requests are user-specific writing-assistant outputs, not deterministic/cacheable - blanket caching would serve stale or incorrect (another user's) content for the majority of requests, which only the deterministic subset should ever hit the cache.",
      },
      {
        label: "D",
        text: "Use IAM Identity Center for end-user sign-up and login instead of Cognito.",
        isCorrect: false,
        rubric:
          "Wrong service for this purpose: IAM Identity Center is for workforce/organizational SSO across AWS accounts and SAML business apps, not for managing a public consumer app's end-user sign-up/login - Cognito User Pools is the correct fit for that.",
      },
    ],
  },

  // ---------------------------------------------------------------------
  // Domain 7: Governance and QA
  // ---------------------------------------------------------------------
  {
    slug: "evaluation-metric-choice-summarization",
    title: "Choosing the right automatic metric for summary quality",
    type: "OPTIMIZE",
    difficulty: "MEDIUM",
    domainSlug: "governance-qa",
    situation:
      "A team is automatically evaluating a document-summarization feature at scale and wants a fast, automatic metric (not full human review for every run) that specifically tells them whether a generated summary covers the key points present in a human-written reference summary - i.e., did the model miss important content, not just whether the wording matches exactly.",
    constraints:
      "- Needs a fast, automatic (non-human-review) metric for regular regression testing\n- Specifically cares about content coverage ('did it miss important points'), not just surface wording match\n- Has human-written reference summaries available to compare against\n- Wants something standard/well-understood, not a brand-new custom metric to build and validate",
    question:
      "Which classic NLP evaluation metric fits this specific need, and why not the alternatives?",
    referenceSolution:
      "ROUGE is the right choice - specifically because ROUGE is recall-oriented, measuring how much of the reference summary's content (n-gram overlap) is present in the generated summary, which directly matches the stated concern ('did it miss important points' is a recall question, not a precision question). BLEU would be the wrong choice here because it's precision-oriented (checking how much of the generated output matches the reference, with a brevity penalty) - suited to translation-style precision concerns, not 'did we cover everything important' recall concerns, and it's explicitly noted as weak at assessing fluency/grammar too. BERTscore is a reasonable complementary metric (catching paraphrases/synonyms that surface n-gram overlap would miss) but is a semantic-similarity metric, not specifically a coverage/recall metric the way ROUGE is - for the stated 'did it miss key content' framing, ROUGE (particularly ROUGE-N for content overlap, or ROUGE-L if narrative order/coherence also matters) is the most directly matching, standard, well-understood metric.",
    rubricNotes:
      "Correctness: must recommend ROUGE and explicitly justify it via its recall orientation matching the 'did it miss important content' framing - an answer that picks BLEU (precision-oriented, translation-focused) or doesn't explain the recall-vs-precision distinction has missed the core testable distinction. Mentioning BERTscore as a reasonable complementary (not primary) choice is a bonus.",
    tags: ["model-evaluation"],
    services: [],
    patterns: [],
    options: [
      {
        label: "A",
        text: "ROUGE, because it's recall-oriented and directly measures how much of the reference summary's content is covered by the generated summary.",
        isCorrect: true,
        rubric:
          "Correct: ROUGE's recall orientation is exactly the 'did we miss important content' question being asked, and it's a standard, well-understood metric with reference summaries already available to compare against.",
      },
      {
        label: "B",
        text: "BLEU, because it's the standard metric for comparing generated text against a human reference.",
        isCorrect: false,
        rubric:
          "Wrong orientation: BLEU is precision-oriented (how much of the *generated* text matches the reference, with a brevity penalty), designed for machine translation - it doesn't specifically answer 'did the summary miss important reference content,' which is a recall question.",
      },
      {
        label: "C",
        text: "BERTscore, because it's the most semantically sophisticated metric available.",
        isCorrect: false,
        rubric:
          "Not the best fit for the stated need: BERTscore measures overall semantic similarity (robust to paraphrasing), but it isn't specifically a content-coverage/recall metric the way ROUGE is - the scenario's explicit concern ('did it miss important points') maps most directly onto ROUGE's design intent.",
      },
      {
        label: "D",
        text: "Skip automatic metrics entirely and have a human reviewer read every generated summary against the reference.",
        isCorrect: false,
        rubric:
          "Wrong given the stated constraint: the team explicitly wants a fast, automatic metric for regular regression testing at scale, not full human review on every run - that's precisely the gap automatic metrics like ROUGE are meant to fill (with human review reserved for periodic validation, not every run).",
      },
    ],
  },
  {
    slug: "audit-trail-compliance-requirement",
    title: "Satisfying an audit-trail requirement for Bedrock usage",
    type: "ARCHITECTURE",
    difficulty: "EASY",
    domainSlug: "governance-qa",
    situation:
      "A healthcare company using Bedrock for a clinical-documentation assistant has been told by compliance/legal that they must be able to produce a record of exactly which prompts/model resources were invoked, by which identity, and when - potentially going back more than 90 days if ever audited.",
    constraints:
      "- Must capture which Bedrock API calls were made, by whom, and when\n- Must support retention beyond 90 days if audited\n- Should not require building custom logging into every application call site\n- Compliance-grade requirement, not just internal debugging convenience",
    question:
      "What should be configured to satisfy this audit-trail requirement?",
    referenceSolution:
      "AWS CloudTrail already tracks all Bedrock API calls by default (it's enabled by default account-wide) - no custom per-call-site logging is needed, since CloudTrail captures calls made via console, SDK, CLI, and other AWS services automatically, including who made the call and when. The retention nuance that must be addressed: CloudTrail natively retains events for only 90 days, which is shorter than the 'potentially going back more than 90 days' requirement - so the trail must be configured to also deliver events to an S3 bucket (with an appropriate retention policy) for long-term storage, queryable later via Athena if needed. This combination (CloudTrail's automatic, default-on Bedrock API tracking + S3 export for retention beyond 90 days) satisfies the compliance requirement without any custom instrumentation in application code.",
    rubricNotes:
      "Correctness: must name CloudTrail as already tracking Bedrock API calls by default, AND must explicitly address the 90-day native retention limit by recommending S3 export for longer retention - an answer that names CloudTrail but doesn't address the retention gap has missed a specific, testable detail the scenario calls for ('potentially going back more than 90 days').",
    tags: ["compliance-governance"],
    services: [],
    patterns: ["governed-multitenant-data-platform"],
    options: [
      {
        label: "A",
        text: "Rely on AWS CloudTrail (already enabled by default, tracking all Bedrock API calls automatically), and configure export to S3 for retention beyond its native 90-day window.",
        isCorrect: true,
        rubric:
          "Correct: CloudTrail already captures exactly this information by default with no custom instrumentation, and the S3-export step correctly addresses the native 90-day retention limit against the stated beyond-90-day requirement.",
      },
      {
        label: "B",
        text: "Add custom logging statements around every Bedrock API call site in the application to record caller identity and timestamp.",
        isCorrect: false,
        rubric:
          "Unnecessary engineering effort: CloudTrail already captures this automatically for all Bedrock API calls account-wide - building custom per-call-site logging duplicates functionality AWS already provides by default.",
      },
      {
        label: "C",
        text: "Use CloudTrail with its default settings and no further configuration, since it already retains everything needed.",
        isCorrect: false,
        rubric:
          "Incomplete: CloudTrail's native retention is only 90 days, which doesn't satisfy the 'potentially going back more than 90 days' requirement on its own - an S3 export step is required for longer retention.",
      },
      {
        label: "D",
        text: "Use AWS X-Ray to trace Bedrock calls, since it's the standard tool for understanding request history.",
        isCorrect: false,
        rubric:
          "Wrong tool: X-Ray is for distributed-tracing/performance troubleshooting (segments, service maps, latency bottlenecks), not for compliance audit trails of who-called-what-when - that's explicitly CloudTrail's purpose.",
      },
    ],
  },
  {
    slug: "lake-formation-row-level-security-multitenant",
    title: "Row-level data isolation for a multi-tenant RAG platform",
    type: "ARCHITECTURE",
    difficulty: "HARD",
    domainSlug: "governance-qa",
    situation:
      "A SaaS data lake on S3/Glue serves multiple tenants from the same tables and feeds a shared Bedrock Knowledge Base setup. Tenant A must never see tenant B's rows, and isolation must be enforced centrally rather than in every consuming app.",
    constraints: "",
    question:
      "What should enforce per-tenant row-level isolation?",
    referenceSolution:
      "Use AWS Lake Formation's Data Filters to implement row-level security: grant SELECT permissions on the shared tables scoped by a row filter keyed on tenant ID (e.g., 'all columns, but only rows where tenant_id = <this tenant>'), created via the console or the CreateDataCellsFilter API. This enforces isolation centrally at the data-access layer itself, under Lake Formation's governance, rather than relying on every consuming application (including whatever retrieves data for the Knowledge Base) to correctly re-implement tenant-filtering logic independently - which would be fragile and easy to get wrong in just one forgotten code path. This is specifically the 'all columns + row filter = row-level security' configuration the course calls out, as opposed to column-level (all rows + specific columns) or cell-level (both) filtering, which solve different isolation problems.",
    rubricNotes:
      "Correctness: must name Lake Formation Data Filters (CreateDataCellsFilter) specifically configured for row-level security (not column- or cell-level, since the requirement is 'different rows, same columns' per tenant), and should explain why centralizing enforcement in Lake Formation is better than re-implementing tenant-filtering logic in every consuming application.",
    tags: ["compliance-governance", "iam-security"],
    services: ["aws-lake-formation"],
    patterns: ["governed-multitenant-data-platform"],
    options: [
      {
        label: "A",
        text: "AWS Lake Formation Data Filters configured for row-level security (all columns, row filter on tenant ID) via CreateDataCellsFilter, enforced centrally at the data-access layer.",
        isCorrect: true,
        rubric:
          "Correct: this is exactly the row-level-security configuration Lake Formation Data Filters are designed for, and centralizing enforcement here avoids relying on every consuming application to correctly re-implement tenant filtering.",
      },
      {
        label: "B",
        text: "Give each tenant's application its own IAM role and trust each application to add a WHERE tenant_id = ... clause to every query it issues.",
        isCorrect: false,
        rubric:
          "Fragile: this relies on every consuming application (including whatever powers the Knowledge Base retrieval) to correctly remember the tenant filter every single time - one missed code path leaks cross-tenant data, which is exactly the centralized-enforcement failure mode Lake Formation Data Filters exist to prevent.",
      },
      {
        label: "C",
        text: "Create entirely separate physical tables per tenant instead of sharing underlying tables.",
        isCorrect: false,
        rubric:
          "Workable in principle but contradicts the stated architecture (shared underlying tables already exist) and doesn't scale operationally as tenant count grows - Lake Formation Data Filters solve the isolation problem without needing to fork the physical data model per tenant.",
      },
      {
        label: "D",
        text: "Apply a Lake Formation column-level filter hiding the tenant_id column from each tenant's queries.",
        isCorrect: false,
        rubric:
          "Wrong filter type: hiding the tenant_id column doesn't prevent a tenant from seeing another tenant's rows - the requirement is about which *rows* are visible, which needs a row filter, not a column filter.",
      },
    ],
  },

  // ---------------------------------------------------------------------
  // Domain 8: Security, Identity, and Compliance
  // ---------------------------------------------------------------------
  {
    slug: "kms-key-type-choice-external-verification",
    title: "Choosing a KMS key type for externally-verifiable signatures",
    type: "ARCHITECTURE",
    difficulty: "MEDIUM",
    domainSlug: "security-identity-compliance",
    situation:
      "A company signs AI-generated content certificates and needs external partners, who have no AWS credentials and can't call KMS, to verify signatures using only a downloadable public key.",
    constraints: "",
    question:
      "Which KMS key type fits, and why not the alternative?",
    referenceSolution:
      "Use an asymmetric KMS key (RSA or ECC key pair) configured for sign/verify operations. The public key half is downloadable and can be distributed to external partners, who can then verify signatures entirely outside of AWS using standard cryptographic libraries - they never need to call the KMS API or hold AWS credentials, matching the stated constraint exactly. A symmetric KMS key (AES-256) would not work here: symmetric keys are single-key encrypt/decrypt only, the key material is never exposed even to the account owner, and any operation using it requires calling the KMS API - which external partners with no AWS credentials explicitly cannot do. Symmetric keys are the right default for data encrypted/decrypted entirely within AWS-integrated services, but this scenario's 'verify outside of AWS, no API access' requirement is specifically what asymmetric keys are for.",
    rubricNotes:
      "Correctness: must recommend an asymmetric KMS key (RSA/ECC) specifically for sign/verify, and must explain *why* symmetric keys don't work here (they require KMS API access for every operation, which external partners don't have) rather than just asserting asymmetric is 'more secure' or 'better' without the reasoning.",
    tags: ["iam-security"],
    services: ["aws-kms"],
    patterns: [],
    options: [
      {
        label: "A",
        text: "An asymmetric KMS key (RSA or ECC) used for sign/verify, distributing the downloadable public key to external partners so they can verify independently without any AWS access.",
        isCorrect: true,
        rubric:
          "Correct: asymmetric keys are specifically designed for this 'verify outside of AWS, no API access needed' use case via the downloadable public key.",
      },
      {
        label: "B",
        text: "A symmetric KMS key (AES-256), since it's the default, most commonly used key type in AWS.",
        isCorrect: false,
        rubric:
          "Wrong: symmetric keys require calling the KMS API for every operation and never expose key material - external partners with no AWS credentials structurally cannot use a symmetric key to verify anything, regardless of how it's configured.",
      },
      {
        label: "C",
        text: "An AWS-owned (free) key, since it avoids any additional KMS cost for this feature.",
        isCorrect: false,
        rubric:
          "Wrong: AWS-owned keys are shared, service-level keys (e.g., default SSE-S3 encryption) not meant for application-level signing with externally distributable public keys - they don't provide the sign/verify-with-a-downloadable-public-key capability needed here at all.",
      },
      {
        label: "D",
        text: "Share the company's symmetric KMS key material directly with external partners so they can decrypt/verify signatures themselves.",
        isCorrect: false,
        rubric:
          "Wrong and insecure: symmetric key material is never exposed even internally - by design, you cannot extract it to share externally, and doing so (if it were somehow possible) would be a severe security violation, not a supported pattern.",
      },
    ],
  },
  {
    slug: "cognito-row-level-security-multi-user-app",
    title: "Per-user DynamoDB access without a custom backend authorization layer",
    type: "ARCHITECTURE",
    difficulty: "MEDIUM",
    domainSlug: "security-identity-compliance",
    situation:
      "A mobile app lets users store personal notes (with embeddings for semantic search) directly, and the team wants each authenticated user's mobile client to be able to read/write only their own notes in DynamoDB - directly from the client, without routing every request through a custom backend API that checks ownership on each call.",
    constraints:
      "- Mobile clients should talk to DynamoDB directly (no custom backend API in the loop for this)\n- Each user must only be able to access their own rows\n- Users sign in with username/password (not an enterprise SSO scenario)\n- Wants this enforced by the AWS platform itself, not custom client-side logic (which users could bypass)",
    question:
      "How should per-user access be enforced here?",
    referenceSolution:
      "Use Amazon Cognito User Pools for sign-in (username/password, with optional MFA), paired with a Cognito Identity Pool that exchanges the authenticated user's token for temporary AWS credentials. Those temporary credentials carry an IAM policy customized per user_id (a documented Cognito Identity Pools capability), scoping DynamoDB access so each user can only read/write items belonging to their own user_id - implementing row-level security directly at the IAM/DynamoDB layer rather than through custom backend authorization logic the client could potentially bypass. This matches the explicit requirement for direct client-to-DynamoDB access (no custom backend API) while still enforcing per-user isolation at a layer the client can't circumvent, since the policy is evaluated by AWS itself, not by client-side code.",
    rubricNotes:
      "Correctness: must specify Cognito User Pools (auth) + Cognito Identity Pools (temporary AWS credentials with per-user_id IAM policy customization) as the mechanism - an answer that proposes a custom backend check misses the explicit 'no custom backend API' constraint, and an answer that proposes IAM Identity Center is the wrong Cognito-vs-IAM-Identity-Center choice (that's for workforce/enterprise SSO, not consumer mobile app users).",
    tags: ["iam-security", "dynamodb-capacity"],
    services: ["amazon-cognito", "dynamodb"],
    patterns: [],
    options: [
      {
        label: "A",
        text: "Cognito User Pools for sign-in, paired with a Cognito Identity Pool issuing temporary AWS credentials whose IAM policy is customized per user_id to scope DynamoDB row access to that user's own items.",
        isCorrect: true,
        rubric:
          "Correct: this is exactly the documented Cognito Identity Pools pattern for direct-to-AWS-resource access with per-user row-level security, satisfying both the 'no custom backend' and 'per-user isolation' requirements.",
      },
      {
        label: "B",
        text: "Build a custom backend API that checks the requesting user's identity against row ownership before forwarding each DynamoDB request.",
        isCorrect: false,
        rubric:
          "Violates the stated constraint: the team explicitly wants mobile clients to talk to DynamoDB directly without routing through a custom backend API for this - Cognito Identity Pools already provides platform-enforced per-user access without that extra layer.",
      },
      {
        label: "C",
        text: "Use IAM Identity Center so each mobile app user authenticates via enterprise SSO before accessing DynamoDB.",
        isCorrect: false,
        rubric:
          "Wrong service for this context: IAM Identity Center is built for workforce/organizational SSO across AWS accounts and SAML business apps, not for consumer-facing mobile app users signing in with username/password - Cognito is the purpose-built service for that audience.",
      },
      {
        label: "D",
        text: "Give every mobile client the same shared IAM role with full DynamoDB table access, and rely on the app's client-side code to only query the current user's items.",
        isCorrect: false,
        rubric:
          "Insecure: client-side-only enforcement can be bypassed by any user who inspects or modifies the app/network traffic - the requirement explicitly calls for platform-enforced isolation, not something only enforced by trusting client code.",
      },
    ],
  },
  {
    slug: "privatelink-sensitive-finetuning-data",
    title: "Keeping sensitive fine-tuning data off the public internet",
    type: "ARCHITECTURE",
    difficulty: "MEDIUM",
    domainSlug: "security-identity-compliance",
    situation:
      "A healthcare company wants to fine-tune a Bedrock model on de-identified but still sensitive clinical training data stored in S3. Their security policy states that this training data must never traverse the public internet at any point in the fine-tuning pipeline, even momentarily.",
    constraints:
      "- Training data is sensitive (clinical, even though de-identified) and stored in S3\n- Hard security policy: data must never traverse the public internet, even briefly\n- Using Bedrock's native fine-tuning ('Custom Models') capability\n- Needs to remain operationally simple - not a fully air-gapped, offline system",
    question:
      "What networking configuration must be in place for this fine-tuning pipeline to satisfy the security policy?",
    referenceSolution:
      "Use a VPC with PrivateLink (or an appropriate VPC endpoint) for the fine-tuning data path, which is explicitly called out as the recommended configuration for sensitive Bedrock fine-tuning training data: it lets the training job in the VPC reach S3/Bedrock privately through AWS's network backbone rather than over the public internet, satisfying the 'never traverses the public internet, even momentarily' policy. This is a standard, fully-supported configuration (not a fully air-gapped/offline system), so it doesn't sacrifice the operational simplicity requirement - it's simply a networking configuration choice (PrivateLink/VPC endpoints) layered onto the standard Bedrock fine-tuning workflow, not a fundamentally different architecture.",
    rubricNotes:
      "Correctness: must name VPC + PrivateLink (or VPC endpoints) specifically as the mechanism keeping fine-tuning training data off the public internet - this is an explicitly documented recommendation for sensitive fine-tuning data in the course material, not a generic 'use a VPC' answer without naming PrivateLink specifically.",
    tags: ["iam-security", "fine-tuning", "compliance-governance"],
    services: [],
    patterns: ["model-customization-pipeline"],
    options: [
      {
        label: "A",
        text: "Configure a VPC with PrivateLink (or the relevant VPC endpoints) so the fine-tuning data path to S3/Bedrock never leaves AWS's private network backbone.",
        isCorrect: true,
        rubric:
          "Correct: this is the explicitly documented configuration for sensitive Bedrock fine-tuning data, directly satisfying the 'never traverses the public internet' policy without requiring a fully offline/air-gapped system.",
      },
      {
        label: "B",
        text: "Encrypt the training data with KMS before uploading to S3, since strong encryption satisfies any data-in-transit policy.",
        isCorrect: false,
        rubric:
          "Wrong layer: encryption protects confidentiality of data that is transmitted, but the stated policy is specifically about the data never *traversing the public internet* at all - that's a network-path requirement (PrivateLink/VPC endpoints), not something encryption alone satisfies.",
      },
      {
        label: "C",
        text: "Set the S3 bucket's public-access block settings to 'block all public access.'",
        isCorrect: false,
        rubric:
          "Addresses a different problem: blocking public access control on the bucket prevents unauthorized public reads/writes, but it doesn't change the actual network path the fine-tuning job's traffic takes - the policy requires the data path itself to avoid the public internet, which needs PrivateLink/VPC endpoints.",
      },
      {
        label: "D",
        text: "Move to a fully air-gapped, offline training environment with no AWS connectivity at all during fine-tuning.",
        isCorrect: false,
        rubric:
          "Overkill given the stated constraint: the team wants to remain operationally simple, and a fully air-gapped system abandons using Bedrock's managed fine-tuning entirely - PrivateLink/VPC endpoints achieve the same 'never on the public internet' policy while still using the standard, managed Bedrock fine-tuning workflow.",
      },
    ],
  },
];
