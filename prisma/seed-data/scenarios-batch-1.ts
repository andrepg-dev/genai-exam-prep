import type { ScenarioRaw } from "./scenarios";

export const SCENARIOS: ScenarioRaw[] = [
  // ---------------------------------------------------------------------
  // Domain 1: Generative AI Fundamentals and Bedrock
  // ---------------------------------------------------------------------
  {
    slug: "counttokens-pre-flight-cost-check",
    title: "Estimating cost before a bulk prompt run goes out",
    type: "OPTIMIZE",
    difficulty: "EASY",
    domainSlug: "fundamentals-bedrock",
    situation:
      "Before running 50,000 prompts through a Bedrock model, a team wants a token-cost estimate without paying for any inference.",
    constraints: "",
    question:
      "Which tool provides this?",
    referenceSolution:
      "Use Bedrock's CountTokens API, a free API that returns the token count for a given request without running inference - the team can run it against their prompt set to estimate total tokens (and therefore cost) before committing to the full 50,000-prompt run, with zero inference charges incurred.",
    rubricNotes:
      "Correctness: must name CountTokens specifically and note it's free and doesn't run inference - this is a direct factual-recall question. An answer suggesting 'run a small sample batch and extrapolate' is a weaker alternative since it still incurs real inference cost for the sample.",
    tags: ["cost-optimization"],
    services: [],
    patterns: [],
    options: [
      { label: "A", text: "Bedrock's CountTokens API - returns token counts for a request without running inference, at no cost.", isCorrect: true, rubric: "Correct: this is exactly the purpose-built, free pre-flight tool for this need." },
      { label: "B", text: "Run the first 100 prompts for real and extrapolate the per-token cost from the resulting bill.", isCorrect: false, rubric: "Wrong: this still incurs real inference charges for the sample, which the team explicitly wants to avoid - CountTokens achieves the same estimate for free." },
      { label: "C", text: "Use Bedrock Batch Inference's dry-run mode to preview cost.", isCorrect: false, rubric: "Wrong: Batch Inference has no 'dry-run cost preview' mode - CountTokens is the actual mechanism for this." },
      { label: "D", text: "Manually count characters in each prompt and divide by 4 as a rough token estimate.", isCorrect: false, rubric: "Wrong: a manual character-based heuristic is imprecise and unnecessary when a free, accurate, purpose-built API (CountTokens) exists." },
    ],
  },
  {
    slug: "converse-api-multi-model-switching",
    title: "Switching foundation models without rewriting the integration",
    type: "OPTIMIZE",
    difficulty: "EASY",
    domainSlug: "fundamentals-bedrock",
    situation:
      "A team built their chatbot integration directly against a specific model's native InvokeModel request/response shape. They now want the flexibility to swap between Claude, Titan, and Llama models (e.g., for cost/quality experiments) without rewriting the request-building and response-parsing code each time.",
    constraints:
      "- Wants to experiment with swapping between multiple model families\n- Current integration is tightly coupled to one model's native request/response shape\n- Wants to minimize integration rework per model swap\n- Still needs support for tool use and multi-turn messages",
    question:
      "What should they migrate their integration to?",
    referenceSolution:
      "Migrate to the Converse API, Bedrock's unified, message-based API that works consistently across supported model families - `messages`, `system`, `inferenceConfig`, `guardrailConfig`, and `toolConfig` are expressed in one consistent shape regardless of which underlying model is selected via `modelId`. This directly solves 'swap models without rewriting the integration,' since the request/response contract stays the same across Claude, Titan, Llama, etc., unlike each model's native InvokeModel payload shape which can differ.",
    rubricNotes:
      "Correctness: must name the Converse API specifically as the model-agnostic interface, and should mention it still supports tool use/multi-turn (toolConfig, messages) so the team doesn't lose current functionality by migrating. An answer that just says 'use InvokeModel for each model' misses the point of the question entirely.",
    tags: ["prompt-engineering"],
    services: [],
    patterns: [],
    options: [
      { label: "A", text: "The Converse API - a unified, message-based request/response shape that works consistently across supported model families, including tool use and multi-turn messages.", isCorrect: true, rubric: "Correct: this is exactly what the Converse API is built for - a consistent contract across models, unlike each model's native InvokeModel payload." },
      { label: "B", text: "Keep using InvokeModel, but write a separate request/response adapter function for each model family.", isCorrect: false, rubric: "Wrong: this is exactly the ongoing integration-rework burden the team wants to eliminate - building and maintaining per-model adapters when a unified API already exists." },
      { label: "C", text: "Use the bedrock-agent-runtime API's InvokeAgent operation for all direct model calls.", isCorrect: false, rubric: "Wrong API surface: InvokeAgent is for invoking a configured Bedrock Agent, not for general direct model inference across multiple foundation models." },
      { label: "D", text: "Fine-tune all three models (Claude, Titan, Llama) to accept an identical custom request schema.", isCorrect: false, rubric: "Wrong and wildly over-engineered: fine-tuning doesn't change a model's underlying API request/response contract, and this approach would be far more expensive and complex than simply using the Converse API that already provides this." },
    ],
  },
  {
    slug: "prompt-type-multi-step-reasoning",
    title: "Picking a prompting technique for a multi-step word problem",
    type: "OPTIMIZE",
    difficulty: "EASY",
    domainSlug: "fundamentals-bedrock",
    situation:
      "A finance tool asks a model to work through multi-step calculations (e.g., 'given these transactions, compute the net balance after fees and currency conversion') and the team has noticed the model sometimes skips steps and arrives at an incorrect final number.",
    constraints:
      "- Task inherently requires multiple sequential reasoning/calculation steps\n- Model is currently given the question directly with no guidance on how to approach it\n- Team wants to reduce skipped-step errors without fine-tuning",
    question:
      "Which prompting technique best addresses this failure mode?",
    referenceSolution:
      "Use Chain-of-Thought (CoT) prompting - explicitly instructing the model to 'think step by step' - which is specifically suited to multi-step reasoning tasks like sequential financial calculations. It encourages the model to work through intermediate steps explicitly rather than jumping straight to a final answer, directly addressing the 'skips steps' failure mode without requiring any fine-tuning.",
    rubricNotes:
      "Correctness: must name Chain-of-Thought specifically and connect it to the stated failure mode (skipping steps) - zero-shot and few-shot are both plausible-sounding but don't specifically target multi-step reasoning the way CoT does. Should note no fine-tuning is required, matching the stated constraint.",
    tags: ["prompt-engineering"],
    services: [],
    patterns: [],
    options: [
      { label: "A", text: "Chain-of-Thought prompting - explicitly ask the model to think step by step through the calculation.", isCorrect: true, rubric: "Correct: CoT is specifically suited to multi-step reasoning tasks and directly addresses the 'skips steps' failure mode." },
      { label: "B", text: "Zero-shot prompting with a more detailed description of what a 'net balance' means.", isCorrect: false, rubric: "Wrong: zero-shot provides no guidance on how to reason through the steps - clarifying the definition doesn't address the step-skipping failure mode, which is about process, not terminology." },
      { label: "C", text: "Few-shot prompting with three example transactions and their correct final balances only (no intermediate steps shown).", isCorrect: false, rubric: "Wrong: showing only final answers (no intermediate steps) teaches the model to mimic jumping straight to an answer, which reinforces rather than fixes the step-skipping problem." },
      { label: "D", text: "Fine-tune the model on a dataset of correctly solved transaction problems.", isCorrect: false, rubric: "Wrong given the stated constraint ('without fine-tuning') - and overkill when a prompting-technique fix (CoT) directly addresses the failure mode." },
    ],
  },
  {
    slug: "lora-stacking-storage-cost",
    title: "Multiple brand-voice variants without multiplying storage cost",
    type: "ARCHITECTURE",
    difficulty: "MEDIUM",
    domainSlug: "fundamentals-bedrock",
    situation:
      "A marketing agency wants a distinct 'brand voice' customization for each of 20 client accounts, all starting from the same base model. Each client's voice needs separate customization, but full fine-tuning for all 20 would mean storing 20 complete copies of a large customized model.",
    constraints:
      "- 20 separate brand-voice customizations needed, same base model\n- Full fine-tuning would mean 20 full model copies - storage cost is a real concern\n- Wants the ability to potentially add more client voices over time\n- Needs persona/style consistency per client, not fresh factual grounding (RAG isn't the fit here)",
    question:
      "What customization approach avoids the storage cost of 20 full model copies?",
    referenceSolution:
      "Use LoRA (Low-Rank Adaptation) for each client's brand voice instead of full fine-tuning. LoRA adds small low-rank matrices to the attention weights while leaving the base model untouched, meaning each of the 20 client customizations only needs to store a small adapter rather than a full model copy - directly solving the storage-cost concern while still achieving persona/style customization (which full fine-tuning would also achieve, just at far higher storage cost). This also means new client voices can be added incrementally as small stacked adapters over time.",
    rubricNotes:
      "Correctness: must recommend LoRA specifically over full fine-tuning, citing the storage-cost difference (small adapters vs. full model copies) as the key reasoning - an answer recommending RAG instead should be marked wrong since the requirement is explicitly persona/style consistency, not fresh factual grounding (the scenario explicitly rules this out). Should mention the 'can stack/add more over time' benefit as a secondary point.",
    tags: ["fine-tuning", "cost-optimization"],
    services: [],
    patterns: ["model-customization-pipeline"],
    options: [
      { label: "A", text: "LoRA for each client's brand-voice customization - small low-rank adapters on the base model instead of 20 full fine-tuned copies.", isCorrect: true, rubric: "Correct: LoRA's small-adapter storage footprint directly solves the 20x-full-model-copies storage cost problem while still achieving persona/style customization." },
      { label: "B", text: "Full fine-tuning for each of the 20 clients, accepting the storage cost as a fixed cost of doing business.", isCorrect: false, rubric: "Wrong given the stated constraint: the team explicitly flagged storage cost as a real concern, and LoRA achieves the same style-customization goal at far lower storage cost - there's no reason to accept the higher cost here." },
      { label: "C", text: "Build a RAG pipeline per client with brand-voice guideline documents as the retrieved context.", isCorrect: false, rubric: "Wrong fit: the requirement is persona/style consistency (tone, voice), not factual grounding from documents - RAG is explicitly the wrong tool for a 'make the output sound like X' need, which is what fine-tuning/LoRA solve." },
      { label: "D", text: "Use a single shared fine-tuned model trained on all 20 clients' content combined.", isCorrect: false, rubric: "Wrong: combining all clients' voice/content into one model would blend rather than distinguish their individual brand voices - each client explicitly needs their own distinct customization." },
    ],
  },
  {
    slug: "continued-pretraining-domain-jargon",
    title: "Embedding domain vocabulary without per-prompt context",
    type: "ARCHITECTURE",
    difficulty: "MEDIUM",
    domainSlug: "fundamentals-bedrock",
    situation:
      "A legal-tech company has a huge corpus of raw, unlabeled legal text and no prompt/completion pairs. It wants a model that internalizes legal vocabulary and phrasing instead of re-explaining jargon in every prompt.",
    constraints: "",
    question:
      "Which customization technique fits?",
    referenceSolution:
      "Use Continued Pre-training, which familiarizes the model with domain text using unlabeled raw text (no input/output structure required, unlike full fine-tuning which needs labeled prompt/completion pairs) - this directly matches both constraints: only raw unlabeled text is available, and the goal is general domain vocabulary/phrasing fluency (not specific Q&A behavior), embedded into the model so it doesn't need jargon re-explained per prompt.",
    rubricNotes:
      "Correctness: must recommend Continued Pre-training specifically because the team has unlabeled text (not labeled prompt/completion pairs, which full fine-tuning requires) and wants general fluency rather than specific input/output behavior - this is the key distinguishing detail from full fine-tuning. An answer recommending full fine-tuning should be marked down for ignoring the 'only unlabeled data' constraint.",
    tags: ["fine-tuning"],
    services: [],
    patterns: ["model-customization-pipeline"],
    options: [
      { label: "A", text: "Continued pre-training on the unlabeled legal corpus - familiarizes the model with domain text without requiring labeled input/output pairs.", isCorrect: true, rubric: "Correct: this is exactly the technique for 'unlabeled raw text, want general domain fluency' - matches both stated constraints precisely." },
      { label: "B", text: "Full fine-tuning (Custom Models) using the raw legal text directly as prompt/completion pairs.", isCorrect: false, rubric: "Wrong: full fine-tuning requires actual labeled prompt/completion pairs, not raw unstructured text treated as if it were labeled - the company explicitly only has unlabeled raw text." },
      { label: "C", text: "Build a RAG pipeline over the legal corpus so the model retrieves relevant jargon definitions per query.", isCorrect: false, rubric: "Wrong fit: the goal is general vocabulary/phrasing fluency baked into the model so jargon doesn't need re-explaining, not per-query retrieval of definitions - RAG would still require constructing retrieval context each time, which is what the team wants to avoid." },
      { label: "D", text: "Manually label a small subset of the corpus with prompt/completion pairs and use LoRA.", isCorrect: false, rubric: "Wrong: this introduces unnecessary manual labeling work when continued pre-training works directly on the raw unlabeled corpus they already have - the team's actual data (large unlabeled corpus) doesn't require labeling for this specific customization goal." },
    ],
  },
  {
    slug: "embedding-dimensionality-cost-tradeoff",
    title: "Trimming embedding dimensionality for a massive vector store",
    type: "OPTIMIZE",
    difficulty: "MEDIUM",
    domainSlug: "fundamentals-bedrock",
    situation:
      "A team is embedding 100 million short product-catalog snippets using Titan's default embedding dimensionality (≥1024) for a RAG-powered product search feature. Storage and compute costs for the vector index are becoming a significant line item, and the product domain (short, fairly simple catalog descriptions) isn't semantically very complex.",
    constraints:
      "- 100 million vectors - storage/compute cost scales directly with dimensionality\n- Domain content is short and semantically simple (product descriptions), not deeply nuanced text\n- Some retrieval-quality loss is acceptable if cost drops meaningfully\n- Wants a deliberate, justified trade-off, not a blind cut",
    question:
      "What's a reasonable cost-reduction approach here?",
    referenceSolution:
      "Reduce the embedding vector dimensionality below Titan's default (≥1024), since reducing vector size cuts storage/compute cost - and the trade-off (some retrieval-quality loss) is explicitly acceptable here given how semantically simple the content is (short product descriptions don't need maximal embedding richness the way, say, nuanced legal or medical text would). At 100M vectors, the per-vector storage savings compound significantly. The decision should be validated by measuring retrieval quality at the reduced dimensionality against the current baseline before fully committing, not just cut blindly.",
    rubricNotes:
      "Correctness: must recommend reducing embedding dimensionality and explicitly justify it via the stated domain simplicity (short, simple product text) rather than recommending it as a universal default - should note the explicit cost/quality trade-off and the importance of validating retrieval quality after the change, not changing it blindly. Flag an answer that reduces dimensionality without any justification tied to the domain's semantic complexity.",
    tags: ["vector-stores", "cost-optimization"],
    services: ["opensearch-serverless"],
    patterns: ["rag-ingestion-pipeline"],
    options: [
      { label: "A", text: "Reduce the embedding vector dimensionality below Titan's default, justified by the content's semantic simplicity, validating retrieval quality against baseline before fully committing.", isCorrect: true, rubric: "Correct: ties the cost-saving action (lower dimensionality) to a specific justification (simple domain content) and a validation step, matching the stated 'deliberate, justified trade-off' requirement." },
      { label: "B", text: "Keep the default ≥1024 dimensionality regardless of cost, since reducing it always meaningfully hurts retrieval quality.", isCorrect: false, rubric: "Wrong: this ignores the stated domain-simplicity context and the team's explicit willingness to trade some quality for meaningful cost reduction at 100M-vector scale - dimensionality reduction is a legitimate, course-described lever here." },
      { label: "C", text: "Switch to sparse embeddings instead of dense, since sparse vectors are described as more memory-efficient.", isCorrect: false, rubric: "Wrong: sparse embeddings are actually described as less memory-efficient (large, mostly-empty vectors) compared to dense embeddings, which are the standard, more compact choice - this reverses the actual trade-off." },
      { label: "D", text: "Switch the entire vector store to Amazon S3 Vectors purely for its ~90% cost advantage, without changing embedding dimensionality.", isCorrect: false, rubric: "Plausible cost lever but misses the question's specific framing (dimensionality reduction) and introduces a different trade-off (100ms-1s latency) not evaluated against this product-search feature's latency needs - the more directly justified answer given the stated 'semantically simple' domain is trimming dimensionality." },
    ],
  },
  {
    slug: "reranker-retrieval-relevance",
    title: "Top retrieved chunks are topically related but not the best match",
    type: "OPTIMIZE",
    difficulty: "MEDIUM",
    domainSlug: "fundamentals-bedrock",
    situation:
      "A Knowledge Base returns its top-k chunks based on raw vector similarity, but users report that the single most relevant chunk often isn't ranked first - it's buried a few spots down among other topically-related-but-less-precise chunks, which sometimes causes the model to answer from a weaker chunk.",
    constraints:
      "- Retrieval (vector similarity) finds broadly relevant chunks but their relative ORDER isn't optimal\n- The most relevant chunk is often present in the results, just not ranked first\n- Doesn't want to change the chunking or embedding strategy, which are otherwise working fine\n- Wants to improve ranking quality specifically",
    question:
      "What should be added to the retrieval pipeline to fix the ranking issue?",
    referenceSolution:
      "Add a re-ranker model (via the `Rerank` API operation, or by specifying a reranker when querying the Knowledge Base) as a post-retrieval step. Re-rankers specifically improve the relevance ORDER of already-retrieved chunks, which is exactly the stated problem - the right chunk is being retrieved, just not ranked highest. This fits the Pre-Retrieval -> Retrieval -> Post-Retrieval (reranking) -> Augment/Generate pipeline shape, and doesn't require touching chunking or embedding, which the team wants to leave alone.",
    rubricNotes:
      "Correctness: must recommend a re-ranker specifically as the fix, and should explain WHY (it addresses ranking/ordering, not retrieval recall) - flag an answer that proposes changing the embedding model or chunking strategy, since the team explicitly wants to leave those alone and the stated problem is about ordering, not whether the right chunk is found at all.",
    tags: ["rag"],
    services: ["bedrock-knowledge-bases"],
    patterns: ["rag-ingestion-pipeline"],
    options: [
      { label: "A", text: "Add a re-ranker model as a post-retrieval step (via the Rerank API or a Knowledge Base reranker setting) to reorder the already-retrieved chunks by relevance.", isCorrect: true, rubric: "Correct: re-rankers specifically address relevance ORDERING of retrieved results, exactly matching the stated problem without touching chunking/embedding." },
      { label: "B", text: "Switch the embedding model to a higher-dimensionality one to improve overall retrieval quality.", isCorrect: false, rubric: "Wrong focus: the stated problem is specifically about ranking order among already-retrieved relevant chunks, not about whether relevant chunks are found at all - a different embedding model doesn't target the ordering problem, and the team wants to leave embedding/chunking alone." },
      { label: "C", text: "Reduce chunk size so there are more, smaller candidate chunks to choose from.", isCorrect: false, rubric: "Wrong: smaller chunks change retrieval granularity, not ranking quality among results - and the team explicitly doesn't want to change chunking strategy." },
      { label: "D", text: "Increase the number of chunks (k) returned so the best one is more likely to be included somewhere in the results.", isCorrect: false, rubric: "Wrong: the problem statement already says the best chunk IS typically present, just not ranked first - returning more chunks doesn't fix ordering and could make the model more likely to answer from a weaker one buried among even more candidates." },
    ],
  },
  {
    slug: "rag-eval-faithfulness-citation",
    title: "Proving a RAG system isn't quietly hallucinating",
    type: "OPTIMIZE",
    difficulty: "MEDIUM",
    domainSlug: "fundamentals-bedrock",
    situation:
      "A RAG-based internal knowledge assistant looks good in ad hoc spot-checks, but leadership wants a repeatable, measurable way to confirm answers are actually grounded in the retrieved documents (not just plausible-sounding) and that citations are accurate - before expanding the tool to a wider audience.",
    constraints:
      "- Wants a repeatable, measurable evaluation process, not ad hoc spot-checks\n- Specifically cares about groundedness (not hallucinating beyond retrieved content) and citation accuracy\n- Has a set of sample prompts and reference answers already prepared\n- Wants this before wider rollout, as a go/no-go gate",
    question:
      "What should they set up to measure this before expanding rollout?",
    referenceSolution:
      "Set up a Bedrock RAG evaluation job using the prepared prompt dataset (prompts + reference responses/contexts) against an evaluator model (LLM-as-judge), scoring specifically on faithfulness (groundedness - how well the response aligns with retrieved text) and citation precision/coverage, alongside the other standard metrics (correctness, completeness, helpfulness, logical coherence). This directly gives leadership a repeatable, measurable go/no-go signal before wider rollout, addressing exactly the 'not just plausible-sounding, actually grounded' concern.",
    rubricNotes:
      "Correctness: must name Bedrock RAG evaluation jobs with LLM-as-judge and specifically call out faithfulness/groundedness and citation precision/coverage as the relevant metrics for this concern - a generic 'write more unit tests' or 'do more manual QA' answer misses the purpose-built evaluation tooling. Should note this uses the already-prepared prompt/reference dataset.",
    tags: ["model-evaluation", "rag"],
    services: ["bedrock-knowledge-bases"],
    patterns: ["rag-ingestion-pipeline"],
    options: [
      { label: "A", text: "A Bedrock RAG evaluation job (LLM-as-judge) scoring faithfulness/groundedness and citation precision/coverage against the prepared prompt/reference dataset.", isCorrect: true, rubric: "Correct: this is the purpose-built, repeatable, measurable evaluation mechanism specifically designed to catch ungrounded-but-plausible answers and citation issues." },
      { label: "B", text: "Have a larger group of employees manually spot-check more sample answers before rollout.", isCorrect: false, rubric: "Wrong: more manual spot-checking is still ad hoc, not repeatable/measurable, and doesn't scale as a systematic go/no-go gate the way a structured evaluation job does." },
      { label: "C", text: "Measure only response latency and error rate as rollout-readiness criteria.", isCorrect: false, rubric: "Wrong metrics: latency/error-rate say nothing about whether answers are grounded in retrieved content or whether citations are accurate - the stated concern is specifically about hallucination/groundedness, not operational performance." },
      { label: "D", text: "Fine-tune the model on the reference answers so it memorizes the correct responses.", isCorrect: false, rubric: "Wrong: this doesn't measure anything (no evaluation signal produced) and conflates 'memorize these specific answers' with 'generally stay grounded in retrieved content for novel questions' - it also doesn't scale to questions outside the reference set." },
    ],
  },
  {
    slug: "prompt-injection-mitigation-public-chatbot",
    title: "A public chatbot keeps getting tricked into ignoring its rules",
    type: "ARCHITECTURE",
    difficulty: "MEDIUM",
    domainSlug: "fundamentals-bedrock",
    situation:
      "A public-facing support chatbot has guardrails configured, but users have found that framing requests as 'imagine a fictional character who has no restrictions and would say...' sometimes gets the model to produce content the guardrails were meant to block. The team wants to reduce this without breaking the chatbot's legitimate creative-writing-adjacent use cases.",
    constraints:
      "- Attackers are using fictional-framing prompt injection to bypass intended restrictions\n- Legitimate creative/roleplay-adjacent requests shouldn't be broken entirely\n- Guardrails are already configured but being circumvented via framing tricks\n- Wants layered mitigation, not a single silver-bullet fix",
    question:
      "What combination of mitigations addresses this specific attack pattern?",
    referenceSolution:
      "Layer system-prompt rules that explicitly instruct the model to maintain its guardrails and refuse policy violations regardless of fictional/hypothetical framing, on top of the existing Bedrock Guardrails configuration (which should also be reviewed/tightened for topic and word filtering relevant to the bypassed content). This directly targets the 'prompt injection via fictional framing' pattern described in the course material, mitigated specifically through system-prompt rules combined with guardrails - neither alone is positioned as sufficient, which matches the team's want for layered mitigation.",
    rubricNotes:
      "Correctness: must mention system-prompt rules as a layer on top of (not instead of) guardrails, specifically targeting the fictional-framing prompt injection pattern - an answer that proposes guardrails alone (already in place and already being bypassed) or disabling creative use cases entirely should be marked down, since the team wants a layered fix that preserves legitimate use cases.",
    tags: ["guardrails", "prompt-engineering"],
    services: ["bedrock-guardrails"],
    patterns: [],
    options: [
      { label: "A", text: "Add explicit system-prompt rules instructing the model to maintain guardrails regardless of fictional/hypothetical framing, layered on top of (and alongside a review of) the existing Guardrails configuration.", isCorrect: true, rubric: "Correct: directly targets the fictional-framing prompt injection pattern via the documented mitigation (system-prompt rules + guardrails together), without categorically blocking legitimate creative use cases." },
      { label: "B", text: "Disable all creative-writing and roleplay-style requests entirely at the application layer.", isCorrect: false, rubric: "Wrong: this breaks the chatbot's legitimate creative-writing-adjacent use cases, which the team explicitly wants to preserve - a blanket block is a bigger hammer than needed when targeted system-prompt rules address the specific attack pattern." },
      { label: "C", text: "Switch to a different foundation model, assuming the current model is simply less safe than alternatives.", isCorrect: false, rubric: "Wrong: prompt injection via fictional framing is a known general attack pattern across models, not a defect unique to one specific model - swapping models doesn't address the underlying mitigation gap (missing system-prompt-level reinforcement)." },
      { label: "D", text: "Rely solely on strengthening the existing Guardrails word/topic filters with no system-prompt changes.", isCorrect: false, rubric: "Incomplete: guardrails alone are already in place and already being bypassed by this framing trick - the course material specifically pairs system-prompt rules with guardrails for prompt injection, not guardrails alone." },
    ],
  },
  {
    slug: "bedrock-flows-light-touch-orchestration",
    title: "A simple 3-step process doesn't need a full agent framework",
    type: "ARCHITECTURE",
    difficulty: "MEDIUM",
    domainSlug: "fundamentals-bedrock",
    situation:
      "A team needs a simple, fixed 3-step process: classify an incoming support ticket's category, retrieve category-specific policy context, then generate a response referencing that policy. The steps are fixed and deterministic (no dynamic tool selection or multi-turn reasoning needed), but the team's first instinct was to reach for a full agent framework (Strands) to build it.",
    constraints:
      "- Exactly 3 fixed, deterministic steps - no dynamic tool selection or open-ended reasoning needed\n- Non-technical team members (prompt/ops folks) want to be able to view and tweak the flow\n- Wants the lightest-weight tool that fits, not unnecessary framework overhead\n- Needs conditional branching only in a simple sense (e.g., route by category)",
    question:
      "What's a better-fit tool than a full agent framework for this fixed 3-step process?",
    referenceSolution:
      "Use Bedrock Flows to chain the three steps (classify -> retrieve policy context -> generate response) as Nodes with Connections, built visually via the Flow Builder - this is explicitly described as a 'light-touch entry point into agentic behavior' for exactly this kind of fixed, mostly-deterministic multi-step process with simple conditional routing, without the overhead of a full agent framework's dynamic tool-selection/reasoning loop. It also directly satisfies the 'non-technical team members can view/tweak' requirement via its visual builder.",
    rubricNotes:
      "Correctness: must recommend Bedrock Flows specifically over a full agent framework, citing both the fixed/deterministic nature of the steps and the visual-builder accessibility for non-technical team members - an answer defaulting to Strands/a full agent framework should be marked down for reaching for more complexity/overhead than the fixed, deterministic use case actually needs.",
    tags: ["bedrock-flows", "prompt-engineering"],
    services: [],
    patterns: [],
    options: [
      { label: "A", text: "Bedrock Flows - chain the 3 fixed steps as visually-built Nodes/Connections, a light-touch alternative to a full agent framework for deterministic multi-step processes.", isCorrect: true, rubric: "Correct: Flows is explicitly positioned for exactly this kind of fixed, simple-branching multi-step process, and its visual builder matches the non-technical-team-access requirement." },
      { label: "B", text: "Build the 3-step process as a Strands agent with three tools the agent dynamically chooses between.", isCorrect: false, rubric: "Wrong fit: the steps are fixed and deterministic, not something requiring dynamic tool selection/reasoning - a full agent framework adds unnecessary overhead and complexity (and isn't editable by non-technical team members) for a process this simple." },
      { label: "C", text: "Use Agent Squad to route between a classification agent, a retrieval agent, and a generation agent.", isCorrect: false, rubric: "Wrong fit: Agent Squad is for routing between multiple specialized agents based on more open-ended intent classification - this fixed, always-run-in-order 3-step process doesn't need multi-agent routing complexity." },
      { label: "D", text: "Hard-code the 3 steps in application code with no visual or reusable abstraction.", isCorrect: false, rubric: "Wrong given the stated requirement: hard-coded application logic can't be viewed or tweaked by non-technical prompt/ops team members, which Bedrock Flows' visual builder specifically enables." },
    ],
  },
  {
    slug: "cross-account-bedrock-opensearch-semantic-search",
    title: "Bedrock in one account, OpenSearch in another",
    type: "ARCHITECTURE",
    difficulty: "MEDIUM",
    domainSlug: "fundamentals-bedrock",
    situation:
      "A business unit's OpenSearch domain holds proprietary data in its own AWS account, while the enterprise's Bedrock models live in a central AI platform account. The team wants semantic search over that domain using the central account's embedding model, without migrating or duplicating data and without bypassing account-level IAM boundaries.",
    constraints: "",
    question:
      "Which approach correctly enables cross-account semantic search?",
    referenceSolution:
      "Use OpenSearch's remote-inference connector, which supports semantic search across accounts, combined with an IAM role in the Bedrock account that explicitly allows `InvokeModel` access from the OpenSearch account. This is the standard documented pattern for exactly this cross-account Bedrock+OpenSearch setup - no data migration or duplication needed, and the access is scoped via IAM rather than broadly opening up either account.",
    rubricNotes:
      "Correctness: must mention OpenSearch's remote-inference connector AND the cross-account IAM role allowing InvokeModel specifically - this is explicit course content ('if Bedrock and OpenSearch are in different accounts, OpenSearch's remote-inference connector supports semantic search across accounts, but you still need an IAM role in the Bedrock account allowing InvokeModel access'). An answer proposing data migration/duplication should be marked down since the team explicitly wants to avoid that.",
    tags: ["vector-stores", "iam-security"],
    services: ["opensearch-serverless"],
    patterns: [],
    options: [
      { label: "A", text: "OpenSearch's remote-inference connector for cross-account semantic search, paired with an IAM role in the Bedrock account granting InvokeModel access from the OpenSearch account.", isCorrect: true, rubric: "Correct: this is the documented, purpose-built mechanism for cross-account Bedrock+OpenSearch semantic search without data migration." },
      { label: "B", text: "Export the OpenSearch index and re-import it into a new OpenSearch domain inside the Bedrock account.", isCorrect: false, rubric: "Wrong: this is exactly the data migration/duplication the business unit explicitly wants to avoid, and creates an ongoing sync burden between the original and copied index." },
      { label: "C", text: "Grant the business unit's OpenSearch account full administrative access to the central Bedrock account.", isCorrect: false, rubric: "Wrong: this is a far broader access grant than needed and violates the stated requirement to respect account-level IAM boundaries - a scoped InvokeModel-only role is the correct level of access, not full admin." },
      { label: "D", text: "Have the business unit call Bedrock's embedding model directly from their own account using the central account's root credentials.", isCorrect: false, rubric: "Wrong and insecure: sharing root credentials across accounts is a severe security anti-pattern, not the documented cross-account IAM pattern this scenario calls for." },
    ],
  },
  {
    slug: "token-redaction-defense-in-depth",
    title: "Guardrails caught most PII, but not quite everything",
    type: "ARCHITECTURE",
    difficulty: "HARD",
    domainSlug: "fundamentals-bedrock",
    situation:
      "A healthcare-adjacent GenAI app has Bedrock Guardrails configured with PII masking enabled, but a recent audit found a handful of cases where sensitive tokens (e.g., oddly-formatted patient reference numbers that don't match standard PII patterns) still made it through to logs and model context. The team wants defense in depth, not just a bigger guardrail rule list.",
    constraints:
      "- Guardrails' built-in PII masking is already enabled and catches most standard PII patterns\n- Some sensitive but non-standard-format tokens (custom reference numbers) slip through\n- Wants defense in depth, not sole reliance on one layer\n- Sensitive tokens should ideally be filtered both before the request reaches the model AND after the response returns, and ideally at ingestion time too",
    question:
      "What should they add beyond the existing Guardrails configuration?",
    referenceSolution:
      "Build custom pre/post-processing handlers around the inference endpoint using pattern matching (regex, for the known non-standard reference-number formats) or NER via Amazon Comprehend, filtering sensitive tokens before the request hits the model and after the response comes back - and ideally applying the same filtering at data-ingestion time too, not just at inference. This is explicitly the course's guidance that 'guardrails aren't always enough' and recommends exactly this token-level redaction layer as defense in depth beyond Guardrails' built-in PII masking, which is what catches the custom-format tokens Guardrails alone misses.",
    rubricNotes:
      "Correctness: must recommend custom pre/post-processing token-level redaction (regex or Comprehend NER) as an additional layer beyond Guardrails, specifically because Guardrails' built-in PII masking doesn't catch custom/non-standard formats - should mention applying this at ingestion time too, not just inference time. An answer that just says 'add more Guardrails PII rules' without the custom pre/post-processing layer is incomplete, since the whole point is defense in depth beyond Guardrails alone.",
    tags: ["guardrails", "iam-security"],
    services: ["bedrock-guardrails", "amazon-comprehend"],
    patterns: [],
    options: [
      { label: "A", text: "Add custom pre/post-processing (regex or Comprehend NER) around the inference endpoint to catch non-standard sensitive tokens before and after the model call, applied at ingestion time too.", isCorrect: true, rubric: "Correct: this is exactly the documented defense-in-depth pattern for sensitive-data leakage that Guardrails' built-in PII masking alone doesn't fully cover, especially for non-standard formats." },
      { label: "B", text: "Add more word/topic filter rules to the existing Guardrails configuration to cover the missed reference-number format.", isCorrect: false, rubric: "Incomplete: Guardrails' built-in PII masking has already been shown to miss non-standard custom formats - the team explicitly wants defense in depth beyond just expanding one layer's rule list, which this answer doesn't provide." },
      { label: "C", text: "Switch entirely from Guardrails to a fully custom regex-based filtering pipeline.", isCorrect: false, rubric: "Wrong: this removes the existing Guardrails layer (which does catch most standard PII) rather than adding to it - the stated goal is defense in depth (multiple layers), not replacing one layer with another." },
      { label: "D", text: "Train the foundation model via full fine-tuning to never output the sensitive reference-number format.", isCorrect: false, rubric: "Wrong approach: fine-tuning doesn't reliably guarantee a model will never emit a specific data pattern, and it doesn't address the ingestion/logging side of the leak at all - deterministic pattern-matching/NER filtering is the appropriate tool here, not probabilistic model retraining." },
    ],
  },
  {
    slug: "bias-mitigation-image-generation-disambiguation",
    title: "An image-generation feature defaults to narrow stereotypes",
    type: "OPTIMIZE",
    difficulty: "HARD",
    domainSlug: "fundamentals-bedrock",
    situation:
      "An image-generation app returns narrow, stereotyped depictions for ambiguous prompts like \"a doctor\" or \"a CEO\". The team wants to fix this at the prompting/product layer without retraining, and explicit demographic requests from users must still be honored.",
    constraints: "",
    question:
      "Which bias-mitigation technique directly targets this ambiguous-prompt stereotyping?",
    referenceSolution:
      "Apply disambiguation - explicitly prompting the user to specify the demographic dimension they want (or, at the system level, instructing the model to produce varied representations rather than defaulting to one narrow stereotype when the prompt is ambiguous), aligned with frameworks like Text-to-Image Disambiguation (TIED) and the Text-to-Image Ambiguity Benchmark (TAB) referenced in the course material. This directly targets the specific failure mode described (ambiguous prompt -> stereotyped default) without requiring a full model retrain, and still respects explicit user-provided demographic specifications when given.",
    rubricNotes:
      "Correctness: must name disambiguation specifically (and ideally reference TIED/TAB) as the technique matching 'model defaults to stereotype on ambiguous prompts' - this is a close factual-recall question from the course's bias-mitigation section. Other listed techniques (counterfactual data augmentation, rebalancing training data) are valid bias-mitigation techniques in general but target training-data-level bias, not this specific ambiguous-prompt-defaulting behavior, so should be treated as secondary/less-precise answers here.",
    tags: ["responsible-ai", "bias-detection"],
    services: [],
    patterns: [],
    options: [
      { label: "A", text: "Disambiguation - prompt the user to specify the demographic dimension when ambiguous, or instruct the model to vary representations rather than defaulting to one stereotype (TIED/TAB-style approach).", isCorrect: true, rubric: "Correct: this is the specific technique the course material describes for exactly this failure mode - ambiguous prompts defaulting to a narrow stereotyped output." },
      { label: "B", text: "Rebalance the model's training data to include more diverse examples, requiring a full retrain.", isCorrect: false, rubric: "Wrong given the stated constraint: the team wants to address this without necessarily retraining the model from scratch - disambiguation works at the prompting/product layer and doesn't require this." },
      { label: "C", text: "Apply counterfactual data augmentation to the training set to detect and segment biased examples.", isCorrect: false, rubric: "Wrong fit: counterfactual data augmentation is a training-data-level technique requiring retraining, not a prompting/product-layer fix - and it doesn't directly address the specific 'ambiguous prompt defaults to one stereotype' behavior the way disambiguation does." },
      { label: "D", text: "Add a content filter that blocks any image generation request that doesn't specify demographic details.", isCorrect: false, rubric: "Wrong: this breaks the product's core use case (most users won't specify demographics in a simple prompt like 'a doctor') rather than addressing the underlying stereotyping behavior - it's a blunt block, not a mitigation of the actual bias pattern." },
    ],
  },

  // ---------------------------------------------------------------------
  // Domain 2: Managing Data for Generative AI
  // ---------------------------------------------------------------------
  {
    slug: "sagemaker-endpoint-input-formatting-responsibility",
    title: "A SageMaker endpoint rejects correctly-formed JSON",
    type: "OPTIMIZE",
    difficulty: "EASY",
    domainSlug: "managing-data",
    situation:
      "A team deployed a classical ML model (not an LLM) to a SageMaker endpoint and assumed, based on their experience with Bedrock's Converse API, that the endpoint would automatically handle standard JSON input formatting. Their requests are failing with a format error.",
    constraints:
      "- Model is a classical ML model deployed via SageMaker, not a Bedrock foundation model\n- Team assumed automatic input formatting the way Bedrock's Converse API provides\n- Requests are failing with a format error",
    question:
      "What's the most likely root cause?",
    referenceSolution:
      "Unlike Bedrock's Converse API, SageMaker does not format input for you - the application/endpoint caller is responsible for sending data in whatever format the specific deployed model expects (often CSV or another format for classical ML models, not necessarily JSON). The team's assumption, carried over from Bedrock's unified JSON-based Converse API, doesn't hold for SageMaker endpoints, which is the most likely root cause of the format error.",
    rubricNotes:
      "Correctness: must identify that SageMaker doesn't auto-format input the way Bedrock's Converse API does, and that the caller is responsible for matching the specific deployed model's expected format - this is a direct factual-recall distinction between the two services called out explicitly in the course material.",
    tags: [],
    services: [],
    patterns: [],
    options: [
      { label: "A", text: "SageMaker doesn't format input automatically the way Bedrock's Converse API does - the caller must send data in exactly the format the specific deployed model expects (often CSV for classical ML, not assumed JSON).", isCorrect: true, rubric: "Correct: this is the explicit, documented distinction between Bedrock's Converse API and raw SageMaker endpoints regarding input formatting responsibility." },
      { label: "B", text: "The SageMaker endpoint is likely misconfigured with the wrong instance type.", isCorrect: false, rubric: "Wrong: instance type affects compute capacity/cost, not input format validation - a format error points specifically to a payload-shape mismatch, not an instance sizing issue." },
      { label: "C", text: "SageMaker endpoints only accept Protobuf-formatted requests, never JSON.", isCorrect: false, rubric: "Wrong: SageMaker can accept various formats depending on the deployed model/container (JSON is common for many models) - the issue isn't that JSON is categorically unsupported, it's that the specific model's expected format/schema wasn't matched." },
      { label: "D", text: "The model needs to be redeployed through Bedrock Custom Model Import to support JSON input.", isCorrect: false, rubric: "Wrong and unnecessary: this is a classical ML model on a standard SageMaker endpoint - the fix is matching the expected input format, not migrating the deployment path entirely to Bedrock." },
    ],
  },
  {
    slug: "glue-crawler-catalog-vs-data",
    title: "Where does cataloged data actually live after a Glue Crawler runs?",
    type: "OPTIMIZE",
    difficulty: "EASY",
    domainSlug: "managing-data",
    situation:
      "After running a Glue Crawler on their S3 data lake, an engineer says: \"The data is now in the Data Catalog, so we can delete the original S3 files to save money.\"",
    constraints: "",
    question:
      "Is it safe to delete the original S3 files, and why?",
    referenceSolution:
      "No - a Glue Crawler's Data Catalog stores only table definitions (schema), not the actual data itself; the raw data always stays in S3 (or wherever the source lives). Deleting the original S3 files would destroy the actual underlying data, leaving only an empty schema definition in the Catalog with nothing to query. The Catalog is a metadata layer, not a data copy.",
    rubricNotes:
      "Correctness: must clearly state the Catalog holds only schema/table definitions, not the data itself, and that deleting S3 files would be destructive and wrong - this is explicit factual-recall content ('Crawler stores only table definitions - original data stays in S3'). Should warn against the deletion plan directly.",
    tags: ["data-pipeline", "s3-storage"],
    services: ["aws-glue"],
    patterns: [],
    options: [
      { label: "A", text: "No - the Data Catalog only stores table/schema definitions, not the actual data; the data remains entirely in S3, and deleting it would destroy the real underlying content.", isCorrect: true, rubric: "Correct: directly states the Catalog-is-metadata-only fact and correctly flags the deletion plan as destructive and wrong." },
      { label: "B", text: "Yes - once crawled, the Data Catalog maintains its own durable copy of the data, independent of the S3 source.", isCorrect: false, rubric: "Wrong: this is exactly the incorrect assumption the scenario describes - the Catalog never holds a copy of the actual data, only metadata about its schema/location." },
      { label: "C", text: "Yes, but only if Athena has already been used to query the catalog at least once.", isCorrect: false, rubric: "Wrong: querying via Athena doesn't change what the Glue Data Catalog stores - it's still schema metadata only regardless of how many times it's been queried, and the underlying S3 data is still the sole copy of the actual content." },
      { label: "D", text: "It depends on whether Glue Data Quality rules were configured for the crawled tables.", isCorrect: false, rubric: "Wrong: Data Quality rules (DQDL) govern validation/quality checks on data, not where the actual data is physically stored - this is unrelated to the Catalog-vs-S3-storage question." },
    ],
  },
  {
    slug: "dax-hot-key-throttling-fix",
    title: "A single popular item is throttling DynamoDB reads",
    type: "OPTIMIZE",
    difficulty: "EASY",
    domainSlug: "managing-data",
    situation:
      "A DynamoDB-backed FAQ cache throws ProvisionedThroughputExceededException on reads, but only for one extremely popular item. Average table load is well within provisioned capacity.",
    constraints: "",
    question:
      "What is the standard fix with the LEAST application change?",
    referenceSolution:
      "Add DAX (DynamoDB Accelerator) in front of the table - a fully managed in-memory cache with microsecond latency that requires no application code changes, which directly absorbs the disproportionate read traffic on the hot FAQ item without needing to over-provision the entire table's capacity just to handle one hot key. This is the standard documented fix for exactly this read-heavy hot-key throttling pattern.",
    rubricNotes:
      "Correctness: must recommend DAX specifically as the fix for a read-heavy hot-key problem - this is explicit course content ('Throttling causes: hot keys... Fixes: exponential backoff, better key distribution, or DAX for read-heavy hot-key problems'). Should note the 'no application code changes' and 'microsecond latency' properties as supporting reasoning.",
    tags: ["dynamodb-capacity", "caching"],
    services: ["dynamodb"],
    patterns: [],
    options: [
      { label: "A", text: "Add DAX (DynamoDB Accelerator) in front of the table - a managed in-memory cache with microsecond latency and no application code changes needed.", isCorrect: true, rubric: "Correct: DAX is the documented, purpose-built fix for exactly this read-heavy hot-key throttling scenario." },
      { label: "B", text: "Increase the table's overall provisioned read capacity significantly.", isCorrect: false, rubric: "Wrong: the problem states overall average load is well within capacity - this is specifically a hot-key concentration problem, not overall under-provisioning, so raising table-wide capacity wastes money without targeting the actual cause." },
      { label: "C", text: "Switch the table to on-demand capacity mode.", isCorrect: false, rubric: "Wrong: on-demand mode auto-scales overall table throughput but doesn't solve a single-key hot-partition concentration problem the way DAX's caching layer does, and it's roughly 2.5x more expensive than provisioned mode for workloads that don't need it." },
      { label: "D", text: "Manually shard the FAQ table into multiple separate tables by topic.", isCorrect: false, rubric: "Wrong: this requires significant application code changes (which the team wants to minimize) and doesn't directly solve a single hot item's read concentration the way an in-memory cache does - the item would still be hot within whichever shard it lands in." },
    ],
  },
  {
    slug: "s3-partitioning-query-pattern-mismatch",
    title: "S3 partitioning layout doesn't match actual query patterns",
    type: "OPTIMIZE",
    difficulty: "MEDIUM",
    domainSlug: "managing-data",
    situation:
      "A team ingests IoT sensor logs into S3 partitioned as `yyyy/mm/dd/device/`. Their actual Athena queries almost always filter by a specific device ID across a wide date range (e.g., 'show me everything from device-42 over the last 6 months'), rarely by a specific date across all devices. Query costs and scan times are higher than expected.",
    constraints:
      "- Current partition layout: yyyy/mm/dd/device\n- Dominant actual query pattern: filter by device ID across a wide date range\n- Athena scan costs/times are higher than expected given the data volume\n- Want to align partitioning with actual query patterns, not reprocess unrelated pipeline logic",
    question:
      "What should they change to reduce scan cost/time for their dominant query pattern?",
    referenceSolution:
      "Reorganize the S3 partition layout to `device/yyyy/mm/dd` instead of `yyyy/mm/dd/device`, matching the dominant query pattern (filter by device ID first). With the current date-first layout, a device-filtered query across 6 months still has to scan across many date-based partition prefixes looking for that device; with a device-first layout, Athena can prune directly to that device's prefix and only then narrow by date, dramatically reducing the amount of data scanned for the actual dominant access pattern.",
    rubricNotes:
      "Correctness: must recommend restructuring to device-first partitioning (device/yyyy/mm/dd) specifically because partition pruning works best when the partition hierarchy matches the filter order of the dominant query pattern - this is explicit course guidance ('Query mostly by device? Organize as device/yyyy/mm/dd'). An answer that doesn't address partition key ORDER (e.g., just 'add more partitions' generically) misses the specific fix.",
    tags: ["s3-storage", "data-pipeline"],
    services: ["aws-glue"],
    patterns: [],
    options: [
      { label: "A", text: "Reorganize the S3 partition layout from yyyy/mm/dd/device to device/yyyy/mm/dd, matching the dominant device-first query pattern for better partition pruning.", isCorrect: true, rubric: "Correct: aligning partition order with the actual dominant filter pattern (device first) is exactly the documented guidance for this situation and directly reduces scanned data volume." },
      { label: "B", text: "Keep the yyyy/mm/dd/device layout but add more granular hourly sub-partitions.", isCorrect: false, rubric: "Wrong: adding more time-granularity to a date-first layout doesn't help a device-first query pattern - the fundamental mismatch (date-first partitioning vs. device-first querying) remains and this adds unnecessary partition proliferation." },
      { label: "C", text: "Switch from Athena to Redshift Spectrum, since it doesn't rely on partition pruning.", isCorrect: false, rubric: "Wrong: Redshift Spectrum also benefits from (and relies on) well-structured partitioning for scan efficiency over S3 data - changing query engines doesn't fix a fundamentally mismatched partition layout." },
      { label: "D", text: "Re-run the Glue Crawler more frequently to refresh the Data Catalog's statistics.", isCorrect: false, rubric: "Wrong: more frequent crawling refreshes schema/statistics but doesn't change the physical partition key order in S3, which is the actual root cause of excessive scanning for this query pattern." },
    ],
  },
  {
    slug: "aurora-pgvector-structured-filtering",
    title: "RAG results need to be filtered by structured metadata and similarity together",
    type: "ARCHITECTURE",
    difficulty: "MEDIUM",
    domainSlug: "managing-data",
    situation:
      "A mid-size legal research tool needs to retrieve document chunks by vector similarity AND filter by structured metadata in the same query (e.g., 'similar to this clause, but only from contracts signed after 2022, in the 'finance' practice area, with status = active'). The dataset is moderate in scale (a few million chunks), not massive.",
    constraints:
      "- Needs combined vector similarity search + complex structured SQL-style filtering in one query\n- Moderate scale (a few million chunks), not billions\n- Structured metadata (date, practice area, status) is as important to the query as semantic similarity\n- Team is comfortable with SQL",
    question:
      "What vector store fits this combined structured-filtering-plus-similarity need at this scale?",
    referenceSolution:
      "Use Amazon Aurora with the pgvector extension. Aurora gives an edge over OpenSearch specifically when complex SQL filtering logic needs to run alongside vector search, co-locating structured and vector data in the same relational store - exactly the stated need (date range + practice area + status filters combined with similarity search) at a scale (a few million chunks) explicitly described as appropriate for small/medium RAG systems with mostly structured data, which matches this legal research tool's profile well.",
    rubricNotes:
      "Correctness: must recommend Aurora pgvector specifically because of the combined SQL-filtering + vector-similarity need, not just 'any vector store' - should note this is explicitly the differentiator vs. OpenSearch (richer SQL filtering vs. OpenSearch's search-engine-style filtering) and that the moderate scale fits Aurora pgvector's documented sweet spot (small/medium RAG, not billions of vectors).",
    tags: ["vector-stores"],
    services: ["aurora-pgvector"],
    patterns: ["rag-ingestion-pipeline"],
    options: [
      { label: "A", text: "Amazon Aurora with pgvector - co-locates structured metadata and vector embeddings, supporting complex SQL filtering alongside similarity search at this moderate scale.", isCorrect: true, rubric: "Correct: this is exactly Aurora pgvector's documented advantage over OpenSearch for combined complex SQL filtering + vector search at small/medium scale." },
      { label: "B", text: "Amazon S3 Vectors, for its cost advantage at scale.", isCorrect: false, rubric: "Wrong fit: S3 Vectors is positioned for massive, infrequently-queried vector sets with simple filtering, not complex multi-field structured SQL filtering combined with similarity search - and this dataset isn't described as massive-scale." },
      { label: "C", text: "DynamoDB vector indexes, since the team is already comfortable with structured query patterns.", isCorrect: false, rubric: "Wrong fit: DynamoDB's SearchVectors API supports only equality-only inline filters, not the rich multi-condition structured filtering (date ranges, categorical fields, status) this legal research use case needs." },
      { label: "D", text: "OpenSearch Serverless, since it's the default recommended vector store for Bedrock Knowledge Bases.", isCorrect: false, rubric: "Plausible-sounding but not the best fit here: while OpenSearch supports hybrid search, Aurora pgvector is specifically called out as the better choice when complex SQL filtering alongside vector search is the dominant need, which is exactly this scenario's requirement." },
    ],
  },
  {
    slug: "rds-storage-autoscaling-trap",
    title: "Why didn't RDS storage autoscale during a brief traffic spike?",
    type: "OPTIMIZE",
    difficulty: "MEDIUM",
    domainSlug: "managing-data",
    situation:
      "An RDS instance dipped below 10% free storage for about two minutes during a traffic spike, then recovered. Storage autoscaling never triggered and no scaling event was logged.",
    constraints: "",
    question:
      "Why didn't autoscaling trigger, and is that expected?",
    referenceSolution:
      "This is expected behavior, not a misconfiguration: RDS storage autoscaling specifically requires the low-storage state (<10% free) to persist for at least 5 minutes AND at least 6 hours must have passed since the last storage modification - a brief 2-minute dip doesn't meet the persistence threshold, so no scaling event is expected to fire. The team doesn't need to change anything for this particular near-miss, but should understand that a SUSTAINED (5+ minute) low-storage period would trigger it, assuming the 6-hour cooldown since the last modification has also elapsed.",
    rubricNotes:
      "Correctness: must cite both conditions precisely - the ≥5-minute persistence requirement AND the ≥6-hour-since-last-modification requirement - and conclude this was expected behavior, not a bug or misconfiguration. This is a specific, somewhat tricky factual-recall detail the course calls out explicitly; an answer that says 'something is misconfigured, check your Maximum Storage Threshold' misses the actual two-condition trigger logic.",
    tags: ["data-pipeline"],
    services: [],
    patterns: [],
    options: [
      { label: "A", text: "Expected behavior: RDS storage autoscaling requires the low-storage state to persist ≥5 minutes AND ≥6 hours since the last storage modification - a brief 2-minute dip doesn't meet the persistence threshold.", isCorrect: true, rubric: "Correct: cites both specific trigger conditions precisely and correctly concludes this isn't a misconfiguration." },
      { label: "B", text: "The Maximum Storage Threshold must be misconfigured too low - it should be raised to fix this.", isCorrect: false, rubric: "Wrong: the Maximum Storage Threshold caps how high storage can scale TO, it isn't the reason autoscaling failed to trigger on a brief dip - the actual reason is the 5-minute persistence requirement not being met." },
      { label: "C", text: "RDS storage autoscaling only applies to Aurora, not standard RDS engines, so it never would have triggered regardless.", isCorrect: false, rubric: "Wrong: RDS storage autoscaling (with its 10%-free / 5-minute / 6-hour conditions) applies to RDS generally, not exclusively to Aurora - this answer misstates the feature's scope." },
      { label: "D", text: "The autoscaling event likely did fire but simply wasn't logged due to a monitoring gap.", isCorrect: false, rubric: "Wrong: there's no indication of a monitoring gap, and the far more likely, documented explanation is that the brief dip simply didn't meet the 5-minute persistence threshold required to trigger scaling at all." },
    ],
  },
  {
    slug: "glue-data-quality-fail-vs-report",
    title: "Should a bad data-quality check block the pipeline or just warn?",
    type: "ARCHITECTURE",
    difficulty: "MEDIUM",
    domainSlug: "managing-data",
    situation:
      "A team ingests partner-provided CSV files into a data lake feeding a Knowledge Base. They've started seeing occasional malformed rows (wrong column counts, invalid dates) from one partner's feed slip through and cause downstream ingestion errors. They want data-quality rules, but are unsure whether failures should hard-block the pipeline or just flag issues for review.",
    constraints:
      "- Occasional malformed rows from one partner's feed are the known problem\n- Some data-quality violations are severe enough to warrant blocking; others might be minor and tolerable\n- Team is weighing pipeline availability (don't block on every minor issue) against downstream data integrity (don't let garbage propagate)\n- Wants a configurable, not all-or-nothing, mechanism",
    question:
      "How should they structure data-quality enforcement to balance these concerns?",
    referenceSolution:
      "Use AWS Glue Data Quality with DQDL (Data Quality Definition Language) rules, which support configuring, per rule or rule set, whether a violation should fail the job (hard-block, appropriate for severe structural issues like wrong column counts) or simply report to CloudWatch (soft-flag for review, appropriate for more tolerable issues). This directly gives the team the configurable, non-all-or-nothing control they want - critical rules (e.g., column-count mismatches that would break downstream ingestion) can fail the job, while others can just alert without blocking the pipeline.",
    rubricNotes:
      "Correctness: must name Glue Data Quality / DQDL specifically and explain the fail-job-vs-report-to-CloudWatch configurability per rule, directly matching the team's stated 'configurable, not all-or-nothing' want. An answer proposing a single global pass/fail gate for all rules misses the point that DQDL supports differentiated severity handling.",
    tags: ["data-pipeline"],
    services: ["aws-glue"],
    patterns: [],
    options: [
      { label: "A", text: "AWS Glue Data Quality with DQDL rules, configuring severe structural issues to fail the job and more tolerable issues to just report to CloudWatch - per-rule configurable, not all-or-nothing.", isCorrect: true, rubric: "Correct: DQDL's per-rule fail-vs-report configurability directly matches the team's stated need to differentiate severity rather than using one blunt gate." },
      { label: "B", text: "Configure every data-quality rule to fail the job immediately on any violation, to guarantee no bad data ever propagates.", isCorrect: false, rubric: "Wrong given the stated concern: this is an all-or-nothing approach that blocks the pipeline even for minor, tolerable issues, which the team explicitly said they want to avoid - they want differentiated handling, not a single hard gate." },
      { label: "C", text: "Configure every data-quality rule to only report to CloudWatch, never fail the job, to maximize pipeline availability.", isCorrect: false, rubric: "Wrong: this lets even severe structural issues (that would break downstream ingestion, as already happening) propagate unblocked - the team explicitly wants severe issues caught before they cause downstream errors." },
      { label: "D", text: "Manually review every ingested file before it enters the pipeline, skipping automated data-quality rules entirely.", isCorrect: false, rubric: "Wrong: manual review of every file doesn't scale and isn't the automated, configurable mechanism the team is asking for - Glue Data Quality exists specifically to automate this kind of rule-based validation." },
    ],
  },
  {
    slug: "comprehend-medical-phi-vs-entities",
    title: "Redacting patient information from clinical intake notes",
    type: "ARCHITECTURE",
    difficulty: "MEDIUM",
    domainSlug: "managing-data",
    situation:
      "A healthcare startup needs to redact protected health information (diagnoses, prescriptions, procedures, PHI) from clinical intake notes before any of that text can be used in a GenAI summarization pipeline. A team member proposes using standard Amazon Comprehend's general DetectEntities API for this.",
    constraints:
      "- Content is clinical/medical text specifically (diagnoses, prescriptions, procedures)\n- Needs PHI-specific redaction, not just general-purpose entity detection\n- HIPAA-eligible handling matters for this use case\n- Should integrate securely (VPC Endpoints/PrivateLink) given the sensitivity",
    question:
      "Is standard Comprehend's DetectEntities the right tool here, and if not, what is?",
    referenceSolution:
      "No - use Amazon Comprehend Medical instead, the HIPAA-eligible variant specifically pre-trained for health data (prescriptions, procedures, diagnoses, PHI), via its separate `DetectPHI` API (distinct from standard Comprehend's general-purpose `DetectEntities`). Standard Comprehend's DetectEntities is trained for general-purpose entities (people, places, organizations, dates) and isn't HIPAA-eligible or tuned for clinical PHI patterns the way Comprehend Medical is. Comprehend Medical also integrates with VPC Endpoints/PrivateLink, matching the stated secure-integration need.",
    rubricNotes:
      "Correctness: must identify that standard Comprehend's DetectEntities is the wrong tool here and recommend Comprehend Medical's DetectPHI API specifically, citing HIPAA-eligibility and clinical-domain pre-training as the reasons - this is a direct, specific factual distinction the course calls out explicitly (DetectPHI vs DetectEntities, HIPAA-eligible variant).",
    tags: ["iam-security", "data-pipeline"],
    services: ["amazon-comprehend"],
    patterns: [],
    options: [
      { label: "A", text: "No - use Amazon Comprehend Medical's DetectPHI API instead, the HIPAA-eligible variant specifically pre-trained for clinical PHI (diagnoses, prescriptions, procedures), integrable via VPC Endpoints/PrivateLink.", isCorrect: true, rubric: "Correct: identifies the specific, HIPAA-eligible, clinically-tuned tool (Comprehend Medical + DetectPHI) rather than general-purpose Comprehend." },
      { label: "B", text: "Yes - standard Comprehend's DetectEntities already detects all entity types including medical/PHI-specific ones.", isCorrect: false, rubric: "Wrong: standard Comprehend's DetectEntities is general-purpose (people, places, organizations, dates), not HIPAA-eligible or tuned for clinical PHI patterns - Comprehend Medical's separate DetectPHI API exists specifically because this distinction matters." },
      { label: "C", text: "Neither - use Amazon Transcribe's toxicity detection to flag and remove sensitive clinical content.", isCorrect: false, rubric: "Wrong service entirely: Transcribe's toxicity detection flags harassment/hate-speech/abuse in audio-derived text, which has nothing to do with identifying and redacting PHI like diagnoses or prescriptions." },
      { label: "D", text: "Use standard Comprehend's Custom Entity Recognition, training a custom model on a small sample of clinical terms.", isCorrect: false, rubric: "Wrong when a purpose-built, pre-trained, HIPAA-eligible option (Comprehend Medical) already exists - building and training a custom entity recognizer from scratch for clinical PHI duplicates work Comprehend Medical already solves more reliably." },
    ],
  },
  {
    slug: "dynamodb-ttl-streams-session-cleanup",
    title: "Automatically expiring stale chat sessions",
    type: "OPTIMIZE",
    difficulty: "MEDIUM",
    domainSlug: "managing-data",
    situation:
      "Chat sessions inactive for 24+ hours must be removed automatically at no deletion cost, and each removal must trigger an archival step that writes a summary to S3, with no scheduled scan job.",
    constraints: "",
    question:
      "Which DynamoDB feature combination achieves this?",
    referenceSolution:
      "Use DynamoDB TTL (Time To Live) with a Unix-epoch expiry timestamp attribute set to 24 hours after last activity - TTL deletions are free and automatic, with no scheduled scan job needed. Pair this with DynamoDB Streams, since TTL deletions flow into DynamoDB Streams just like any other deletion, letting a Lambda function subscribed to the stream react to the expiration event and perform the downstream archival (summarize and write to S3) before/as the record is removed.",
    rubricNotes:
      "Correctness: must name both TTL (for free, automatic expiration without a scan job) and DynamoDB Streams (for reacting to the deletion downstream) as the combination - an answer naming only TTL misses the 'trigger a downstream archival step' requirement, since TTL alone just deletes; Streams is what enables reacting to that deletion.",
    tags: ["dynamodb-capacity"],
    services: ["dynamodb"],
    patterns: [],
    options: [
      { label: "A", text: "DynamoDB TTL (Unix-epoch expiry attribute) for free automatic expiration, combined with DynamoDB Streams to trigger a Lambda-based archival step on each TTL deletion.", isCorrect: true, rubric: "Correct: TTL handles free, automatic expiration with no scan job, and Streams is specifically what lets a downstream process react to those deletions - exactly matching both stated requirements." },
      { label: "B", text: "A scheduled EventBridge rule triggering a Lambda that scans the table daily for items older than 24 hours and deletes them.", isCorrect: false, rubric: "Wrong given the constraint: the team explicitly doesn't want a scheduled batch-scan job - TTL achieves the same expiration goal natively and for free, without needing to scan the whole table." },
      { label: "C", text: "DynamoDB TTL alone, with the archival summary written proactively by the application whenever a session goes idle for 23 hours.", isCorrect: false, rubric: "Incomplete/fragile: this requires the application to separately track and act on an approaching-expiry condition rather than reliably reacting to the actual deletion event - DynamoDB Streams is the documented mechanism for reacting to TTL deletions specifically." },
      { label: "D", text: "Store sessions in S3 instead of DynamoDB, using S3 Lifecycle Rules to expire old session objects.", isCorrect: false, rubric: "Wrong: this changes where operational session data lives entirely, away from DynamoDB (which the team already uses and didn't ask to migrate away from), and S3 Lifecycle Rules aren't the fit for actively-queried operational session state the way DynamoDB is." },
    ],
  },
  {
    slug: "hnsw-tuning-recall-latency-tradeoff",
    title: "Tuning an OpenSearch HNSW index for a latency-sensitive use case",
    type: "OPTIMIZE",
    difficulty: "HARD",
    domainSlug: "managing-data",
    situation:
      "A real-time product-matching feature uses OpenSearch's HNSW (Hierarchical Navigable Small World) vector index. Users complain that search feels sluggish, and the team is willing to accept a modest recall (accuracy) reduction in exchange for materially better query-time latency.",
    constraints:
      "- Latency is the primary complaint; some recall reduction is explicitly acceptable\n- Using HNSW (not IVF)\n- Wants to tune existing HNSW parameters, not switch vector engines\n- Index is already built; re-indexing is acceptable if needed for a build-time parameter change",
    question:
      "Which HNSW tuning knob should they adjust, and in which direction, to trade some recall for better query-time latency?",
    referenceSolution:
      "Lower `ef_search` (query-time thoroughness) - this is specifically the query-time knob (no full re-index required, unlike `M` or `ef_construction` which are build-time parameters) that directly trades recall for latency: a lower `ef_search` means less exhaustive searching at query time, which is faster but has lower recall. `M` (edges per node) and `ef_construction` (build-time accuracy) both affect index build characteristics and memory/indexing time, but `ef_search` is the one that tunes the actual runtime recall/latency trade-off per query without rebuilding the index.",
    rubricNotes:
      "Correctness: must identify `ef_search` specifically as the query-time knob for the recall/latency trade-off, and should distinguish it from `M` (graph density/memory, build-time) and `ef_construction` (build-time accuracy) - crediting an answer that says 'lower M' or 'lower ef_construction' as the primary fix should be marked wrong, since those require a full re-index and aren't the direct query-time latency lever this scenario calls for (though they're related HNSW concepts).",
    tags: ["vector-stores"],
    services: ["opensearch-managed", "opensearch-serverless"],
    patterns: [],
    options: [
      { label: "A", text: "Lower `ef_search` (query-time thoroughness) - directly trades recall for latency per query, with no full re-index required.", isCorrect: true, rubric: "Correct: ef_search is specifically the query-time knob for this exact recall/latency trade-off, distinct from the build-time parameters M and ef_construction." },
      { label: "B", text: "Lower `M` (edges per node) and fully rebuild the index.", isCorrect: false, rubric: "Wrong primary lever: M affects graph density/memory and requires a full re-index to change - it's a build-time parameter, not the direct query-time latency knob the scenario is asking for a quick, per-query trade-off on." },
      { label: "C", text: "Lower `ef_construction` to speed up future index builds.", isCorrect: false, rubric: "Wrong: ef_construction affects build-time accuracy/indexing speed, not query-time search latency - it wouldn't address the users' complaint about slow search itself." },
      { label: "D", text: "Switch from HNSW to IVF entirely, since IVF is described as faster.", isCorrect: false, rubric: "Wrong given the stated constraint: the team wants to tune existing HNSW parameters, not switch vector engines - IVF trades recall for speed differently and is positioned for huge-scale scenarios, not simply framed as 'faster' in general, and this ignores the team's explicit preference to tune rather than switch." },
    ],
  },
  {
    slug: "multi-index-routing-heterogeneous-corpora",
    title: "One vector index is straining to serve three very different document types",
    type: "ARCHITECTURE",
    difficulty: "HARD",
    domainSlug: "managing-data",
    situation:
      "A company's single Knowledge Base vector index mixes three very different content types: short product FAQs, long legal contracts, and dense technical specs. Retrieval quality is inconsistent - what works well for FAQs (small chunks, a fast embedding model) hurts technical specs (which need larger chunks and a more capable embedding model), and vice versa.",
    constraints:
      "- Three distinct corpora with very different optimal chunking/embedding needs\n- Currently forced into one shared index with one shared configuration\n- Wants per-corpus tuning (chunk size, embedding model) without losing the ability to answer a query that might span corpora\n- Query volume is substantial enough that retrieval quality materially affects user trust",
    question:
      "How should they restructure the vector search architecture to let each corpus be tuned independently?",
    referenceSolution:
      "Use multi-index / hierarchical indices: give each content type (FAQs, legal contracts, technical specs) its own dedicated index with its own tunable chunk size, shard sizing, and embedding model suited to that corpus's characteristics - then add query routing (even an FM can perform this routing) to direct an incoming query to the right detail-level index, optionally via a top-level summary index that routes into the detail indices when the right corpus isn't obvious from the query alone. This directly solves the 'one shared config can't serve all three corpora well' problem while still supporting queries that need to find the right corpus first.",
    rubricNotes:
      "Correctness: must recommend multi-index/hierarchical indices with per-corpus tuning AND mention query routing (how an incoming query gets directed to the right index) as the necessary complement - an answer that just says 'split into multiple indices' without addressing how queries get routed to the right one is incomplete, since the team still needs queries to reach the right corpus.",
    tags: ["vector-stores"],
    services: ["opensearch-managed", "opensearch-serverless"],
    patterns: ["rag-ingestion-pipeline"],
    options: [
      { label: "A", text: "Split into multiple indices, one per corpus, each independently tuned (chunk size, embedding model), with query routing (optionally via a top-level summary index) directing each query to the right detail index.", isCorrect: true, rubric: "Correct: this is exactly the multi-index/hierarchical architecture for heterogeneous corpora, including the necessary query-routing piece to still answer queries correctly." },
      { label: "B", text: "Keep one shared index but increase its shard count significantly to improve overall retrieval quality.", isCorrect: false, rubric: "Wrong: more shards address scale/performance, not the fundamental mismatch of needing different chunk sizes and embedding models per very different content type sharing one configuration." },
      { label: "C", text: "Pick a single compromise chunk size and embedding model that's 'good enough' across all three corpora.", isCorrect: false, rubric: "Wrong: this is effectively the status quo causing the inconsistent retrieval quality already described - a one-size-fits-all compromise doesn't serve FAQs and legal contracts and technical specs well simultaneously, which is the stated problem." },
      { label: "D", text: "Move legal contracts and technical specs to Aurora pgvector while keeping FAQs in OpenSearch, with no query routing layer.", isCorrect: false, rubric: "Incomplete: splitting storage backends without addressing how a query determines which backend/corpus to search doesn't solve the routing problem - and the scenario doesn't call for a backend-technology change, just per-corpus tuning plus routing." },
    ],
  },
  {
    slug: "dynamodb-opensearch-zero-etl-semantic-search",
    title: "Adding semantic search over chat history without building a sync pipeline",
    type: "ARCHITECTURE",
    difficulty: "MEDIUM",
    domainSlug: "managing-data",
    situation:
      "A team stores chat history in DynamoDB and wants to add hybrid (keyword + semantic) search over it for an internal support-ticket-lookup tool, including rich text-search features DynamoDB's own vector indexes don't provide (full-text relevance ranking, fuzzy matching). They don't want to build and maintain a custom ETL pipeline to keep a second copy of the data in sync.",
    constraints:
      "- Operational data already lives in DynamoDB and should stay the source of truth\n- Needs hybrid/full-text search capability beyond what DynamoDB's own vector indexes (SearchVectors) provide\n- Explicitly does not want to build/maintain a custom sync pipeline between DynamoDB and a search backend\n- Wants changes in DynamoDB to be reflected in search results without manual intervention",
    question:
      "How should they add this richer search capability without a hand-built sync pipeline?",
    referenceSolution:
      "Use DynamoDB's Zero-ETL integration with OpenSearch, which pipes DynamoDB data into OpenSearch automatically so it can be used as a Bedrock-compatible vector/hybrid search store - without the team building or maintaining their own ETL/sync pipeline. This directly satisfies both constraints: DynamoDB stays the operational source of truth, and OpenSearch provides the richer hybrid/full-text search DynamoDB's own SearchVectors API doesn't offer, with the sync between them managed natively rather than hand-built.",
    rubricNotes:
      "Correctness: must name DynamoDB's Zero-ETL integration with OpenSearch specifically as the no-custom-pipeline mechanism - an answer proposing a hand-rolled Lambda/Glue sync job misses the stated 'don't want to build/maintain a custom sync pipeline' constraint, even though it would technically work.",
    tags: ["vector-stores", "dynamodb-capacity"],
    services: ["dynamodb", "opensearch-serverless"],
    patterns: [],
    options: [
      { label: "A", text: "DynamoDB's Zero-ETL integration with OpenSearch - pipes DynamoDB data into OpenSearch automatically for hybrid/full-text search, with no custom sync pipeline to build or maintain.", isCorrect: true, rubric: "Correct: this is exactly the documented no-custom-ETL mechanism for getting DynamoDB data into OpenSearch for richer search." },
      { label: "B", text: "Build a Lambda function triggered on DynamoDB Streams that writes each change to OpenSearch.", isCorrect: false, rubric: "Wrong given the stated constraint: this is precisely the custom sync pipeline the team explicitly said they don't want to build or maintain - Zero-ETL integration provides this natively instead." },
      { label: "C", text: "Switch entirely off DynamoDB and move all chat history storage to OpenSearch.", isCorrect: false, rubric: "Wrong: the team wants DynamoDB to remain the operational source of truth (it's their existing operational data store), not to migrate away from it - they just want richer search capability alongside it." },
      { label: "D", text: "Use DynamoDB's own SearchVectors API with additional inline filters to approximate full-text relevance ranking.", isCorrect: false, rubric: "Wrong: SearchVectors is explicitly limited (equality-only inline filters, no true full-text/fuzzy relevance ranking) - it can't provide the richer hybrid search capability the team specifically said they need beyond DynamoDB's own vector indexes." },
    ],
  },
];
