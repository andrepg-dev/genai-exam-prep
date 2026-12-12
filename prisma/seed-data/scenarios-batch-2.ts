import type { ScenarioRaw } from "./scenarios";

export const SCENARIOS: ScenarioRaw[] = [
  // ---------------------------------------------------------------------
  // Domain 3: Agentic AI (additional scenarios)
  // ---------------------------------------------------------------------
  {
    slug: "agentcore-gateway-mcp-tool-exposure",
    title: "Turning internal APIs into agent tools without custom glue code",
    type: "ARCHITECTURE",
    difficulty: "MEDIUM",
    domainSlug: "agentic-ai",
    situation:
      "A dozen internal REST APIs (OpenAPI-documented) and a few Lambda functions must become tools for agents built with different frameworks. Some need OAuth credentials the agent shouldn't manage, and the team wants intelligent tool selection rather than a flat list of dozens of tools.",
    constraints: "",
    question:
      "Which AWS capability exposes these as reusable, framework-agnostic tools, and how does it handle credentials?",
    referenceSolution:
      "Use AgentCore Gateway: it converts OpenAPI-defined REST APIs, Smithy models, and Lambda functions into MCP tools automatically, so any MCP-capable agent framework (Strands, LangGraph, CrewAI, etc.) can call them without per-framework glue code - directly satisfying the 'multiple frameworks' requirement, since MCP is the standardized interface, not something tied to one SDK. Gateway also manages OAuth credentials on behalf of the tools (so individual agents don't need to handle secrets themselves) and performs semantic tool selection so agents aren't stuck picking blindly from a flat list of a dozen-plus tools. This beats hand-writing a tool wrapper per API per framework (brittle, duplicated work) and beats exposing raw REST endpoints directly to each agent (no credential management, no semantic selection).",
    rubricNotes:
      "Correctness: must name AgentCore Gateway specifically and describe its conversion of REST/Smithy/Lambda into MCP tools. Should mention OAuth credential management as a Gateway responsibility (not something each agent handles) and semantic tool selection as the mechanism that keeps many tools usable. An answer proposing hand-written per-framework wrappers misses the entire point of a framework-agnostic standard.",
    tags: ["agentcore", "mcp"],
    services: ["bedrock-agentcore"],
    patterns: ["agentic-single-agent-tools"],
    options: [
      {
        label: "A",
        text: "Use AgentCore Gateway to convert the REST APIs and Lambda functions into MCP tools; Gateway manages OAuth credentials and performs semantic tool selection across frameworks.",
        isCorrect: true,
        rubric:
          "Correct: matches Gateway's explicit purpose - framework-agnostic MCP tool conversion with managed credentials and semantic selection.",
      },
      {
        label: "B",
        text: "Write a dedicated tool wrapper for each API, duplicated per agent framework in use.",
        isCorrect: false,
        rubric:
          "Wrong: duplicated effort per framework defeats the framework-agnostic goal that MCP/Gateway exists to solve.",
      },
      {
        label: "C",
        text: "Expose the raw REST endpoints directly to each agent and let each agent's own code handle OAuth.",
        isCorrect: false,
        rubric:
          "Wrong: pushes credential handling onto every agent individually and provides no semantic tool selection or standardization.",
      },
      {
        label: "D",
        text: "Rebuild everything as classic Bedrock Agent Action Groups so there's one consistent interface.",
        isCorrect: false,
        rubric:
          "Wrong: ties the solution to a single deprecated framework instead of solving the actual multi-framework reuse and OAuth-management requirement.",
      },
    ],
  },
  {
    slug: "agentcore-identity-oauth-integration",
    title: "Giving agents their own secure identity, separate from the end user",
    type: "ARCHITECTURE",
    difficulty: "MEDIUM",
    domainSlug: "agentic-ai",
    situation:
      "An agent built on AgentCore must post to a user's Slack and create GitHub issues on their behalf, but the team won't embed long-lived third-party credentials in agent code or Lambda environment variables.",
    constraints: "",
    question:
      "Which AgentCore capability provides secure credential storage and identity for the agent itself?",
    referenceSolution:
      "Use AgentCore Identity: a central repository for agent identities (distinct from user-facing identity/OAuth), providing secure credential storage, OAuth 2.0 flows, and built-in support for common providers (Google, GitHub, Slack, Salesforce, Atlassian). This is conceptually like a Cognito user pool, but for agents rather than end users - it avoids hardcoding long-lived secrets in Lambda env vars or agent code, and keeps a clean separation between the agent's own identity and the end user's. Credentials are retrieved and refreshed securely through Identity rather than embedded statically.",
    rubricNotes:
      "Correctness: must name AgentCore Identity specifically, distinguishing it from end-user-facing auth (Cognito/IAM Identity Center), and describe it as secure storage + OAuth 2.0 for the agent's own credentials. An answer proposing Secrets Manager isn't wrong in spirit but misses the purpose-built AgentCore capability designed for exactly this.",
    tags: ["agentcore", "iam-security"],
    services: ["bedrock-agentcore"],
    patterns: ["agentic-single-agent-tools"],
    options: [
      {
        label: "A",
        text: "Use AgentCore Identity: a central, purpose-built store of agent-specific OAuth credentials, separate from end-user identity.",
        isCorrect: true,
        rubric:
          "Correct: matches AgentCore Identity's explicit role - secure agent-identity credential storage with built-in OAuth 2.0 and provider support.",
      },
      {
        label: "B",
        text: "Hardcode service tokens as encrypted Lambda environment variables, rotated manually each quarter.",
        isCorrect: false,
        rubric:
          "Wrong: manual quarterly rotation and no centralized agent-identity model is exactly the ad hoc pattern the team wants to avoid.",
      },
      {
        label: "C",
        text: "Reuse the end user's own OAuth tokens, captured at login, for every third-party call the agent makes.",
        isCorrect: false,
        rubric:
          "Wrong: conflates agent identity with user identity, breaking the explicit requirement to separate 'who the agent is' from 'who the user is.'",
      },
      {
        label: "D",
        text: "Use IAM Identity Center exclusively, since it already handles identity for the rest of the company.",
        isCorrect: false,
        rubric:
          "Wrong: Identity Center is for human/user-facing identity (e.g., Q Business permission-aware answers), not purpose-built for agent-to-third-party-service credentials.",
      },
    ],
  },
  {
    slug: "agentcore-policy-cedar-governance",
    title: "Enforcing least-privilege tool access for a finance agent",
    type: "ARCHITECTURE",
    difficulty: "HARD",
    domainSlug: "agentic-ai",
    situation:
      "A finance-operations agent has tools for reading invoices, creating payment requests, and issuing refunds. Leadership wants a hard guarantee that the agent can never issue a refund over $10,000 without additional approval, enforced somewhere the agent's own LLM-driven code can't accidentally bypass, and wants to first test the rule in a non-blocking way before turning on real enforcement.",
    constraints:
      "- Must be enforced outside the agent's own reasoning/code (can't rely on the LLM 'deciding' to follow the rule)\n- Needs a test/validate mode before going live\n- Rule depends on contextual data: dollar amount, possibly OAuth sub-claims identifying who's acting\n- Built on AgentCore Gateway-exposed tools",
    question:
      "What AgentCore capability enforces this, and how should the rollout be sequenced?",
    referenceSolution:
      "Use AgentCore Policy, which integrates with Gateway to intercept tool calls and evaluate them against policies written in the Cedar language (or built via NLP/a form), evaluated outside the agent's own code - so the LLM can't reason its way around the rule, since the check happens at the tool-call interception layer, not inside the agent. Policy supports contextual validation (OAuth sub-claims, tool arguments) which fits checking the refund dollar amount and the acting identity. For rollout, start in log-only mode to validate the policy behaves correctly against real traffic without blocking anything, then switch to enforce mode (which actively blocks violating calls) once validated - directly satisfying the 'test before enforcing' requirement.",
    rubricNotes:
      "Correctness: must name AgentCore Policy and Cedar specifically, and explain that enforcement happens outside/independent of the agent's own LLM-driven code (deny-by-default, intercepting tool calls at Gateway). Must describe the log-only to enforce rollout sequence. An answer relying on prompt instructions is a textbook wrong answer since that's enforceable inside the agent, which the requirement explicitly rules out.",
    tags: ["agentcore", "compliance-governance"],
    services: ["bedrock-agentcore"],
    patterns: ["compliance-enterprise-assistant"],
    options: [
      {
        label: "A",
        text: "AgentCore Policy with a Cedar rule evaluated at the Gateway tool-call interception layer, tested in log-only mode before switching to enforce mode.",
        isCorrect: true,
        rubric:
          "Correct: enforcement happens outside the agent's own code, is contextually aware (dollar amount, identity), and follows the documented log-only-to-enforce rollout.",
      },
      {
        label: "B",
        text: "Add a strong system-prompt instruction telling the agent never to approve refunds over $10,000.",
        isCorrect: false,
        rubric:
          "Wrong: this is an in-agent instruction the LLM could still fail to follow; it is not enforced outside the agent's reasoning as the requirement demands.",
      },
      {
        label: "C",
        text: "Use a Bedrock Guardrail to block any response mentioning dollar amounts over $10,000.",
        isCorrect: false,
        rubric:
          "Wrong tool: Guardrails filter content/topics, not structured business-rule enforcement over specific tool-call arguments like a refund amount.",
      },
      {
        label: "D",
        text: "Require manual code review of the agent's prompts before every deployment to catch refund-limit violations.",
        isCorrect: false,
        rubric:
          "Wrong: this is a point-in-time check on prompts, not runtime enforcement of every individual tool call the agent makes.",
      },
    ],
  },
  {
    slug: "mcp-server-deployment-choice",
    title: "Hosting a custom internal MCP server for agent tool access",
    type: "AGENTIC_DESIGN",
    difficulty: "EASY",
    domainSlug: "agentic-ai",
    situation:
      "A team wants to expose a handful of simple internal lookup functions - stateless, low-latency, bursty traffic - as an MCP server so agents can call them as tools, and is deciding how to host it.",
    constraints:
      "- Tools are simple and stateless\n- Traffic is bursty and generally low-volume\n- Team wants minimal operational overhead\n- Not a complex, stateful, or long-running tool workload",
    question:
      "What's the most appropriate hosting choice for this MCP server?",
    referenceSolution:
      "Host the MCP server on Lambda - it's explicitly the recommended fit for stateless, lightweight MCP tool access, scales automatically with bursty traffic, and requires minimal operational overhead (no cluster/container management). ECS/Fargate is reserved for more complex tools (longer-running, stateful, or resource-intensive workloads), which doesn't describe this use case, so reaching for it here would be over-provisioning operational complexity the team doesn't need.",
    rubricNotes:
      "Correctness: must recommend Lambda specifically for this stateless/bursty/low-overhead profile, and should explain why ECS/Fargate would be excessive here (reserved for complex/stateful tools).",
    tags: ["mcp"],
    services: ["bedrock-agentcore", "strands-agents"],
    patterns: ["agentic-single-agent-tools"],
    options: [
      {
        label: "A",
        text: "Lambda, since the tools are stateless/lightweight and traffic is bursty - minimal operational overhead with automatic scaling.",
        isCorrect: true,
        rubric:
          "Correct: matches the documented guidance that Lambda is the fit for stateless, lightweight MCP tool access.",
      },
      {
        label: "B",
        text: "ECS/Fargate, to have full control over the container running the tools.",
        isCorrect: false,
        rubric:
          "Wrong: unnecessary operational overhead for simple stateless tools - ECS/Fargate is reserved for more complex, stateful workloads.",
      },
      {
        label: "C",
        text: "A single long-running EC2 instance to avoid cold starts entirely.",
        isCorrect: false,
        rubric:
          "Wrong: adds instance-management burden and doesn't scale elastically with bursty traffic the way serverless does.",
      },
      {
        label: "D",
        text: "Skip a dedicated MCP server and hardcode the lookup functions directly into every agent's own code.",
        isCorrect: false,
        rubric:
          "Wrong: defeats the purpose of a reusable, standardized MCP interface shared across multiple agents.",
      },
    ],
  },
  {
    slug: "evaluator-optimizer-code-review-loop",
    title: "Improving generated SQL queries through iterative self-critique",
    type: "AGENTIC_DESIGN",
    difficulty: "MEDIUM",
    domainSlug: "agentic-ai",
    situation:
      "An internal analytics agent generates SQL queries from natural-language questions. Initial generations are often almost correct but have subtle issues (wrong join, missing filter). The team wants the agent to catch and fix its own mistakes before returning a final answer, rather than requiring a human to catch every error.",
    constraints:
      "- Errors are usually subtle (close-but-wrong), not wildly off-base\n- Want iterative self-improvement, not a single-shot generation\n- Need a stopping condition so the loop doesn't run forever\n- Acceptable latency trade-off for materially better accuracy",
    question:
      "What multi-agent pattern fits, and how should the loop terminate?",
    referenceSolution:
      "Use the Evaluator-Optimizer pattern: a generator agent produces a candidate SQL query, an evaluator agent critiques it (checking joins, filters, syntax, ideally dry-running it against the schema), and the generator revises based on that feedback, looping until the evaluator accepts the query or a max-iteration cap is hit. This directly targets 'subtle, close-but-wrong' errors, which benefit from targeted critique rather than single-shot generation. The stopping condition should combine an explicit acceptance signal from the evaluator with a hard iteration cap (e.g., 3 rounds) to bound latency/cost, since without a cap the loop could run indefinitely on a query the evaluator never fully accepts.",
    rubricNotes:
      "Correctness: must name Evaluator-Optimizer specifically (not Orchestrator-Workers, which is for independent decomposition, not iterative critique-and-revise) and describe both an acceptance signal and a max-iteration cap as the termination condition. An answer missing the iteration cap should be marked down.",
    tags: ["multi-agent-orchestration"],
    services: ["strands-agents"],
    patterns: ["multi-agent-orchestrator-worker"],
    options: [
      {
        label: "A",
        text: "Evaluator-Optimizer loop (generate, critique, revise) with both an acceptance signal and a hard iteration cap.",
        isCorrect: true,
        rubric:
          "Correct: targeted critique-and-revise fits subtle close-but-wrong errors, and the dual stopping condition bounds runaway cost.",
      },
      {
        label: "B",
        text: "Orchestrator-Workers, decomposing SQL generation into independent sub-tasks run in parallel.",
        isCorrect: false,
        rubric:
          "Wrong pattern: there's no natural independent decomposition here - the task is iterative refinement of one query, not parallel sub-tasks.",
      },
      {
        label: "C",
        text: "Evaluator-Optimizer loop with no iteration cap, relying solely on the evaluator eventually accepting the query.",
        isCorrect: false,
        rubric:
          "Incomplete: risks an unbounded loop on a query the evaluator never fully accepts, with no cost/latency ceiling.",
      },
      {
        label: "D",
        text: "A single generation pass with a longer, more detailed prompt describing common SQL mistakes to avoid.",
        isCorrect: false,
        rubric:
          "Workable but weaker: doesn't let the agent check its output against the actual schema/logic, and won't generalize to error types the prompt didn't anticipate.",
      },
    ],
  },
  {
    slug: "parallelization-voting-content-moderation",
    title: "Getting a robust moderation decision on borderline content",
    type: "AGENTIC_DESIGN",
    difficulty: "MEDIUM",
    domainSlug: "agentic-ai",
    situation:
      "A platform needs to decide whether borderline user-submitted content violates policy. A single model's judgment on genuinely ambiguous cases is sometimes inconsistent run-to-run. The team wants a more robust, harder-to-game decision specifically for the ambiguous subset of cases, not everyday clear-cut content.",
    constraints:
      "- Only the genuinely ambiguous/borderline subset needs this extra scrutiny\n- Want robustness/consensus, not just one model's single opinion\n- Cost increase is acceptable only for this smaller borderline subset\n- Clear-cut cases should stay cheap/fast",
    question:
      "What pattern fits the borderline subset, and how should it be scoped to control cost?",
    referenceSolution:
      "Use the Parallelization - voting pattern for the borderline subset only: run the same moderation task across multiple models or prompt variants in parallel, then combine their verdicts (e.g., majority vote or an aggregation rule) for a more robust, harder-to-game decision than relying on one model's single pass. Scope this specifically to cases a first, cheap classification pass flags as ambiguous/borderline - clear-cut content should continue through a single fast/cheap check so the extra cost of running multiple models in parallel is only paid where it adds real robustness value, not on every piece of content.",
    rubricNotes:
      "Correctness: must name Parallelization - voting specifically (not sectioning, which is for independent subtasks, not the same task run multiple times for consensus) and must explicitly scope the voting approach to the borderline subset only, not all content, to control cost.",
    tags: ["multi-agent-orchestration", "guardrails"],
    services: ["strands-agents", "bedrock-guardrails"],
    patterns: ["multi-agent-orchestrator-worker"],
    options: [
      {
        label: "A",
        text: "Parallelization - voting, applied only to content a first pass flags as borderline/ambiguous, combining multiple models'/prompts' verdicts for consensus.",
        isCorrect: true,
        rubric:
          "Correct: consensus-based voting targets exactly the 'inconsistent judgment on ambiguous cases' problem, scoped to control cost.",
      },
      {
        label: "B",
        text: "Parallelization - voting applied to every single piece of submitted content, regardless of how clear-cut it is.",
        isCorrect: false,
        rubric:
          "Wrong: needlessly multiplies cost on cases that didn't need extra scrutiny, violating the stated cost constraint.",
      },
      {
        label: "C",
        text: "Parallelization - sectioning, splitting moderation into independent checks (hate speech, spam, violence) run concurrently.",
        isCorrect: false,
        rubric:
          "Wrong pattern: sectioning helps break one task into independent parts, but the stated problem is inconsistency on the same ambiguous judgment, which voting addresses, not sectioning.",
      },
      {
        label: "D",
        text: "Increase the single model's temperature to 0 to force deterministic, consistent output on ambiguous cases.",
        isCorrect: false,
        rubric:
          "Wrong: deterministic output from one model doesn't make that model's judgment more correct on a genuinely ambiguous case - it removes variance without adding robustness/consensus.",
      },
    ],
  },
  {
    slug: "parallelization-sectioning-guardrail-checks",
    title: "Speeding up multi-faceted safety checks on generated content",
    type: "AGENTIC_DESIGN",
    difficulty: "EASY",
    domainSlug: "agentic-ai",
    situation:
      "Before returning marketing copy, a system runs three independent checks one after another: a Bedrock Guardrail, a brand-tone evaluator, and a factual-accuracy check. None depends on another's result, and all three must pass before responding.",
    constraints: "",
    question:
      "How should the checks be restructured to reduce latency?",
    referenceSolution:
      "Use the Parallelization - sectioning pattern: since the three checks are independent subtasks with no dependency on each other's output, run them concurrently rather than sequentially, and only return the response once all three have completed (or fail fast if any one fails). This directly cuts latency versus the current sequential chain, without changing what each check actually validates. This is distinct from voting (which runs the same judgment multiple times for consensus) - here each check does something different, so sectioning is the correct fit.",
    rubricNotes:
      "Correctness: must name Parallelization - sectioning specifically and correctly distinguish it from voting (different checks vs. same check repeated). Should mention running all three concurrently and gating the response on their combined completion.",
    tags: ["multi-agent-orchestration", "guardrails"],
    services: ["bedrock-guardrails"],
    patterns: ["multi-agent-orchestrator-worker"],
    options: [
      {
        label: "A",
        text: "Parallelization - sectioning: run the three independent checks concurrently, returning the response once all have completed (or failing fast on any failure).",
        isCorrect: true,
        rubric:
          "Correct: independent subtasks running concurrently is exactly the sectioning pattern, and it directly removes the sequential-latency overhead.",
      },
      {
        label: "B",
        text: "Parallelization - voting: run all three checks and have them vote on whether to approve the content.",
        isCorrect: false,
        rubric:
          "Wrong: these are three different kinds of checks, not the same judgment repeated for consensus - voting doesn't apply here.",
      },
      {
        label: "C",
        text: "Drop the brand-tone and factual-accuracy checks and keep only the Guardrail, to cut three checks down to one.",
        isCorrect: false,
        rubric:
          "Wrong: removes real validation coverage instead of actually solving the latency problem.",
      },
      {
        label: "D",
        text: "Keep the checks sequential but run them on a smaller, faster model to reduce latency per step.",
        isCorrect: false,
        rubric:
          "Workable in isolation but misses the simpler, bigger fix: these independent checks don't need to run sequentially at all.",
      },
    ],
  },
  {
    slug: "prompt-chaining-content-localization",
    title: "Building a reliable draft-to-localized-content pipeline",
    type: "AGENTIC_DESIGN",
    difficulty: "EASY",
    domainSlug: "agentic-ai",
    situation:
      "A content team wants an agentic pipeline that takes a drafted English article, translates it, then adapts tone/idioms for the target locale, then does a final consistency pass checking the result still matches the original article's key facts - each step clearly depends on the previous step's output, in a fixed, known order.",
    constraints:
      "- Each step requires the previous step's output as input (translate before adapting tone, adapt before fact-check)\n- Fixed, known sequence of steps for every article\n- Want a way to catch a bad step before it propagates downstream\n- Not multiple independent subtasks running in parallel",
    question:
      "What multi-agent pattern fits, and how should error propagation be prevented?",
    referenceSolution:
      "Use the Prompt Chaining pattern: a sequential pipeline where each LLM step processes the prior step's output in a fixed order (translate, adapt tone/idioms, fact-check), which directly matches the described strict sequential dependency. To prevent a bad step from silently propagating, add validation 'gates' between steps - an explicit, named part of the Prompt Chaining pattern - so, for example, a lightweight check after translation flags obviously malformed or incomplete output before it's passed to the tone-adaptation step. This is a better fit than Orchestrator-Workers (which assumes independent, parallelizable subtasks - not the case here) or Routing (which picks one path, not a multi-step sequence).",
    rubricNotes:
      "Correctness: must name Prompt Chaining specifically and describe validation gates between steps as the mechanism for catching bad intermediate output before it propagates. Should explain why Orchestrator-Workers doesn't fit here.",
    tags: ["multi-agent-orchestration", "prompt-engineering"],
    services: ["strands-agents"],
    patterns: ["multi-agent-orchestrator-worker"],
    options: [
      {
        label: "A",
        text: "Prompt Chaining with validation gates between each sequential step (translate, tone-adapt, fact-check).",
        isCorrect: true,
        rubric:
          "Correct: matches the strict sequential dependency and uses the pattern's named validation-gate mechanism to catch bad intermediate output.",
      },
      {
        label: "B",
        text: "Orchestrator-Workers, running translation, tone adaptation, and fact-checking as parallel independent workers.",
        isCorrect: false,
        rubric:
          "Wrong: each step genuinely depends on the prior step's output, so they can't run independently/in parallel without breaking correctness.",
      },
      {
        label: "C",
        text: "Prompt Chaining with no intermediate checks, trusting each step to produce clean output for the next.",
        isCorrect: false,
        rubric:
          "Incomplete: risks a bad translation or tone pass silently flowing through to the final result undetected.",
      },
      {
        label: "D",
        text: "A single agent performing translation, tone adaptation, and fact-checking all in one combined prompt/call.",
        isCorrect: false,
        rubric:
          "Workable for very short content but weaker for a reliable pipeline - harder to validate or catch a bad intermediate result before it corrupts the final output.",
      },
    ],
  },
  {
    slug: "classic-agent-migration-to-agentcore",
    title: "Migrating an existing classic Bedrock Agent off a deprecated path",
    type: "OPTIMIZE",
    difficulty: "MEDIUM",
    domainSlug: "agentic-ai",
    situation:
      "A team has been running a classic Bedrock Agent, with Action Groups, in production for over a year. They've read that AWS now recommends AgentCore for new builds and want to move this existing agent over, but don't want to rewrite its tool logic from scratch.",
    constraints:
      "- Existing classic Bedrock Agent already in production, with working Action Groups\n- Don't want to manually rewrite all tool/action logic from scratch\n- Want to land on AWS's currently-recommended framework (Strands on AgentCore)\n- Minimal production downtime during the cutover",
    question:
      "What's the correct migration path, and how does it avoid a full rewrite?",
    referenceSolution:
      "Use the documented migration path: run `agentcore create --type import` with the existing agent's agent-id, alias-id, and region, which generates equivalent Strands (or LangChain/LangGraph) code in an output directory automatically from the classic agent's configuration - specifically designed to avoid a manual rewrite of the Action Groups' tool logic. From there, the team deploys and tests the generated AgentCore agent like any other AgentCore agent (via the agentcore CLI, which handles CodeBuild-based deployment), validating behavior against the classic agent before cutting production traffic over, which limits downtime to the actual traffic-switch rather than a lengthy from-scratch rebuild.",
    rubricNotes:
      "Correctness: must name the specific `agentcore create --type import` migration command/flow and explain that it generates Strands/LangChain/LangGraph code from the existing agent-id/alias-id rather than requiring manual tool-logic rewriting. This is the one case in the course material where classic Bedrock Agents are relevant to a correct answer, since an existing agent already exists to migrate.",
    tags: ["agentcore"],
    services: ["bedrock-agentcore", "strands-agents"],
    patterns: ["agentic-single-agent-tools"],
    options: [
      {
        label: "A",
        text: "Run `agentcore create --type import` against the existing agent-id/alias-id/region to auto-generate Strands code, then deploy/validate via AgentCore before cutting traffic over.",
        isCorrect: true,
        rubric:
          "Correct: the documented import-based migration path exists specifically to avoid rewriting the Action Groups' tool logic from scratch.",
      },
      {
        label: "B",
        text: "Manually rewrite all Action Group tool logic as Strands @tool functions from scratch, referencing the old agent's behavior as documentation.",
        isCorrect: false,
        rubric:
          "Wrong: ignores the documented import-based migration path that exists specifically to avoid this manual rewrite.",
      },
      {
        label: "C",
        text: "Leave the classic agent running indefinitely, since it still works in production and migration isn't worth the effort.",
        isCorrect: false,
        rubric:
          "Wrong: AWS is moving away from classic Bedrock Agents for new customers/features, so staying on a deprecated path accumulates future migration risk.",
      },
      {
        label: "D",
        text: "Delete the classic agent and start a brand-new AgentCore/Strands agent from a blank slate, treating this like a new build.",
        isCorrect: false,
        rubric:
          "Wrong: discards the existing working configuration and misses the explicit import tooling built to carry it over.",
      },
    ],
  },
  {
    slug: "human-in-loop-escalation-fraud-review",
    title: "Designing confidence-based escalation for a fraud-review agent",
    type: "ARCHITECTURE",
    difficulty: "MEDIUM",
    domainSlug: "agentic-ai",
    situation:
      "An agent reviews flagged transactions and recommends approve/deny/escalate. Leadership wants clearly uncertain or high-risk cases routed to a human fraud analyst rather than letting the agent decide alone, while keeping clearly low-risk cases flowing through automatically so the team isn't manually reviewing everything.",
    constraints:
      "- Most flagged transactions are actually low-risk/clear-cut\n- A meaningful minority are genuinely uncertain or high-stakes\n- Must not silently auto-approve/deny an uncertain or high-risk case without human review\n- Want continuous improvement over time from analyst feedback",
    question:
      "How should escalation be designed, and how should the system improve over time?",
    referenceSolution:
      "Design an escalation path based on confidence scores and risk assessment: the agent produces a confidence/risk signal alongside its recommendation, and cases below a confidence threshold or above a risk threshold are routed to a human analyst rather than auto-resolved - matching the human-augmentation pattern where AI drafts/recommends and humans make the final call on the genuinely uncertain subset, while clear-cut low-risk cases continue through automatically. To improve over time, add a feedback loop: front a lightweight 'agree/disagree with this recommendation' capture (API Gateway to Lambda to DynamoDB, indexed for analysis) so analyst overrides and confirmations are captured and can be analyzed later to tune thresholds or identify systematic model weaknesses.",
    rubricNotes:
      "Correctness: must describe confidence-score/risk-based escalation criteria routing the uncertain/high-risk subset to humans, not just a vague 'add a human review step everywhere.' Should include a feedback-capture mechanism for continuous improvement, not just the one-time escalation design.",
    tags: ["responsible-ai"],
    services: ["bedrock-agentcore"],
    patterns: ["compliance-enterprise-assistant"],
    options: [
      {
        label: "A",
        text: "Route cases below a confidence threshold or above a risk threshold to a human analyst; capture analyst feedback (API Gateway to Lambda to DynamoDB) to refine thresholds over time.",
        isCorrect: true,
        rubric:
          "Correct: matches the human-augmentation escalation pattern with a measurable threshold and a documented feedback-capture mechanism.",
      },
      {
        label: "B",
        text: "Route every single flagged transaction to a human analyst regardless of the agent's confidence, to be maximally safe.",
        isCorrect: false,
        rubric:
          "Wrong: defeats the purpose of automation and doesn't scale - the requirement explicitly wants clear-cut cases to flow through automatically.",
      },
      {
        label: "C",
        text: "Let the agent auto-approve or auto-deny every transaction, logging low-confidence cases for a human to review later after the fact.",
        isCorrect: false,
        rubric:
          "Wrong: this auto-resolves uncertain/high-risk cases before a human ever sees them, violating the explicit 'must not silently auto-approve/deny' requirement.",
      },
      {
        label: "D",
        text: "Use a fixed, static list of high-dollar transaction amounts as the only escalation trigger, with no connection to the agent's own confidence or risk assessment.",
        isCorrect: false,
        rubric:
          "Incomplete: misses the agent's own uncertainty signal entirely and would miss uncertain-but-low-dollar cases that genuinely warrant review.",
      },
    ],
  },
  {
    slug: "quick-flows-vs-automate-expense-approval",
    title: "Picking between Quick Flows and Quick Automate for expense processing",
    type: "ARCHITECTURE",
    difficulty: "MEDIUM",
    domainSlug: "agentic-ai",
    situation:
      "A finance team wants to automate expense-report processing: validating receipts, checking policy compliance, routing exceptions to a manager, and handling a high volume of reports company-wide, independent of any one employee triggering it. They're on an Enterprise Quick plan.",
    constraints:
      "- High-volume, company-wide, long-running process, not a one-off task any single user kicks off\n- Needs case management and custom error handling for exceptions\n- Enterprise Quick plan already in place\n- Want it centrally owned, not dependent on an individual business user's short task",
    question:
      "Should this be built as a Quick Flow or Quick Automate, and why?",
    referenceSolution:
      "Build this as Quick Automate, not a Quick Flow: Automate is explicitly designed for long-running, high-volume, centralized/enterprise-wide processes (the course's own example is loan/invoice processing, which closely mirrors this expense-processing case), with support for control flow, case management, error handling, and human-in-the-loop - exactly what's needed for exception routing to managers. Quick Flows, by contrast, is meant for short tasks any individual business user runs (reports, drafts, ticket replies) and isn't suited to running independent of a user and handling exception case management at scale. Since the team is already on Enterprise, Automate's Enterprise-only restriction isn't a blocker.",
    rubricNotes:
      "Correctness: must recommend Quick Automate specifically (not Quick Flows) and justify it via the long-running/high-volume/centralized/case-management shape of the problem. Should note Automate's Enterprise-only availability as relevant context, satisfied here since the team already has Enterprise.",
    tags: ["amazon-q"],
    services: ["amazon-quick"],
    patterns: ["compliance-enterprise-assistant"],
    options: [
      {
        label: "A",
        text: "Quick Automate - built for long-running, high-volume, centrally-owned processes with case management and error handling, available on this team's Enterprise plan.",
        isCorrect: true,
        rubric:
          "Correct: matches Automate's explicit design target (loan/invoice-style processing) and the team already has the required Enterprise plan.",
      },
      {
        label: "B",
        text: "Quick Flows, since it's available on all plans and is simpler to set up.",
        isCorrect: false,
        rubric:
          "Wrong: Flows is designed for short individual-user tasks, not a centralized, high-volume, case-managed process like company-wide expense processing.",
      },
      {
        label: "C",
        text: "Build a custom Step Functions workflow instead of using either Quick feature, to have full control.",
        isCorrect: false,
        rubric:
          "Workable in principle but ignores that Quick Automate already provides exactly the needed capabilities without building it from scratch, given the team already has Enterprise Quick access.",
      },
      {
        label: "D",
        text: "Quick Flows, chained together manually by each employee submitting their own expense report as a trigger.",
        isCorrect: false,
        rubric:
          "Wrong: reintroduces per-user manual triggering, which doesn't match the 'independent of any one employee' requirement.",
      },
    ],
  },
  {
    slug: "quick-space-sharing-trap-team-dashboard",
    title: "Troubleshooting a Quick Space that 'shares' a dashboard no one can open",
    type: "OPTIMIZE",
    difficulty: "HARD",
    domainSlug: "agentic-ai",
    situation:
      "A team lead shared a Quick Space containing a sales dashboard and a linked dataset with the broader sales team, expecting everyone to be able to view the dashboard. Several team members report they can see the Space exists but get an access-denied error when trying to open the actual dashboard inside it.",
    constraints:
      "- The Space itself was explicitly shared with the whole sales team\n- The underlying dashboard/dataset were not separately shared\n- Symptom: Space is visible, but the linked asset inside it isn't openable\n- Need the actual root cause, not just 're-share the Space again'",
    question:
      "What's the root cause of this access pattern, and how should it be fixed?",
    referenceSolution:
      "This is the documented Quick Spaces trap: sharing a Space does not automatically grant access to its underlying linked assets (the dashboard and dataset) - Space membership and asset-level access are separate. The fix is for the asset owners to separately grant the sales team access to the underlying dashboard and dataset themselves, in addition to the Space share already in place. Re-sharing the Space again would not fix anything, since the Space-level share was never the missing piece - the missing piece is the asset-level grant.",
    rubricNotes:
      "Correctness: must identify 'sharing a Space doesn't grant access to its linked assets' as the specific, named root cause, and must recommend separately granting access to the underlying dashboard/dataset, not just re-sharing the Space. An answer proposing to just re-share or recreate the Space misses the actual mechanism.",
    tags: ["amazon-q", "iam-security"],
    services: ["amazon-quick"],
    patterns: ["compliance-enterprise-assistant"],
    options: [
      {
        label: "A",
        text: "Space sharing doesn't propagate to linked asset access by itself; separately grant the sales team access to the underlying dashboard and dataset.",
        isCorrect: true,
        rubric:
          "Correct: names the documented Space-sharing trap and the actual fix - asset-level access grants, not Space-level re-sharing.",
      },
      {
        label: "B",
        text: "Re-share the Space with the sales team again, since the first share may not have applied correctly.",
        isCorrect: false,
        rubric:
          "Wrong: doesn't address the actual mechanism and would reproduce the same symptom.",
      },
      {
        label: "C",
        text: "Recreate the dashboard from scratch inside a brand-new Space to reset any broken permissions.",
        isCorrect: false,
        rubric:
          "Wrong/unnecessary: the dashboard and its permissions aren't broken, they were simply never granted to this audience in the first place.",
      },
      {
        label: "D",
        text: "The sales team members need to be added to an IAM Identity Center group before any Quick resource becomes visible to them.",
        isCorrect: false,
        rubric:
          "Wrong: the symptom already shows they can see the Space itself - the access-denied error is specifically about the linked asset, not an identity/authentication problem.",
      },
    ],
  },
  {
    slug: "agentcore-evaluations-custom-judge-agent-quality",
    title: "Measuring whether an agent is actually picking the right tools",
    type: "ARCHITECTURE",
    difficulty: "HARD",
    domainSlug: "agentic-ai",
    situation:
      "A team has deployed a multi-tool agent and anecdotally some users report it occasionally calls the wrong tool or passes malformed parameters, but the team has no systematic way to measure this across many real sessions, only ad hoc spot-checks.",
    constraints:
      "- Need a systematic, ongoing measurement, not ad hoc manual spot-checks\n- Want visibility into tool-selection and parameter accuracy specifically, not just overall 'was the answer good'\n- Built on AgentCore\n- Want results visualized for the team to review trends, not just raw logs",
    question:
      "What should the team set up to measure this systematically?",
    referenceSolution:
      "Set up AgentCore Evaluations with its built-in metrics, which explicitly include tool selection and parameter accuracy (alongside correctness, helpfulness, instruction following, faithfulness, goal success rate, etc.) - directly addressing the stated concern about wrong tool calls and malformed parameters, rather than only measuring generic answer quality. Evaluations integrates with Strands/LangGraph/OpenTelemetry/OpenInference for instrumentation, and results are visualized in CloudWatch via AgentCore Observability Insights, giving the team ongoing, systematic visibility into trends rather than relying on ad hoc spot-checks. If the built-in metrics aren't specific enough, a custom evaluator can be defined by picking a judge model and a prompt with defined result scales and an evaluation level (session, trace, or tool call) - tool-call level would be the right granularity here.",
    rubricNotes:
      "Correctness: must name AgentCore Evaluations and specifically call out the built-in tool selection / parameter accuracy metrics, and should mention CloudWatch/AgentCore Observability Insights as where results get visualized. A strong answer also mentions defining a custom evaluator at tool-call-level granularity.",
    tags: ["agentcore", "model-evaluation"],
    services: ["bedrock-agentcore"],
    patterns: ["agentic-single-agent-tools"],
    options: [
      {
        label: "A",
        text: "AgentCore Evaluations' built-in tool selection / parameter accuracy metrics, visualized via CloudWatch AgentCore Observability Insights, with a custom tool-call-level evaluator as a fallback for deeper specificity.",
        isCorrect: true,
        rubric:
          "Correct: directly names the built-in metrics that measure exactly the stated concern and the visualization layer for ongoing trend review.",
      },
      {
        label: "B",
        text: "Rely on periodic manual spot-checks by a QA engineer reading through session transcripts.",
        isCorrect: false,
        rubric:
          "Wrong: this is exactly the ad hoc approach the team wants to move away from, and doesn't scale to systematic, ongoing measurement.",
      },
      {
        label: "C",
        text: "Use SageMaker Clarify to detect bias in the agent's tool-selection decisions.",
        isCorrect: false,
        rubric:
          "Wrong tool: Clarify is for bias/explainability analysis on ML models, not for measuring an agent's tool-selection/parameter accuracy.",
      },
      {
        label: "D",
        text: "Add more detailed tool descriptions to the Action Groups/tool definitions and assume that alone will fix the accuracy issue.",
        isCorrect: false,
        rubric:
          "Addresses a plausible contributing cause but doesn't give the team any way to actually measure whether tool selection improved, which is the stated requirement.",
      },
    ],
  },

  // ---------------------------------------------------------------------
  // Domain 4: Operational Efficiency and Optimization (additional scenarios)
  // ---------------------------------------------------------------------
  {
    slug: "prompt-caching-static-system-prompt",
    title: "Cutting repeated-call overhead for a document-QA assistant with a long static prompt",
    type: "OPTIMIZE",
    difficulty: "EASY",
    domainSlug: "operational-efficiency",
    situation:
      "A document-QA assistant uses a long, fixed system prompt (detailed instructions plus several few-shot examples) on every call, with only the user's question changing between calls. The team wants to cut the latency/cost overhead of re-processing that same long static prefix on every single request.",
    constraints:
      "- System prompt + few-shot examples are identical across calls, only the user question varies\n- Want to avoid re-tokenizing/re-processing the static portion every time\n- High call volume against this same static prefix\n- Prefer a native Bedrock capability over building custom caching infrastructure",
    question:
      "What's the right caching mechanism here, and how does it differ from a semantic cache?",
    referenceSolution:
      "Use Bedrock's native prompt caching: cache the static prompt prefix (system instructions + few-shot examples), placing the dynamic user question after a cache checkpoint, so the static part doesn't need to be re-tokenized/re-processed on every call - cached reads are discounted per token versus a full fresh pass. This is distinct from semantic caching, which caches full prompt+response pairs keyed by embedding similarity to skip the model call entirely for near-duplicate questions; here the user's question genuinely varies each time, so there's no repeat full-response caching opportunity, but the surrounding static prefix repeats constantly, which is exactly what prompt caching targets. No custom caching infrastructure (vector store, embedding pipeline) is needed since this is a native Bedrock feature.",
    rubricNotes:
      "Correctness: must recommend native Bedrock prompt caching of the static prefix via a cache checkpoint, and correctly distinguish it from semantic caching - conflating the two is a common mistake since both are called 'caching' in this domain.",
    tags: ["caching", "cost-optimization"],
    services: [],
    patterns: ["cost-optimized-tiered-routing"],
    options: [
      {
        label: "A",
        text: "Bedrock native prompt caching of the static prefix, with the varying question placed after a cache checkpoint.",
        isCorrect: true,
        rubric:
          "Correct: targets exactly the repeated static prefix, using the native per-token-discounted caching mechanism built for this.",
      },
      {
        label: "B",
        text: "Semantic caching of prompt+response pairs in a vector store, since that's the standard caching solution for LLM apps.",
        isCorrect: false,
        rubric:
          "Wrong fit: semantic caching targets near-duplicate full queries, but here the question content genuinely varies each time while only the static prefix repeats.",
      },
      {
        label: "C",
        text: "CloudFront edge caching in front of the API, keyed on the request body.",
        isCorrect: false,
        rubric:
          "Wrong fit: edge caching needs near-identical/fingerprinted requests to produce cache hits, and the varying user question breaks that match almost every time.",
      },
      {
        label: "D",
        text: "Shorten the system prompt and remove the few-shot examples entirely to reduce per-call token cost.",
        isCorrect: false,
        rubric:
          "Addresses a different lever and doesn't solve the actual ask of avoiding repeated reprocessing of a prefix that provides real value, and may hurt output quality.",
      },
    ],
  },
  {
    slug: "edge-caching-cloudfront-deterministic-faq",
    title: "Caching a public, read-only AI-generated FAQ page at the edge",
    type: "OPTIMIZE",
    difficulty: "EASY",
    domainSlug: "operational-efficiency",
    situation:
      "About 50 fixed FAQ answers, generated once by a Bedrock model, are requested repeatedly and identically by public, unauthenticated visitors and rarely change.",
    constraints: "",
    question:
      "Which caching tier fits best?",
    referenceSolution:
      "Use edge caching via CloudFront in front of API Gateway/Lambda/Bedrock: since requests for these ~50 FAQ questions are genuinely identical/fingerprintable (not just semantically similar) and the traffic is public/unauthenticated, CloudFront can serve repeat requests straight from the edge without invoking the model again at all - a stronger fit here than semantic caching, which exists specifically for differently-phrased-but-same-intent queries, a complexity this fixed, deterministic FAQ set doesn't have. Set a TTL appropriate to how often the underlying answers actually change, or invalidate the cache explicitly on content updates, since CloudFront won't automatically know when upstream content changes.",
    rubricNotes:
      "Correctness: must recommend CloudFront/edge caching specifically for this exact-match, deterministic, public-traffic case, and should explain why it's a simpler fit than semantic caching here. Should mention TTL or explicit invalidation tied to content update frequency.",
    tags: ["caching", "cost-optimization"],
    services: [],
    patterns: ["cost-optimized-tiered-routing"],
    options: [
      {
        label: "A",
        text: "CloudFront edge caching of the fingerprinted/deterministic requests, with TTL or invalidation tied to content update frequency.",
        isCorrect: true,
        rubric:
          "Correct: exact-match, public, repeat requests are exactly what edge caching serves without re-invoking the model.",
      },
      {
        label: "B",
        text: "Semantic caching with an embedding-based similarity lookup, since that's the standard LLM caching approach.",
        isCorrect: false,
        rubric:
          "Overkill: the requests are genuinely identical, not just similar, so an embedding+vector-store lookup adds unneeded overhead versus the simpler edge cache.",
      },
      {
        label: "C",
        text: "Bedrock native prompt caching of the system prompt used to generate FAQ answers.",
        isCorrect: false,
        rubric:
          "Wrong fit: prompt caching only discounts the static prefix of each call, but the goal here is to avoid calling the model at all for a repeated exact request.",
      },
      {
        label: "D",
        text: "No caching; pre-generate all 50 answers once and store them as static JSON served directly, bypassing the API entirely.",
        isCorrect: false,
        rubric:
          "A legitimate alternative design in some contexts, but given the existing per-question generation pipeline already in production, caching that endpoint with CloudFront is the simpler fix without building a new static-content pipeline.",
      },
    ],
  },
  {
    slug: "token-efficiency-cost-explorer-attribution",
    title: "Figuring out which feature is driving a surprise Bedrock bill",
    type: "OPTIMIZE",
    difficulty: "EASY",
    domainSlug: "operational-efficiency",
    situation:
      "A company's monthly Bedrock bill jumped significantly, but the app has several distinct GenAI features (chat assistant, document summarizer, image-caption generator) sharing the same AWS account, and the team doesn't know which feature is responsible for the increase or whether any individual request is unexpectedly expensive.",
    constraints:
      "- Multiple distinct features share one AWS account/Bedrock usage\n- Need to attribute cost to the specific feature responsible\n- Also want a way to estimate/check a request's token cost before actually invoking the model, for future prevention\n- Should use native AWS tooling, not build custom usage tracking from scratch",
    question:
      "What should the team use to diagnose the current bill and prevent future surprises?",
    referenceSolution:
      "Use AWS Cost Explorer to attribute model costs to specific business functions/features, which directly answers 'which feature is driving the bill.' For preventing future surprises, pair this with the CountTokens API - a free call that returns token count for a request without running inference - so the team can estimate cost and check context-limit fit before invoking the model, catching unexpectedly large requests before they're sent. CloudWatch's native InputTokenCount/outputTokenCount metrics also help monitor ongoing usage per integration once tagging/dashboards are in place.",
    rubricNotes:
      "Correctness: must name Cost Explorer for cost attribution and CountTokens for free pre-call token estimation - a generic 'look at the billing dashboard' answer misses the actual tools. Should connect CountTokens to catching oversized requests before they're sent.",
    tags: ["cost-optimization"],
    services: [],
    patterns: ["cost-optimized-tiered-routing"],
    options: [
      {
        label: "A",
        text: "AWS Cost Explorer to attribute costs per feature/business function, plus the free CountTokens API to estimate/check request size before invoking the model going forward.",
        isCorrect: true,
        rubric:
          "Correct: Cost Explorer diagnoses the current bill by feature, and CountTokens prevents future oversized-request surprises for free.",
      },
      {
        label: "B",
        text: "Set each feature's Bedrock calls to use a smaller, cheaper model across the board until the bill drops back down.",
        isCorrect: false,
        rubric:
          "Wrong: doesn't diagnose which feature is actually responsible, and may unnecessarily degrade quality on features that weren't the real cost driver.",
      },
      {
        label: "C",
        text: "Manually review CloudTrail logs line by line for the past month to tally up individual InvokeModel calls per feature.",
        isCorrect: false,
        rubric:
          "Wrong approach: CloudTrail is for auditing API activity/access, not built for aggregate cost attribution the way Cost Explorer is - slow and non-scalable by comparison.",
      },
      {
        label: "D",
        text: "Wait for next month's bill to see if the increase was a one-time anomaly before investigating further.",
        isCorrect: false,
        rubric:
          "Wrong: doesn't address the stated need to diagnose the current spike and sets up no prevention mechanism for the future.",
      },
    ],
  },
  {
    slug: "context-window-pruning-rag-chunks",
    title: "Trimming an overloaded RAG context window without losing answer quality",
    type: "OPTIMIZE",
    difficulty: "MEDIUM",
    domainSlug: "operational-efficiency",
    situation:
      "A RAG assistant injects the top 20 Knowledge Base chunks into every prompt, driving up cost and latency. Many are probably irrelevant, but the team can't cut volume arbitrarily without hurting answer quality.",
    constraints: "",
    question:
      "Which context-optimization techniques should be applied, and how should the trade-off be validated?",
    referenceSolution:
      "Apply context window optimization: reduce the number of retrieved chunks actually injected (retrieve top-20 but only pass through the top-k most relevant after a relevance-score cutoff, or re-rank and truncate), and filter chunks by metadata to drop ones that are off-topic for the query even if they scored reasonably on similarity. This directly targets the likely cause - many of the 20 chunks being irrelevant padding - rather than guessing at a smaller fixed number. To validate the trade-off isn't hurting quality, use Bedrock Evaluations to compare answer quality at different chunk counts/thresholds against a representative query set, rather than just picking an arbitrary smaller number and hoping it's fine.",
    rubricNotes:
      "Correctness: must recommend reducing/filtering retrieved chunks via relevance-score cutoff, re-ranking, and/or metadata filtering rather than arbitrarily picking a smaller fixed count, and must mention validating the change with Bedrock Evaluations against real queries.",
    tags: ["cost-optimization", "rag"],
    services: ["bedrock-knowledge-bases"],
    patterns: ["rag-ingestion-pipeline"],
    options: [
      {
        label: "A",
        text: "Filter/re-rank chunks by relevance score and metadata before injecting them, keep only the most relevant subset, and validate quality impact with Bedrock Evaluations across chunk-count settings.",
        isCorrect: true,
        rubric:
          "Correct: targets the actual cause (irrelevant chunk padding) with a relevance-based mechanism and validates the trade-off with real data.",
      },
      {
        label: "B",
        text: "Arbitrarily cut the retrieved chunk count from 20 to 5 across the board, without any relevance-based filtering, to save cost quickly.",
        isCorrect: false,
        rubric:
          "Wrong: an arbitrary cut risks dropping genuinely relevant chunks while keeping irrelevant ones that happened to rank in the top 5, with no validation.",
      },
      {
        label: "C",
        text: "Keep retrieving and injecting all 20 chunks, but switch to a smaller, cheaper model to offset the higher token volume's cost.",
        isCorrect: false,
        rubric:
          "Addresses cost partially but not the root inefficiency, and risks quality loss from using a smaller model on a noisier, unfiltered context.",
      },
      {
        label: "D",
        text: "Increase the number of retrieved chunks to 30 and let the model's larger context window sort out relevance itself.",
        isCorrect: false,
        rubric:
          "Wrong direction: increases cost/latency further and pushes irrelevance-filtering work onto the model instead of handling it at retrieval time.",
      },
    ],
  },
  {
    slug: "latency-optimized-inference-ttft",
    title: "Reducing time-to-first-token for a live voice assistant",
    type: "OPTIMIZE",
    difficulty: "EASY",
    domainSlug: "operational-efficiency",
    situation:
      "A voice assistant feels sluggish to users because of a noticeable pause before the response starts being spoken, even though total response generation time is reasonable. The team wants to specifically reduce the delay before the first token/words become available, not necessarily reduce total generation time.",
    constraints:
      "- The complaint is specifically about the pause before anything starts, not total completion time\n- Using Bedrock for inference\n- Want a configuration-level fix before considering bigger architectural changes\n- Streaming is already in use for playback",
    question:
      "What should the team configure to directly target this specific complaint?",
    referenceSolution:
      "Set `performanceConfig={'latency': 'optimized'}` on the Bedrock inference calls - this is explicitly designed to optimize Time to First Token (TTFT) along with Output Tokens Per Second and end-to-end latency, directly targeting the described complaint rather than only total generation time. Since streaming is already in use for playback, enabling latency-optimized inference compounds with it well: a lower TTFT means the streamed audio can start sooner even if total token count/generation time stays roughly the same.",
    rubricNotes:
      "Correctness: must name the specific `performanceConfig` latency-optimized setting and tie it explicitly to Time to First Token, distinguishing it from total-completion-time optimizations which address a different metric.",
    tags: ["cost-optimization"],
    services: [],
    patterns: ["realtime-low-latency-inference"],
    options: [
      {
        label: "A",
        text: "Set `performanceConfig={'latency': 'optimized'}` on Bedrock calls, which specifically targets Time to First Token.",
        isCorrect: true,
        rubric:
          "Correct: this is the documented setting that directly optimizes TTFT, matching the stated complaint about the initial pause.",
      },
      {
        label: "B",
        text: "Switch to a smaller, faster model to reduce total generation time.",
        isCorrect: false,
        rubric:
          "Addresses a different metric (total completion time) than the stated complaint about the delay before the first token appears.",
      },
      {
        label: "C",
        text: "Reduce `maxTokens` so the response finishes generating faster overall.",
        isCorrect: false,
        rubric:
          "Wrong target: a shorter maxTokens cap shortens total output length/time, not the delay before the first token is produced.",
      },
      {
        label: "D",
        text: "Disable streaming and return the full response at once, now that users won't notice incremental delay.",
        isCorrect: false,
        rubric:
          "Wrong direction: this would make the perceived pause worse, not better, since nothing is heard until the entire response is ready.",
      },
    ],
  },
  {
    slug: "batch-inference-bulk-document-processing",
    title: "Processing a large one-time archive of documents cost-effectively",
    type: "OPTIMIZE",
    difficulty: "MEDIUM",
    domainSlug: "operational-efficiency",
    situation:
      "A team needs to run a classification task over 2 million archived documents, once, as a backlog cleanup project. There's no user waiting on any individual result in real time, but the team's default habit is to call the real-time InvokeModel API in a loop from a script.",
    constraints:
      "- 2 million documents, one-time bulk job\n- No real-time/interactive latency requirement\n- Currently planned as a loop calling the real-time API per document\n- Wants the cheapest reasonable per-token option for this specific job",
    question:
      "What's the more cost-effective approach for this workload, and why does it fit better than the real-time API?",
    referenceSolution:
      "Use Bedrock Batch Inference instead of looping real-time InvokeModel calls: submit the documents together via S3 and retrieve the results back via S3, which is explicitly the cheapest-per-token option when latency doesn't matter - exactly this job's profile. Looping the real-time API per document not only costs more per token for this non-interactive workload but also risks hitting throttling/rate limits across 2 million sequential or naively-parallelized calls, which Batch Inference is designed to avoid by handling the bulk submission natively.",
    rubricNotes:
      "Correctness: must recommend Bedrock Batch Inference specifically (S3-based submission/retrieval) and explain that it's the cheapest per-token option for non-interactive bulk workloads - the real-time API being more expensive and prone to throttling at this volume should be named as the reason to avoid it.",
    tags: ["cost-optimization"],
    services: ["bedrock-batch-inference"],
    patterns: ["batch-offline-processing"],
    options: [
      {
        label: "A",
        text: "Bedrock Batch Inference, submitting documents via S3 and retrieving results via S3 - the cheapest per-token option for this non-interactive bulk job.",
        isCorrect: true,
        rubric:
          "Correct: matches the documented cheapest-per-token mechanism built specifically for non-interactive bulk workloads.",
      },
      {
        label: "B",
        text: "Keep using the real-time InvokeModel API in a loop, but add more parallel worker threads to speed it up.",
        isCorrect: false,
        rubric:
          "Wrong: doesn't address the higher per-token cost of real-time calls, and more aggressive parallel looping is more likely to hit throttling at this volume.",
      },
      {
        label: "C",
        text: "Use Provisioned Throughput so the real-time API has guaranteed capacity for the full 2 million calls.",
        isCorrect: false,
        rubric:
          "Wrong fit: Provisioned Throughput is an ongoing capacity commitment, not suited to a one-time bulk job with no interactive latency need.",
      },
      {
        label: "D",
        text: "Split the work across multiple AWS accounts to work around any one account's request-rate limits.",
        isCorrect: false,
        rubric:
          "Wrong approach: adds operational complexity and doesn't address the core issue of using the wrong, more-expensive API shape for a non-interactive bulk job.",
      },
    ],
  },
  {
    slug: "capacity-planning-tpm-rpm-quota",
    title: "Planning Bedrock capacity ahead of a known traffic spike",
    type: "OPTIMIZE",
    difficulty: "MEDIUM",
    domainSlug: "operational-efficiency",
    situation:
      "A product launch in six weeks will multiply a chat assistant's traffic several times over, and the team wants no throttling on launch day.",
    constraints: "",
    question:
      "How should the team plan and validate Bedrock capacity ahead of the launch?",
    referenceSolution:
      "Work from projected tokens per minute (TPM) and requests per minute (RPM) for the expected launch-day traffic multiple, and use the AWS Service Quotas Bedrock capacity-planning tool to check current quotas against that projection. If projected TPM/RPM would exceed current quotas, request a quota increase well ahead of launch, since quota increases aren't always instant, or move the workload onto Provisioned Throughput if traffic is also fairly predictable/sustained rather than bursty-and-brief. CloudFormation templates can help template the capacity setup consistently. This gives the team a concrete, measurable plan rather than assuming on-demand serverless scaling alone will handle an N-times traffic multiple without any proactive quota check.",
    rubricNotes:
      "Correctness: must mention working from TPM/RPM projections and the Service Quotas Bedrock capacity-planning tool specifically, plus requesting a quota increase with adequate lead time. Should at least consider Provisioned Throughput if the increased traffic is sustained/predictable.",
    tags: ["cost-optimization"],
    services: ["bedrock-provisioned-throughput"],
    patterns: ["cost-optimized-tiered-routing"],
    options: [
      {
        label: "A",
        text: "Project TPM/RPM for the launch traffic multiple, check against current quotas via the Service Quotas Bedrock capacity-planning tool, and request a quota increase well ahead of launch (or move to Provisioned Throughput if traffic will be sustained).",
        isCorrect: true,
        rubric:
          "Correct: concrete, measurable projection plus the dedicated quota-planning tool and adequate lead time for an increase.",
      },
      {
        label: "B",
        text: "Do nothing proactively, since Bedrock on-demand is serverless and scales automatically to any traffic level.",
        isCorrect: false,
        rubric:
          "Wrong: on-demand still operates within account-level quotas, which can throttle requests if traffic exceeds them regardless of serverless infrastructure.",
      },
      {
        label: "C",
        text: "Switch entirely to Provisioned Throughput sized for the peak launch-day traffic level, even though current baseline traffic is much lower.",
        isCorrect: false,
        rubric:
          "Wasteful: this means paying for peak-level guaranteed capacity every day indefinitely, not just during the actual spike window.",
      },
      {
        label: "D",
        text: "Wait until the week of launch to check whether current quotas are sufficient, since the exact traffic multiple is still just a projection.",
        isCorrect: false,
        rubric:
          "Wrong: leaves little to no lead time to actually get a quota increase processed, risking the last-minute scramble/throttling the team wants to avoid.",
      },
    ],
  },
  {
    slug: "connection-pooling-reliability-tuning",
    title: "Tuning retry and connection settings for a flaky high-throughput integration",
    type: "OPTIMIZE",
    difficulty: "HARD",
    domainSlug: "operational-efficiency",
    situation:
      "A backend service makes frequent Bedrock calls through an HTTP client and the team is seeing occasional transient failures under load, plus suspects connection overhead is adding unnecessary latency. They want concrete, specific settings rather than vague 'add retries' guidance, and want to avoid a thundering-herd retry storm if many clients fail at once.",
    constraints:
      "- High call volume through one HTTP client\n- Occasional transient failures under load, currently with no retry logic at all\n- Suspected connection-setup overhead adding latency\n- Must avoid synchronized retry storms across many clients failing simultaneously",
    question:
      "What specific retry and connection-pooling settings should be configured?",
    referenceSolution:
      "For retries, use exponential backoff starting at 100ms with a 2x backoff factor, capped at 3-5 retry attempts, plus jitter of about plus/minus 100ms specifically to avoid synchronized retries across clients - these are the standard documented values for this pattern. For connection overhead, configure HTTP connection pooling to maintain 10-20 connections per instance with a connection TTL of 60-300 seconds, which balances resource utilization against the benefit of connection reuse without holding stale connections open indefinitely.",
    rubricNotes:
      "Correctness: should cite the specific documented numbers - exponential backoff starting at 100ms, 2x factor, 3-5 max attempts, ~±100ms jitter; connection pooling of 10-20 connections per instance with 60-300s TTL - rather than vague guidance. The jitter detail specifically addresses the thundering-herd concern.",
    tags: ["cost-optimization"],
    services: [],
    patterns: ["realtime-low-latency-inference"],
    options: [
      {
        label: "A",
        text: "Exponential backoff (100ms start, 2x factor, 3-5 max attempts, ~±100ms jitter) plus connection pooling of 10-20 connections per instance with a 60-300s TTL.",
        isCorrect: true,
        rubric:
          "Correct: matches the documented reliability-pattern numbers exactly, including the jitter that prevents synchronized retry storms.",
      },
      {
        label: "B",
        text: "Retry immediately and repeatedly with no backoff delay until each call succeeds or a very high attempt cap is hit.",
        isCorrect: false,
        rubric:
          "Wrong: risks making transient failures worse under load and does nothing to prevent a synchronized retry storm across clients.",
      },
      {
        label: "C",
        text: "Use a single long-lived connection per instance with no pool and no TTL, to avoid any new-connection overhead ever.",
        isCorrect: false,
        rubric:
          "Wrong: a single connection becomes a throughput bottleneck under real concurrent load, and no TTL risks accumulating stale/broken connections.",
      },
      {
        label: "D",
        text: "Exponential backoff with no jitter, since jitter adds unnecessary randomness/complexity to otherwise predictable retry timing.",
        isCorrect: false,
        rubric:
          "Wrong: omitting jitter is exactly what causes synchronized retry storms when many clients fail around the same moment and retry on the same schedule.",
      },
    ],
  },
  {
    slug: "geographic-vs-global-cross-region-inference",
    title: "Choosing between geographic and global cross-region inference profiles",
    type: "OPTIMIZE",
    difficulty: "MEDIUM",
    domainSlug: "operational-efficiency",
    situation:
      "A company serving EU customers wants better throughput and resilience from cross-region inference, but has a data-residency requirement that inference processing stay within the EU geography. A separate internal tool with no data-residency constraints just wants maximum throughput and the best available cost savings.",
    constraints:
      "- EU customer-facing workload has a hard data-residency requirement (EU only)\n- Internal tool has no residency constraint and wants maximum throughput/cost savings\n- Both want cross-region inference's resilience/throughput benefits where applicable\n- Need to pick the right inference-profile type for each",
    question:
      "Which inference profile type fits each workload, and what's the cost/behavior difference?",
    referenceSolution:
      "For the EU customer-facing workload, use a Geographic cross-region inference profile, which selects the optimal region within your geography - satisfying the data-residency requirement, at standard pricing. For the internal tool with no residency constraint, use a Global cross-region inference profile instead, which selects the optimal region across all commercial AWS regions, maximizing throughput and giving roughly 10% cost savings, priced based on where the call originated - a better fit since there's no reason to restrict routing to one geography for a purely throughput/cost-driven need. Regardless of profile type, data is encrypted in transit and logged in CloudTrail either way, and the target regions don't need to be pre-enabled in the account - but watch for the common SCP gotcha, since Organizations policies can still silently block regions for either profile type if not configured to allow them.",
    rubricNotes:
      "Correctness: must correctly map Geographic to the EU data-residency workload and Global to the internal unconstrained workload, and should mention the ~10% cost savings specifically associated with Global profiles. Should note both still log to CloudTrail/encrypt in transit, and ideally flag the SCP-blocking gotcha.",
    tags: ["cross-region-inference", "cost-optimization"],
    services: ["bedrock-cross-region-inference"],
    patterns: ["realtime-low-latency-inference"],
    options: [
      {
        label: "A",
        text: "Geographic profile for the EU-residency-constrained workload; Global profile, with ~10% cost savings, for the unconstrained internal tool.",
        isCorrect: true,
        rubric:
          "Correct: matches the documented residency-vs-throughput trade-off between the two profile types, including the Global profile's cost-savings figure.",
      },
      {
        label: "B",
        text: "Use a Global profile for both workloads, since it maximizes throughput and offers the best cost savings regardless of use case.",
        isCorrect: false,
        rubric:
          "Wrong: a Global profile can route processing outside the EU, violating the EU customer-facing workload's hard data-residency requirement.",
      },
      {
        label: "C",
        text: "Use a Geographic profile for both workloads to keep configuration simple and consistent.",
        isCorrect: false,
        rubric:
          "Wrong: needlessly restricts the internal tool, which has no residency constraint, to one geography, giving up extra throughput and ~10% cost savings for no benefit.",
      },
      {
        label: "D",
        text: "Avoid cross-region inference profiles entirely for the EU workload and pin it to a single fixed region, while using Global for the internal tool.",
        isCorrect: false,
        rubric:
          "More rigid than necessary for the EU case: a single fixed region forfeits the resilience/throughput benefit a Geographic profile would still provide while respecting residency.",
      },
    ],
  },
  {
    slug: "hybrid-search-retrieval-relevancy",
    title: "Improving weak retrieval relevancy in a technical-support knowledge base",
    type: "OPTIMIZE",
    difficulty: "MEDIUM",
    domainSlug: "operational-efficiency",
    situation:
      "A technical-support RAG system retrieves chunks using pure vector/semantic search, but support engineers report the retrieved chunks often miss documents that contain the exact error code or part number the user mentioned, even when a semantically-similar but keyword-mismatched chunk ranks higher.",
    constraints:
      "- Users often search by exact error codes/part numbers (precise keyword matches matter)\n- Pure semantic search sometimes ranks a vaguely-related chunk above the chunk containing the exact match\n- Want improved relevancy without losing the benefits of semantic search for more conversational queries\n- Using OpenSearch Serverless as the vector store",
    question:
      "What retrieval approach should replace or augment pure vector search here?",
    referenceSolution:
      "Switch to hybrid search - combining vector (semantic) search with keyword search - which generally beats pure semantic search for relevancy, and directly addresses this scenario's problem: a keyword-based component reliably surfaces the chunk containing an exact error code or part number even when its semantic embedding similarity alone wouldn't rank it highest. OpenSearch Serverless supports hybrid search natively, so this doesn't require abandoning the existing vector store. The team should also consider query preprocessing - extracting keywords specifically to support the hybrid search's keyword component, and normalizing query style to match the corpus - and may build a custom hybrid scoring function if the default blend between vector and keyword relevance needs tuning.",
    rubricNotes:
      "Correctness: must recommend hybrid search (vector + keyword combined) specifically, not just 'improve the embedding model' or 'retrieve more chunks,' and should connect it directly to the exact-match failure mode described. Bonus for mentioning query preprocessing or custom hybrid scoring.",
    tags: ["rag", "vector-stores"],
    services: ["opensearch-serverless"],
    patterns: ["rag-ingestion-pipeline"],
    options: [
      {
        label: "A",
        text: "Hybrid search combining vector and keyword search in OpenSearch Serverless, reliably surfacing exact error-code/part-number matches alongside semantically-relevant results.",
        isCorrect: true,
        rubric:
          "Correct: directly fixes the exact-match relevancy gap pure semantic search structurally can't guarantee, while keeping the existing vector store.",
      },
      {
        label: "B",
        text: "Switch to a larger, more capable embedding model to improve semantic similarity scoring.",
        isCorrect: false,
        rubric:
          "Wrong fix: even a better embedding model doesn't guarantee an exact-match chunk with low semantic similarity to the phrasing used will rank near the top.",
      },
      {
        label: "C",
        text: "Increase the number of retrieved chunks from the current setting so the right chunk is more likely to appear somewhere in the results.",
        isCorrect: false,
        rubric:
          "Wrong: increases cost/latency and context noise without fixing the underlying ranking problem - the correct chunk may still rank outside even a larger window.",
      },
      {
        label: "D",
        text: "Migrate from OpenSearch Serverless to Amazon S3 Vectors for better semantic search accuracy.",
        isCorrect: false,
        rubric:
          "Wrong fix: the problem isn't which vector store's semantic search is more accurate - it's that pure semantic search structurally misses exact-keyword signals, which hybrid search addresses, not a store migration.",
      },
    ],
  },
  {
    slug: "structured-output-json-efficiency",
    title: "Making a data-extraction pipeline more efficient and reliable",
    type: "OPTIMIZE",
    difficulty: "EASY",
    domainSlug: "operational-efficiency",
    situation:
      "A pipeline uses an LLM to extract fields (name, date, amount, category) from scanned receipts, currently prompting the model to 'describe what you find' in free-form prose, then parsing that prose with regex downstream. The regex parsing is brittle and breaks whenever the model phrases its description slightly differently, and responses are often longer and more expensive than needed.",
    constraints:
      "- Downstream parsing depends on correctly extracting from the model's free-form prose output\n- Current regex parsing breaks on minor phrasing variation\n- Responses are longer/more expensive than necessary for a fixed set of fields\n- Fields to extract are well-defined and consistent (name, date, amount, category)",
    question:
      "What should change about how the model is prompted to fix both the reliability and efficiency issues?",
    referenceSolution:
      "Use structured output: prompt the model to return a fixed JSON template with exactly the required fields, rather than free-form prose - this directly fixes both issues at once. Reliability improves because downstream parsing becomes a straightforward JSON parse against a known schema instead of brittle regex matching against varying natural-language phrasing. Efficiency improves because a structured JSON response is typically shorter than an equivalent free-form description and caps/controls the response format and length more predictably, complementary to using maxTokens as a backstop. A schema-validation step after parsing can catch malformed JSON if it ever occurs, but structured output prompting itself, with a few-shot example of a correctly-filled template, should make malformed responses rare.",
    rubricNotes:
      "Correctness: must recommend structured output (JSON/XML template) prompting as the fix for both the reliability and efficiency problems named in the scenario - an answer addressing only one of the two is incomplete.",
    tags: ["prompt-engineering"],
    services: [],
    patterns: ["cost-optimized-tiered-routing"],
    options: [
      {
        label: "A",
        text: "Prompt for structured JSON output matching a fixed schema for the required fields, replacing free-form prose and brittle regex parsing.",
        isCorrect: true,
        rubric:
          "Correct: fixes both the reliability problem (predictable schema to parse) and the efficiency problem (shorter, controlled response format) at once.",
      },
      {
        label: "B",
        text: "Keep the free-form prose output but write a more sophisticated regex/NLP parser to handle more phrasing variations.",
        isCorrect: false,
        rubric:
          "Wrong direction: treats the symptom without fixing the root cause, and does nothing about the unnecessary response-length/cost issue.",
      },
      {
        label: "C",
        text: "Add a strict maxTokens cap to shorten responses, keeping the free-form prose format otherwise unchanged.",
        isCorrect: false,
        rubric:
          "Partially addresses cost but not reliability: still unstructured and just as prone to regex-breaking phrasing variation, and risks truncating a field mid-sentence.",
      },
      {
        label: "D",
        text: "Switch to a larger, more capable model so its free-form descriptions are more consistently worded.",
        isCorrect: false,
        rubric:
          "Wrong: a larger model doesn't structurally guarantee parseable output the way a defined JSON schema does, and increases cost without addressing the actual fix.",
      },
    ],
  },
  {
    slug: "temperature-top-p-ab-testing",
    title: "Tuning generation parameters for a creative-writing feature without guesswork",
    type: "OPTIMIZE",
    difficulty: "MEDIUM",
    domainSlug: "operational-efficiency",
    situation:
      "A creative-writing assistant feature currently uses default temperature and top_p settings inherited from an unrelated feature in the same app. Users report outputs feel either too repetitive/predictable or occasionally too random/off-topic, and the team isn't sure which parameters to adjust or how to confirm a change is actually an improvement before rolling it out broadly.",
    constraints:
      "- Current settings were copied from an unrelated feature, not tuned for this one\n- User feedback suggests both 'too predictable' and 'too random' complaints exist, inconsistently\n- Want a validated change, not a guess-and-ship adjustment\n- Should not adjust temperature and top_p simultaneously as competing, redundant controls",
    question:
      "How should the team approach tuning these parameters, and how should the change be validated before full rollout?",
    referenceSolution:
      "Treat temperature and top_p as alternative, not combined, randomness controls - specify one or the other, not both at once, to avoid confounding their effects. Given the mixed 'too predictable' vs. 'too random' feedback, the team likely needs a moderate, deliberately-chosen value rather than an untuned default copied from a different feature's needs. To validate rather than guess, A/B test candidate parameter settings using Bedrock Evaluations or CloudWatch Evidently against a representative set of writing prompts, comparing output quality/variety with real data before rolling a single new setting out broadly.",
    rubricNotes:
      "Correctness: must note that temperature and top_p are alternatives (specify one or the other, not both), and must recommend A/B testing/validating the chosen setting with Bedrock Evaluations or CloudWatch Evidently before a full rollout. Missing either point should be marked down.",
    tags: ["model-evaluation", "prompt-engineering"],
    services: [],
    patterns: ["cost-optimized-tiered-routing"],
    options: [
      {
        label: "A",
        text: "Pick either temperature or top_p, not both, as the randomness control, and A/B test candidate values with Bedrock Evaluations or CloudWatch Evidently against real writing prompts before full rollout.",
        isCorrect: true,
        rubric:
          "Correct: avoids combining redundant randomness controls and validates the change with real data before broad rollout.",
      },
      {
        label: "B",
        text: "Set both temperature and top_p to moderate custom values simultaneously, reasoning that combining both gives finer control over randomness.",
        isCorrect: false,
        rubric:
          "Wrong: specifying both at once is the documented anti-pattern - they're meant to be used as alternatives, and combining them makes the effect on output harder to reason about and tune.",
      },
      {
        label: "C",
        text: "Pick a new temperature value based on the team's best intuition about what 'feels right' and ship it to all users immediately.",
        isCorrect: false,
        rubric:
          "Wrong: exactly the guess-and-ship approach the team wants to avoid, with no A/B validation confirming an actual improvement before full rollout.",
      },
      {
        label: "D",
        text: "Leave temperature and top_p at their inherited defaults, since changing generation parameters is risky, and instead address the complaints purely through prompt wording changes.",
        isCorrect: false,
        rubric:
          "Incomplete: the inherited defaults were never tuned for this feature in the first place, so leaving them untouched doesn't address the root cause of the mismatched-feel complaints.",
      },
    ],
  },
];
