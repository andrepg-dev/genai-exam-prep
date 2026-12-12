import type { ScenarioRaw } from "./scenarios";

export const SCENARIOS: ScenarioRaw[] = [
  // ---------------------------------------------------------------------
  // Domain 5: Managing Models with SageMaker AI (13 scenarios)
  // ---------------------------------------------------------------------
  {
    slug: "shadow-testing-before-promoting-recommendation-model",
    title: "Validating a new recommendation model without risking the customer experience",
    type: "OPTIMIZE",
    difficulty: "EASY",
    domainSlug: "sagemaker",
    situation:
      "A retail team has a new product-recommendation model they believe is better than production, but they're not fully confident yet and don't want to risk showing worse recommendations to real customers while they find out.",
    constraints:
      "- Must compare the new model's behavior against real, current production traffic patterns\n- Must not actually serve the new model's recommendations to any customer during evaluation\n- Team wants to review performance in the SageMaker console before deciding to promote",
    question: "What SageMaker capability fits this validation need?",
    referenceSolution:
      "Use SageMaker Shadow Testing: the new ('shadow') model variant receives a copy of real production traffic and its predictions are logged and compared against the production variant's, but the shadow variant's responses are never actually returned to customers. The team reviews the comparison in the SageMaker console and decides when (or whether) to promote the shadow variant to production. This exactly matches the requirement to validate against real traffic patterns with zero customer-facing risk - Canary or Linear rollouts, by contrast, do serve the new model to some real customers.",
    rubricNotes:
      "Correctness: must name Shadow Testing specifically and explain that it duplicates traffic without serving the shadow variant's responses to users. Should distinguish it from Canary/Linear (which do expose real users) and from offline batch evaluation (which doesn't use live traffic patterns).",
    tags: ["sagemaker-deployment", "model-evaluation"],
    services: [],
    patterns: [],
    options: [
      {
        label: "A",
        text: "SageMaker Shadow Testing: duplicate real traffic to the new variant, compare its predictions in the console, never serve its responses to customers.",
        isCorrect: true,
        rubric: "Correct: exactly the zero-risk, real-traffic comparison capability described.",
      },
      {
        label: "B",
        text: "A Canary deployment sending 5% of real traffic to the new model's actual responses.",
        isCorrect: false,
        rubric:
          "Wrong: Canary does serve the new model's real responses to a slice of customers - the team explicitly wants zero customer-facing exposure during this evaluation.",
      },
      {
        label: "C",
        text: "Offline batch evaluation against a static historical dataset, with no live traffic involved.",
        isCorrect: false,
        rubric:
          "Incomplete: a static historical dataset doesn't reflect current, real-time production traffic patterns the way Shadow Testing's live traffic duplication does.",
      },
      {
        label: "D",
        text: "Deploy both models behind a manual switch and have an internal employee flip between them while testing personally.",
        isCorrect: false,
        rubric:
          "Wrong: manual, ad hoc testing by one person doesn't validate against real production traffic volume/patterns the way Shadow Testing's automated comparison does.",
      },
    ],
  },
  {
    slug: "sagemaker-model-monitor-drift-type-selection",
    title: "Diagnosing which kind of drift explains a model's changing behavior",
    type: "OPTIMIZE",
    difficulty: "MEDIUM",
    domainSlug: "sagemaker",
    situation:
      "A credit-risk model's accuracy is unchanged, but it now leans heavily on \"zip code\" while formerly important features have faded in influence.",
    constraints: "",
    question:
      "Which Model Monitor monitoring type should be reviewed, and why?",
    referenceSolution:
      "Review feature-attribution drift monitoring. It compares training-time feature importance ranking against live feature importance ranking using the NDCG (Normalized Discounted Cumulative Gain) score, which is exactly the symptom described: predictions are still accurate, but the *relative influence* of features (zip code rising, others fading) has shifted. Data-quality drift would flag changes in the input feature distributions themselves (not which features matter most), and model-quality drift measures accuracy/error against Ground Truth labels (which the team says hasn't changed) - neither directly surfaces a change in feature importance ranking the way feature-attribution drift does.",
    rubricNotes:
      "Correctness: must identify feature-attribution drift specifically (mentioning NDCG is a strong signal of a complete answer) and explain why data-quality and model-quality drift don't fit this particular symptom (stable accuracy, shifting feature influence). Compliance: worth noting a feature like zip code gaining influence in a credit model is also a fairness red flag worth pairing with SageMaker Clarify.",
    tags: ["sagemaker-deployment", "model-evaluation", "bias-detection"],
    services: ["sagemaker-model-monitor"],
    patterns: [],
    options: [
      {
        label: "A",
        text: "Feature-attribution drift: compares training-time vs. live feature importance ranking via the NDCG score.",
        isCorrect: true,
        rubric: "Correct: directly measures the symptom described - a change in which features drive predictions, independent of overall accuracy.",
      },
      {
        label: "B",
        text: "Data-quality drift: compares the live input feature distributions against a training-time baseline.",
        isCorrect: false,
        rubric: "Wrong monitor for this symptom: it flags changes in input value distributions, not changes in which features the model weights most heavily.",
      },
      {
        label: "C",
        text: "Model-quality drift: compares live predictions against Ground Truth outcome labels once they're known.",
        isCorrect: false,
        rubric: "Wrong: the team already confirmed accuracy is stable via known outcomes, so model-quality drift wouldn't be flagging anything here.",
      },
      {
        label: "D",
        text: "Bias drift: compares fairness metrics across demographic groups over time.",
        isCorrect: false,
        rubric: "Not the direct answer: bias drift is a reasonable follow-up investigation (zip code is a classic fairness proxy), but the question asks what explains the described *feature-influence* symptom specifically, which is feature-attribution drift.",
      },
    ],
  },
  {
    slug: "sagemaker-clarify-bias-metrics-hiring",
    title: "Checking a hiring-screening dataset for bias before training even starts",
    type: "ARCHITECTURE",
    difficulty: "HARD",
    domainSlug: "sagemaker",
    situation:
      "An HR tech company is building a resume-screening model and wants to check their labeled training dataset for imbalances across candidate gender and age groups before they spend money training anything, so they can fix data problems rather than discover bias after the fact.",
    constraints:
      "- Must evaluate the training *dataset*, before a model has been trained\n- Needs to check for imbalance across defined demographic groups (gender, age)\n- Regulatory/reputational stakes require a documented, standard methodology rather than ad hoc analysis",
    question: "What should this team use, and which category of metrics applies at this stage?",
    referenceSolution:
      "Use SageMaker Clarify's pre-training bias metrics - Class Imbalance (CI), Difference in Proportions of Labels (DPL), KL/JS Divergence, Lp-norm, Total Variation Distance, Kolmogorov-Smirnov, and Conditional Demographic Disparity (CDD) - computed against the labeled training data with gender and age defined as 'facets' (the demographic groups being checked). This runs before any training happens, matching the requirement to catch data-level imbalance early. Post-training/explainability metrics (which features drove a given prediction) are a separate, later stage of Clarify analysis that applies once a model exists - not what's needed here.",
    rubricNotes:
      "Correctness: must specifically name SageMaker Clarify's *pre-training* bias metrics (at least a couple by name strengthens the answer) and the concept of defining 'facets' up front for the demographic groups being checked. Should distinguish pre-training metrics (dataset-level, before training) from Clarify's post-training explainability/feature-attribution analysis (model-level, after training) as the wrong stage for this specific ask.",
    tags: ["bias-detection", "responsible-ai", "compliance-governance"],
    services: ["sagemaker-clarify"],
    patterns: [],
    options: [
      {
        label: "A",
        text: "SageMaker Clarify pre-training bias metrics (e.g. Class Imbalance, DPL, CDD) computed on the labeled dataset with gender and age defined as facets.",
        isCorrect: true,
        rubric: "Correct: the purpose-built, dataset-level bias check that runs before training, matching every stated requirement.",
      },
      {
        label: "B",
        text: "SageMaker Clarify's post-training feature-attribution explainability report, run once an initial model exists.",
        isCorrect: false,
        rubric: "Wrong stage: this explains an already-trained model's predictions - it doesn't evaluate the raw training dataset for imbalance before training begins.",
      },
      {
        label: "C",
        text: "SageMaker Model Monitor's bias drift monitoring, scheduled to run after the model is deployed to production.",
        isCorrect: false,
        rubric: "Wrong stage entirely: Model Monitor evaluates a live, deployed model over time - it says nothing about the training dataset itself before any model exists.",
      },
      {
        label: "D",
        text: "A manual spreadsheet audit of a random sample of resumes, reviewed informally by the HR team.",
        isCorrect: false,
        rubric: "Wrong: an ad hoc manual sample doesn't give the standardized, defensible, regulator-friendly methodology the stakes call for, and doesn't scale to the full dataset the way Clarify's metrics do.",
      },
    ],
  },
  {
    slug: "ground-truth-active-learning-labeling-cost",
    title: "Cutting labeling cost for a large unlabeled image dataset",
    type: "OPTIMIZE",
    difficulty: "EASY",
    domainSlug: "sagemaker",
    situation:
      "A company has 2 million unlabeled product photos they need labeled (category + condition) to train a classifier. Sending every single image to human labelers would be accurate but expensive and slow.",
    constraints:
      "- 2 million images, no existing labels\n- Budget-conscious - full manual labeling of every image is too expensive\n- Still needs high label quality, not just cheap/noisy labels\n- No existing internal labeling workforce",
    question: "What's the most cost-effective way to get this dataset labeled at the needed quality?",
    referenceSolution:
      "Use SageMaker Ground Truth with its automated data labeling (active learning) enabled: Ground Truth trains its own model as labeling progresses, and once it's confident enough, auto-labels examples it's sure about while routing only the ambiguous ones to human labelers (Mechanical Turk, an internal team, or a professional labeling vendor) - this can cut labeling cost by up to ~70% compared to sending every image to a human. This directly satisfies both constraints: materially lower cost than full manual labeling, while keeping human review in the loop for the hard cases that most need it (unlike pure auto-labeling with no review at all).",
    rubricNotes:
      "Correctness: must mention Ground Truth's active-learning behavior specifically (training its own model, routing only ambiguous examples to humans) and ideally the ~70% cost reduction figure, not just 'use Ground Truth' generically. Cost: should contrast against sending every image to human labelers as the costly baseline being improved on.",
    tags: ["cost-optimization"],
    services: ["sagemaker-ground-truth"],
    patterns: [],
    options: [
      {
        label: "A",
        text: "SageMaker Ground Truth with automated data labeling: its own model auto-labels confident examples, only ambiguous ones go to human labelers.",
        isCorrect: true,
        rubric: "Correct: the active-learning behavior that cuts labeling cost by up to ~70% while keeping human review for the hard cases.",
      },
      {
        label: "B",
        text: "Send all 2 million images to Amazon Mechanical Turk for full manual labeling with no automation.",
        isCorrect: false,
        rubric: "Too expensive: this is the costly full-manual baseline the team is explicitly trying to avoid - it skips Ground Truth's active-learning cost savings entirely.",
      },
      {
        label: "C",
        text: "Ground Truth Plus, AWS's fully turnkey managed labeling service, for maximum convenience.",
        isCorrect: false,
        rubric: "Not the cost-optimal choice: Ground Truth Plus is a pricier, fully turnkey option (AWS experts manage the whole workflow) - a reasonable choice for convenience, but not the answer when the stated priority is minimizing cost.",
      },
      {
        label: "D",
        text: "Auto-label everything with a pre-trained image classifier and skip human review entirely to minimize cost.",
        isCorrect: false,
        rubric: "Wrong: fully automated labeling with zero human review risks low label quality, violating the 'still needs high label quality' requirement - Ground Truth's strength is routing only the uncertain cases to humans, not skipping review altogether.",
      },
    ],
  },
  {
    slug: "sagemaker-neo-edge-instance-mismatch",
    title: "Debugging a SageMaker Neo edge-deployment failure",
    type: "OPTIMIZE",
    difficulty: "MEDIUM",
    domainSlug: "sagemaker",
    situation:
      "A team compiled a PyTorch model with SageMaker Neo targeting a C5 instance type, successfully tested it, and is now trying to deploy that same Neo-compiled artifact to a cheaper M4 HTTPS endpoint to save cost - but endpoint creation keeps failing.",
    constraints:
      "- Model was compiled once with SageMaker Neo for a specific target\n- Team wants to save cost by hosting on a different (cheaper) instance family than it was compiled for\n- No budget for retraining the underlying model, only for compiling/deployment changes",
    question: "What's causing the deployment failure, and what's the correct fix?",
    referenceSolution:
      "A SageMaker Neo-compiled model must be deployed to an HTTPS endpoint using the same instance family it was compiled for - Neo's compilation step optimizes the model specifically for the target hardware, so a C5-compiled artifact cannot simply be hosted on an M4 endpoint. The fix is to recompile the same model with Neo targeting M4 (a fast, cheap recompilation step, not a retrain) and deploy that new artifact to the M4 endpoint. This preserves the 'no retraining budget' constraint, since recompiling for a new target is a lightweight Neo operation, not a training run.",
    rubricNotes:
      "Correctness: must identify the instance-family mismatch as the root cause and specify recompiling for the new target (not retraining the model) as the fix. Should distinguish this HTTPS-endpoint deployment path from true edge deployment via IoT Greengrass, which has its own separate requirements.",
    tags: ["edge-inference", "cost-optimization"],
    services: ["sagemaker-neo"],
    patterns: ["edge-iot-inference"],
    options: [
      {
        label: "A",
        text: "Neo-compiled artifacts are tied to their compilation target; recompile the model with Neo targeting M4, then deploy that new artifact to the M4 endpoint.",
        isCorrect: true,
        rubric: "Correct: identifies the actual constraint (compilation target must match the deployment instance family) and the lightweight, budget-compatible fix (recompile, don't retrain).",
      },
      {
        label: "B",
        text: "Retrain the entire model from scratch so it's compatible with any instance type.",
        isCorrect: false,
        rubric: "Wrong and unnecessary: this is a Neo compilation-target mismatch, not a training problem - retraining is expensive and outside the stated budget, and wouldn't even be the right fix if they did it.",
      },
      {
        label: "C",
        text: "Deploy the C5-compiled artifact to M4 anyway and expect SageMaker to transparently convert it at runtime.",
        isCorrect: false,
        rubric: "Wrong: there is no automatic runtime conversion between Neo compilation targets - this is exactly the failure the team is already hitting.",
      },
      {
        label: "D",
        text: "Switch to AWS IoT Greengrass deployment instead, since that avoids the instance-family requirement altogether.",
        isCorrect: false,
        rubric: "Not applicable here: IoT Greengrass is for true on-device edge deployment with its own separate setup - it doesn't solve wanting a cheaper *HTTPS endpoint* instance family, which still requires a matching Neo compilation target.",
      },
    ],
  },
  {
    slug: "model-registry-cicd-approval-workflow",
    title: "Automating promotion of approved models to production",
    type: "ARCHITECTURE",
    difficulty: "MEDIUM",
    domainSlug: "sagemaker",
    situation:
      "A data science team retrains a demand-forecasting model weekly. Right now, someone manually copies the new model artifact to production after eyeballing the metrics - which has already caused one incident where an under-performing version was accidentally promoted.",
    constraints:
      "- Weekly retraining cadence\n- Needs a clear, auditable approval gate before any version reaches production\n- Once approved, promotion should happen automatically, not via a manual copy step\n- Must catalog/version every trained model, not just the currently-deployed one",
    question: "How should model versioning, approval, and promotion be restructured?",
    referenceSolution:
      "Register every trained model version in SageMaker Model Registry under a Model Group (one group per use case), with each version carrying metadata and an approval status. A human (or automated evaluation gate) reviews metrics and sets the approval status to 'Approved' only for versions that pass; a CI/CD pipeline (CodePipeline) is triggered by that approval-status change and automates the deployment to production from there - removing the manual copy step and its associated risk. This gives both requirements at once: an auditable, explicit approval gate (the Registry's approval status, with full version history) and automatic, repeatable promotion (CodePipeline) once that gate is passed.",
    rubricNotes:
      "Correctness: must mention both halves - SageMaker Model Registry (Model Group, versions, approval status) for cataloging/gating, and CodePipeline (or equivalent CI/CD automation) triggered by approval for the automatic deployment step. An answer naming only one half is incomplete.",
    tags: ["sagemaker-deployment", "model-evaluation"],
    services: [],
    patterns: ["model-customization-pipeline"],
    options: [
      {
        label: "A",
        text: "SageMaker Model Registry (Model Group, versioned registrations, approval status) with CodePipeline triggered by approval-status changes for automated promotion.",
        isCorrect: true,
        rubric: "Correct: provides both the auditable approval gate and the automated, manual-step-free promotion the team needs.",
      },
      {
        label: "B",
        text: "Keep the manual process, but add a second person to double-check the metrics before the copy step.",
        isCorrect: false,
        rubric: "Doesn't fix the root cause: this is still a manual, error-prone process with no durable version catalog or audit trail - it only adds friction, not automation or governance.",
      },
      {
        label: "C",
        text: "Store each model version as a timestamped file in S3 and track approvals in a shared spreadsheet.",
        isCorrect: false,
        rubric: "Weak substitute: a spreadsheet isn't a real approval gate integrated with deployment automation, and S3 timestamps don't give the structured versioning/metadata Model Registry provides - promotion would still require a manual step.",
      },
      {
        label: "D",
        text: "Skip an explicit approval step and auto-deploy every weekly retrained version directly to production.",
        isCorrect: false,
        rubric: "Wrong: removes the governance gate entirely, which is the opposite of what's needed after an incident caused by an under-performing version reaching production.",
      },
    ],
  },
  {
    slug: "ml-lineage-tracking-audit-requirement",
    title: "Reconstructing exactly how a flagged production prediction was produced",
    type: "ARCHITECTURE",
    difficulty: "HARD",
    domainSlug: "sagemaker",
    situation:
      "A regulator has asked a lending company to show, for one specific flagged production decision, exactly which training dataset, training job, and code version produced the model that made that decision - and the model-training work happened in a separate data-science AWS account from the production account.",
    constraints:
      "- Must reconstruct the full chain: raw data -> training job -> model artifact -> deployed endpoint -> the specific prediction\n- Training happened in a different AWS account than production\n- Needs to be queryable on demand, not reconstructed by memory/manual digging after the fact\n- Regulatory audit - the answer needs to be complete and verifiable, not approximate",
    question: "What should the company have had in place, and how do they answer this request?",
    referenceSolution:
      "SageMaker ML Lineage Tracking, used from the start of the pipeline, maintains exactly this graph: Trial Components (the processing/training/transform jobs), Trials (a model made of components), Experiments (grouping trials), Artifacts (the S3 datasets, ECR images, model files involved), and Associations connecting them (with types like DerivedFrom and Produced). To answer the regulator, the team queries this lineage graph with the LineageQuery API starting from the flagged prediction's model/endpoint and traces backward to the originating dataset and training job - and because training happened in a separate account, this requires cross-account lineage, set up via the AddAssociation API plus the right IAM roles and AWS Resource Access Manager sharing between the two accounts. CloudTrail alone would show *API calls* made, but not the structured data/model/job relationship graph needed to answer 'which dataset and job produced this specific model.'",
    rubricNotes:
      "Correctness: must name ML Lineage Tracking and its entity model generally (Trial Components, Artifacts, Associations) and the LineageQuery API for querying. Must address the cross-account complication specifically (AddAssociation + IAM + Resource Access Manager) since that's an explicit, non-trivial part of the constraints - an answer that ignores the cross-account requirement is incomplete.",
    tags: ["compliance-governance", "sagemaker-deployment"],
    services: [],
    patterns: [],
    options: [
      {
        label: "A",
        text: "SageMaker ML Lineage Tracking (Trial Components, Artifacts, Associations), queried via the LineageQuery API, with cross-account lineage set up via AddAssociation + IAM + AWS Resource Access Manager.",
        isCorrect: true,
        rubric: "Correct: the purpose-built audit/lineage system for exactly this request, including the cross-account mechanism the scenario explicitly requires.",
      },
      {
        label: "B",
        text: "CloudTrail logs showing which IAM principals called which SageMaker APIs around the time of training.",
        isCorrect: false,
        rubric: "Incomplete: CloudTrail records API calls, not a structured graph connecting a specific dataset to a specific training job to a specific deployed model - it can't directly answer 'which dataset produced this model.'",
      },
      {
        label: "C",
        text: "SageMaker Model Registry's version metadata alone, without any lineage tracking.",
        isCorrect: false,
        rubric: "Incomplete: Model Registry tracks model versions and approval status, but not the full upstream chain back to the specific training job and dataset artifacts the regulator is asking about.",
      },
      {
        label: "D",
        text: "Manually reconstruct the chain by interviewing the data scientists who remember working on it.",
        isCorrect: false,
        rubric: "Wrong for a regulatory audit: memory-based reconstruction isn't verifiable or complete, and is exactly the kind of gap ML Lineage Tracking exists to close with a queryable, structured record.",
      },
    ],
  },
  {
    slug: "multi-model-endpoint-cost-many-small-models",
    title: "Hosting hundreds of small, low-traffic per-customer models affordably",
    type: "OPTIMIZE",
    difficulty: "MEDIUM",
    domainSlug: "sagemaker",
    situation:
      "A B2B SaaS platform trains a small, separate model per customer (400+ customers so far). Most customers generate only a handful of predictions per day. Hosting one dedicated real-time endpoint per model is becoming the platform's single largest infrastructure cost line item.",
    constraints:
      "- 400+ small models, growing with each new customer\n- Most individual models see very low, sparse traffic\n- Predictions must still be available on-demand (not batch/overnight)\n- A few larger customers have meaningfully higher traffic than the rest",
    question: "How should these models be hosted to control cost while keeping on-demand availability?",
    referenceSolution:
      "Host the many low-traffic models on shared multi-model (or multi-container) endpoints, where a pool of instances dynamically loads/unloads individual models as requests come in, instead of paying for 400+ dedicated endpoints that are mostly idle. For the handful of larger, higher-traffic customers, use SageMaker AI Inference Components on top of that shared endpoint infrastructure, since Inference Components let specific models get their own independent scaling policy within a shared endpoint - so the few models that actually need more capacity can scale without re-introducing a fully dedicated endpoint per customer. This keeps predictions on-demand (unlike batch) while collapsing the cost of hundreds of mostly-idle dedicated endpoints into a much smaller shared instance fleet.",
    rubricNotes:
      "Correctness: must recommend multi-model/multi-container endpoints as the base solution, and should additionally mention Inference Components for giving the handful of higher-traffic customers independent scaling without reverting to one endpoint per customer - a complete answer addresses both the 'low traffic' majority and the 'higher traffic' minority explicitly called out in the constraints.",
    tags: ["cost-optimization", "sagemaker-deployment"],
    services: [],
    patterns: [],
    options: [
      {
        label: "A",
        text: "Shared multi-model/multi-container endpoints for the bulk of low-traffic models, with SageMaker AI Inference Components giving the few higher-traffic customers independent scaling.",
        isCorrect: true,
        rubric: "Correct: collapses mostly-idle dedicated endpoints into shared infrastructure while still letting the genuinely high-traffic minority scale independently.",
      },
      {
        label: "B",
        text: "Keep one dedicated real-time endpoint per customer, but switch every endpoint to the cheapest available instance type.",
        isCorrect: false,
        rubric: "Doesn't address the actual cost driver: the problem is the sheer number of mostly-idle dedicated endpoints, not the instance type each one uses - a cheaper instance type still multiplies by 400+.",
      },
      {
        label: "C",
        text: "Switch every customer's predictions to SageMaker Batch Transform, running once per day.",
        isCorrect: false,
        rubric: "Violates the stated requirement: predictions must be available on-demand, not produced only once a day in a batch run.",
      },
      {
        label: "D",
        text: "Combine all 400+ customers' data into one shared model to eliminate the need for separate models entirely.",
        isCorrect: false,
        rubric: "Wrong solution to the problem actually described: this changes the ML approach (and likely violates per-customer data-isolation needs for a B2B platform) rather than solving the hosting-cost problem for models that need to remain separate.",
      },
    ],
  },
  {
    slug: "async-inference-long-running-document-model",
    title: "Serving a model that takes minutes per request",
    type: "ARCHITECTURE",
    difficulty: "EASY",
    domainSlug: "sagemaker",
    situation:
      "A legal-tech company has a model that analyzes long uploaded contracts (sometimes 100+ pages) and can take 3-8 minutes per document to produce results. Users upload a document and are fine checking back later for results rather than watching a spinner.",
    constraints:
      "- Per-request processing time: 3-8 minutes, far too long for a typical synchronous HTTP request\n- Requests arrive continuously throughout the day, not in a single scheduled batch\n- Users submit documents individually and expect results tied to that specific submission\n- Team wants to avoid managing its own queueing infrastructure from scratch",
    question: "What SageMaker hosting option fits this workload, and why not the alternatives?",
    referenceSolution:
      "Use a SageMaker Asynchronous Inference endpoint. It's built exactly for this shape: requests are submitted individually (not in a scheduled batch), queued internally (backed by SQS/SNS so the team doesn't have to build custom queueing), processed when capacity is available, and the result is delivered once ready rather than requiring the client to hold a connection open for minutes. A standard real-time (synchronous) endpoint would be a poor fit here, especially if fronted by API Gateway, which enforces a hard ~29-second integration timeout - far shorter than this model's 3-8 minute processing time. Batch Transform doesn't fit either, since documents arrive continuously and individually rather than as a scheduled bulk job.",
    rubricNotes:
      "Correctness: must recommend Asynchronous Inference specifically and explain why a synchronous real-time endpoint fails here (ideally citing the API Gateway ~29s timeout as a concrete reason). Should also explain why Batch Transform doesn't fit (continuous individual submissions, not a scheduled bulk job).",
    tags: ["sagemaker-deployment"],
    services: [],
    patterns: [],
    options: [
      {
        label: "A",
        text: "SageMaker Asynchronous Inference endpoint, backed by its own SQS/SNS queue, delivering results once processing (3-8 minutes) completes.",
        isCorrect: true,
        rubric: "Correct: purpose-built for long-running, individually-submitted requests without forcing a client to hold a synchronous connection open.",
      },
      {
        label: "B",
        text: "A standard real-time endpoint fronted by API Gateway, with the client simply waiting for the HTTP response.",
        isCorrect: false,
        rubric: "Wrong: API Gateway enforces a hard ~29-second integration timeout, far shorter than this model's 3-8 minute processing time - requests would fail before completing.",
      },
      {
        label: "C",
        text: "SageMaker Batch Transform, run on a fixed nightly schedule across all documents received that day.",
        isCorrect: false,
        rubric: "Wrong shape: documents arrive continuously throughout the day and are tied to individual user submissions, not a single scheduled bulk job - users would have to wait up to a full day for results.",
      },
      {
        label: "D",
        text: "A real-time endpoint with the client-side HTTP timeout manually extended to 10 minutes.",
        isCorrect: false,
        rubric: "Doesn't actually solve it: even ignoring whether every layer in the path allows a 10-minute client timeout, holding a synchronous connection open for minutes per request is poor architecture when Asynchronous Inference already solves this cleanly.",
      },
    ],
  },
  {
    slug: "model-compression-edge-cost-tradeoff",
    title: "Fitting a model onto resource-constrained hardware without a full retrain",
    type: "OPTIMIZE",
    difficulty: "MEDIUM",
    domainSlug: "sagemaker",
    situation:
      "A robotics company's on-device defect model is too large and slow for current hardware, and an engineer proposes buying pricier new hardware for the whole fleet instead of optimizing. No one has measured the actual bottleneck, and some accuracy loss is acceptable.",
    constraints: "",
    question:
      "What should happen BEFORE committing to the hardware upgrade, and which techniques are available?",
    referenceSolution:
      "Before any hardware purchase, measure where the actual performance/cost/utilization bottleneck is - the course's own guidance here is to 'avoid premature optimization, don't solve problems that don't exist.' If the bottleneck is genuinely model size/compute (not something else, like inefficient pre/post-processing code), apply model compression techniques: quantization (reducing numerical precision of weights), pruning (removing low-impact weights/connections), or knowledge distillation (training a smaller 'student' model to mimic a larger 'teacher' model's behavior). These can often get an existing model to fit current hardware's constraints with an acceptable accuracy trade-off, at a fraction of the cost of a fleet-wide hardware upgrade - and if compression alone isn't enough, that measurement work also gives a much stronger, evidence-based case for the hardware investment.",
    rubricNotes:
      "Correctness: must recommend measuring the actual bottleneck first (not skipping straight to a conclusion) and name at least two of quantization/pruning/knowledge distillation as compression techniques to try before a costly hardware upgrade. Cost: should explicitly frame this as cheaper than a fleet-wide hardware revision, and note some accuracy trade-off is expected and already acceptable per the constraints.",
    tags: ["cost-optimization", "edge-inference"],
    services: [],
    patterns: ["edge-iot-inference"],
    options: [
      {
        label: "A",
        text: "First measure the actual bottleneck, then apply model compression (quantization, pruning, and/or knowledge distillation) to fit the model to current hardware before considering a fleet-wide upgrade.",
        isCorrect: true,
        rubric: "Correct: avoids premature optimization/spend by measuring first, and uses the right toolset (compression techniques) to solve a model-size/compute bottleneck cheaply.",
      },
      {
        label: "B",
        text: "Approve the more powerful hardware revision for the entire fleet immediately, since the current hardware is confirmed under-spec.",
        isCorrect: false,
        rubric: "Premature: jumps to the most expensive fix without first checking whether a much cheaper software-side fix (model compression) would solve it, and without confirming the bottleneck is really raw hardware capability.",
      },
      {
        label: "C",
        text: "Retrain the model from scratch on a smaller architecture, discarding all existing training investment.",
        isCorrect: false,
        rubric: "More expensive and slower than necessary: knowledge distillation (training a smaller student model from the existing larger one) reuses the existing model's learned behavior, whereas a from-scratch retrain throws that away for no added benefit here.",
      },
      {
        label: "D",
        text: "Leave the model and hardware unchanged and simply accept the current slow/oversized performance.",
        isCorrect: false,
        rubric: "Doesn't address the stated problem: the team has already established the model is too slow and large for the hardware - doing nothing isn't a solution, it's avoiding the decision.",
      },
    ],
  },
  {
    slug: "sagemaker-pipelines-retraining-dag",
    title: "Building a repeatable, versioned retraining workflow",
    type: "ARCHITECTURE",
    difficulty: "MEDIUM",
    domainSlug: "sagemaker",
    situation:
      "A team currently retrains their demand-forecasting model by having a data scientist manually re-run a sequence of notebook cells every month: pull fresh data, preprocess, train, evaluate, and (if it looks good) register a new model version. This is error-prone and hard to audit, and the team wants it to run on a schedule without anyone babysitting notebooks.",
    constraints:
      "- Multi-step workflow with clear dependencies: ingest -> preprocess -> train -> evaluate -> register\n- Needs to be repeatable and auditable (what ran, with what inputs, when)\n- Should integrate directly with SageMaker Model Registry for the final registration step\n- Team wants a visual or structured definition, not another ad hoc notebook",
    question: "What should replace the manual notebook process?",
    referenceSolution:
      "Build this as a SageMaker Pipeline: a Directed Acyclic Graph (DAG) of steps (ingest, preprocess, train, evaluate, register), definable either visually via Pipeline Designer or as JSON, that integrates natively with SageMaker Model Registry so a successful run registers a new model version automatically. This directly replaces the manual, error-prone notebook sequence with a repeatable, auditable, structured workflow definition - and because it's a native SageMaker construct, it also integrates cleanly with SageMaker Unified Studio for teams using that interface.",
    rubricNotes:
      "Correctness: must name SageMaker Pipelines specifically (a DAG of steps) and its native integration with Model Registry for the registration step - an answer that just says 'use Step Functions' without acknowledging SageMaker Pipelines' purpose-built ML-workflow features (and native Model Registry integration) is incomplete, though Step Functions orchestrating the same steps externally is a defensible secondary mention.",
    tags: ["sagemaker-deployment", "model-evaluation"],
    services: [],
    patterns: ["model-customization-pipeline"],
    options: [
      {
        label: "A",
        text: "A SageMaker Pipeline (DAG of ingest/preprocess/train/evaluate/register steps), defined visually or as JSON, registering new versions directly in Model Registry.",
        isCorrect: true,
        rubric: "Correct: the purpose-built, auditable, repeatable workflow construct for exactly this multi-step ML retraining process, with native Model Registry integration.",
      },
      {
        label: "B",
        text: "Keep the notebook-based process, but have the data scientist save a copy of the notebook's output logs each month for auditability.",
        isCorrect: false,
        rubric: "Doesn't fix the core problem: still manual and error-prone, and saved logs aren't the same as a structured, schedulable, repeatable pipeline definition.",
      },
      {
        label: "C",
        text: "A single large Lambda function that runs the entire ingest-to-register sequence in one script on a schedule.",
        isCorrect: false,
        rubric: "Workable but weaker: Lambda has execution time limits unsuitable for training jobs, and bundling every step into one function loses the per-step auditability, retry granularity, and native Model Registry integration a SageMaker Pipeline provides.",
      },
      {
        label: "D",
        text: "Have two data scientists manually re-run the notebook together each month to reduce the chance of error.",
        isCorrect: false,
        rubric: "Doesn't solve the actual ask: still a manual, unscheduled, hard-to-audit process - adding a second person reduces but doesn't eliminate the problems the team wants automated away.",
      },
    ],
  },
  {
    slug: "bedrock-custom-model-import-serverless-serving",
    title: "Budgeting to serve a fine-tuned model imported into Bedrock",
    type: "ARCHITECTURE",
    difficulty: "HARD",
    domainSlug: "sagemaker",
    situation:
      "A team fine-tuned a domain-specific model in SageMaker for a narrow internal support-triage use case with sporadic, unpredictable traffic (sometimes zero requests for hours, sometimes a burst). They plan to bring it into Bedrock via Custom Model Import so they don't have to manage their own SageMaker endpoint, and are budgeting on the assumption that - since the docs describe this as 'serverless' - they'll only pay per request, like they do for Bedrock's base foundation models.",
    constraints:
      "- Traffic is sporadic and unpredictable (not steady, not negligible)\n- Team is budgeting assuming pure pay-per-request pricing with zero standing cost\n- Need sub-few-second interactive responses when a request does come in (not a batch-tolerant workload)\n- Model is a customized/fine-tuned artifact, not a Bedrock base foundation model",
    question: "Is the team's cost assumption correct? What should they actually budget for?",
    referenceSolution:
      "The team's assumption is wrong, and this is the key trap: Bedrock Custom Model Import makes a SageMaker-trained model 'serverless' in the sense that the team no longer has to provision and manage their own SageMaker endpoint infrastructure - but it does not make the model billable purely per-request like Bedrock's shared base foundation models. A customized/imported model still requires Provisioned Throughput to serve, the same way any fine-tuned or custom Bedrock model does - it cannot run on Bedrock's shared on-demand capacity. They need to budget for standing Provisioned Throughput cost regardless of how sporadic actual traffic is. Given genuinely sporadic traffic with no latency-tolerant batch option acceptable, the team should explicitly compare that standing PT cost against alternatives (e.g., a SageMaker real-time endpoint they can stop when idle) before committing, rather than assuming near-zero cost from Custom Model Import alone.",
    rubricNotes:
      "Correctness: must correct the team's cost misconception - Custom Model Import's 'serverless' framing refers to not managing endpoint infrastructure, not to on-demand per-request billing; a customized model still requires Provisioned Throughput. This is the central, non-obvious point being tested; an answer that doesn't flag the PT requirement has missed the actual trap in the scenario. Cost: should explicitly note PT is a standing cost independent of how sporadic traffic is.",
    tags: ["cost-optimization", "sagemaker-deployment"],
    services: ["bedrock-provisioned-throughput"],
    patterns: ["model-customization-pipeline"],
    options: [
      {
        label: "A",
        text: "The assumption is wrong: Custom Model Import removes endpoint-management overhead, but the customized model still requires (and bills for) Provisioned Throughput regardless of how sporadic traffic is.",
        isCorrect: true,
        rubric: "Correct: identifies the actual trap - 'serverless' here means no endpoint infrastructure to manage, not on-demand per-request pricing, since customized models require Provisioned Throughput.",
      },
      {
        label: "B",
        text: "The assumption is correct: once imported into Bedrock, any model (base or customized) bills purely per invoked token with no standing cost.",
        isCorrect: false,
        rubric: "Wrong: this is the exact misconception the scenario is testing - customized/imported models require Provisioned Throughput and cannot run on Bedrock's shared on-demand capacity the way base foundation models can.",
      },
      {
        label: "C",
        text: "The assumption is wrong because Custom Model Import doesn't support interactive, low-latency use cases at all - the team should switch to Bedrock Batch Inference instead.",
        isCorrect: false,
        rubric: "Wrong diagnosis: the actual issue is the billing model (PT required), not a latency/interactivity limitation - and Batch Inference is explicitly unsuitable here since the team needs sub-few-second interactive responses, not offline bulk turnaround.",
      },
      {
        label: "D",
        text: "The assumption is correct as long as the team enables Bedrock Guardrails to reduce unnecessary invocations.",
        isCorrect: false,
        rubric: "Wrong and unrelated: Guardrails affect content filtering/safety, not the underlying billing model for a customized imported model, which still requires Provisioned Throughput regardless of guardrail configuration.",
      },
    ],
  },

  // ---------------------------------------------------------------------
  // Domain 6: More Tools for Building AI Applications (12 scenarios)
  // ---------------------------------------------------------------------
  {
    slug: "lambda-action-group-tool-execution",
    title: "Wiring a real backend action into an agent as a tool",
    type: "AGENTIC_DESIGN",
    difficulty: "EASY",
    domainSlug: "more-tools",
    situation:
      "A support agent invents order statuses because its system prompt just tells it to \"pretend\" to look them up. It needs a real lookup against the order-management backend at low-to-moderate volume, with no always-on server, using a Strands agent.",
    constraints: "",
    question:
      "How should the lookup be implemented and exposed to the agent as a tool?",
    referenceSolution:
      "Implement the order-status lookup as an AWS Lambda function (stateless, pay-per-invocation, no server to manage) and wire it up as a tool the Strands agent's reasoning loop can call - functionally equivalent to a Bedrock Agent Action Group invoking a Lambda tool. The agent model decides when to call the tool during its reasoning, Lambda executes the real backend query and returns a structured result, and the agent incorporates that real data into its response instead of fabricating an answer. Lambda fits the stated constraints precisely: low/moderate, bursty call volume with no need for an always-on server is exactly Lambda's sweet spot.",
    rubricNotes:
      "Correctness: must recommend implementing the tool as a Lambda function (not just 'give the agent more instructions,' which doesn't solve the lack of a real callable action) and should mention that this is the same pattern as Bedrock Agent Action Groups. Cost/ops: should note Lambda's pay-per-invocation, no-server-to-manage fit for low/moderate call volume vs. an always-on EC2 alternative.",
    tags: ["agentcore"],
    services: ["strands-agents"],
    patterns: ["agentic-single-agent-tools"],
    options: [
      {
        label: "A",
        text: "Implement the order-status lookup as a Lambda function wired up as a callable tool in the Strands agent's reasoning loop.",
        isCorrect: true,
        rubric: "Correct: gives the agent a real, executable action against the backend system, with Lambda's pay-per-invocation model fitting the low/moderate call volume without needing an always-on server.",
      },
      {
        label: "B",
        text: "Add more detailed instructions to the system prompt describing exactly how order status should be checked.",
        isCorrect: false,
        rubric: "Doesn't fix the problem: this is the current, broken approach - a model cannot actually query a backend system through prompt instructions alone, so it will keep producing fabricated answers.",
      },
      {
        label: "C",
        text: "Stand up an always-on EC2 instance running a small API server just for this one lookup function.",
        isCorrect: false,
        rubric: "Unnecessary cost/ops overhead: the team explicitly wants to avoid managing an always-on server for low/moderate, bursty call volume - a serverless Lambda tool fits this need far better.",
      },
      {
        label: "D",
        text: "Use AWS Step Functions to orchestrate this single, simple backend lookup as a multi-step state machine.",
        isCorrect: false,
        rubric: "Over-engineered: a single stateless lookup doesn't need a workflow orchestrator - this is exactly the kind of simple tool call a Lambda function (invoked directly by the agent) handles without the added complexity of a state machine.",
      },
    ],
  },
  {
    slug: "public-api-gateway-genai-stack",
    title: "Fronting a customer-facing GenAI chatbot API",
    type: "ARCHITECTURE",
    difficulty: "MEDIUM",
    domainSlug: "more-tools",
    situation:
      "A company is launching a public-facing GenAI chatbot API for their mobile app's users. They need to authenticate real app users, protect against bot abuse/scraping, and avoid re-computing identical responses for common questions that many users ask verbatim.",
    constraints:
      "- Public-facing endpoint, open to abuse if unprotected\n- Must authenticate individual app users, not just issue a single shared API key\n- Many users ask verbatim-identical common questions\n- Backend logic (calling Bedrock) runs in Lambda",
    question: "What integration-services stack should front this API, and what does each piece contribute?",
    referenceSolution:
      "Use the canonical composition: Amazon API Gateway as the entry point, paired with Amazon Cognito for per-user authentication (not a single shared key), AWS WAF in front for Layer-7 protection against bot abuse and scraping/injection patterns, and Amazon CloudFront for edge caching of deterministic, fingerprinted GenAI responses to common verbatim questions - all routing through to the Lambda backend that calls Bedrock. Each piece solves a distinct, explicitly stated requirement: Cognito solves per-user auth, WAF solves abuse protection, and CloudFront solves redundant-computation cost/latency for repeated common questions - omitting any one of them leaves a stated requirement unmet.",
    rubricNotes:
      "Correctness: a complete answer names all four pieces (API Gateway, Cognito, WAF, CloudFront) and maps each to the specific requirement it solves, rather than a generic 'use API Gateway and some security.' Partial answers that skip CloudFront (for the repeated-question caching need) or Cognito (for per-user auth vs. a shared key) are missing an explicitly stated requirement.",
    tags: ["iam-security"],
    services: ["amazon-cognito", "aws-waf"],
    patterns: [],
    options: [
      {
        label: "A",
        text: "API Gateway + Cognito (per-user auth) + WAF (abuse protection) + CloudFront (edge caching of common responses) in front of the Lambda/Bedrock backend.",
        isCorrect: true,
        rubric: "Correct: the canonical stack, with each service mapped to a specific stated requirement (auth, abuse protection, caching).",
      },
      {
        label: "B",
        text: "API Gateway with a single shared API key for all mobile app users, and no additional protection layers.",
        isCorrect: false,
        rubric: "Wrong: a single shared key doesn't authenticate individual users (the stated requirement), and leaves the API with no bot-abuse protection or response caching at all.",
      },
      {
        label: "C",
        text: "AWS WAF alone, directly in front of the Lambda function, without API Gateway or Cognito.",
        isCorrect: false,
        rubric: "Incomplete: WAF alone doesn't provide per-user authentication, request throttling/usage plans, or edge caching - it's one piece of the needed stack, not the whole architecture.",
      },
      {
        label: "D",
        text: "API Gateway and Cognito only, explicitly skipping CloudFront since 'GenAI responses are always unique anyway.'",
        isCorrect: false,
        rubric: "Wrong assumption: the scenario explicitly states many users ask verbatim-identical common questions, which is exactly the case CloudFront's edge caching of deterministic responses is meant to handle - skipping it leaves real cost/latency savings on the table.",
      },
    ],
  },
  {
    slug: "api-gateway-29-second-timeout-trap",
    title: "Debugging intermittent timeouts on an agent-backed API",
    type: "OPTIMIZE",
    difficulty: "HARD",
    domainSlug: "more-tools",
    situation:
      "A team built a synchronous API (API Gateway -> Lambda -> a multi-step agent reasoning chain) for a research-assistant feature. Most requests succeed in 5-15 seconds, but requests involving longer reasoning chains sometimes fail with a timeout error around the 30-second mark, even after the team increased the Lambda function's own timeout setting to 5 minutes.",
    constraints:
      "- Requests fail intermittently, specifically the ones needing the longest reasoning chains\n- Lambda timeout was already increased to 5 minutes and the failures persist\n- Failures consistently happen right around 29-30 seconds, not randomly\n- Synchronous request/response is the current design - the client waits for the HTTP response",
    question: "What's actually causing this, and what's the correct architectural fix (not a config tweak)?",
    referenceSolution:
      "The Lambda timeout increase didn't help because it isn't the actual bottleneck: Amazon API Gateway enforces a hard maximum integration timeout of 29 seconds, completely independent of whatever timeout the backend Lambda function is configured with - once a request exceeds API Gateway's own 29-second limit, API Gateway returns a timeout regardless of whether the Lambda function would have eventually finished. No config change to Lambda can fix this, because the cap lives in API Gateway, not in Lambda. The real fix is architectural: move to an asynchronous pattern - the API Gateway endpoint accepts the request and immediately returns a job ID (well under 29 seconds), the actual agent reasoning runs in the background (e.g., via Step Functions or an SQS-backed worker), and the client polls a status endpoint or receives the result via a push mechanism (WebSocket/EventBridge) once reasoning completes.",
    rubricNotes:
      "Correctness: must identify API Gateway's hard ~29-second integration timeout as the actual root cause (distinct from, and unaffected by, the Lambda function's own timeout setting) and must propose an asynchronous pattern as the fix, not another synchronous timeout tweak. An answer that proposes only 'increase some other timeout somewhere' has not found the real constraint.",
    tags: ["cost-optimization"],
    services: [],
    patterns: [],
    options: [
      {
        label: "A",
        text: "API Gateway enforces a hard ~29-second integration timeout independent of Lambda's own timeout; switch to an asynchronous pattern (return a job ID immediately, process in the background, client polls or is notified for the result).",
        isCorrect: true,
        rubric: "Correct: identifies API Gateway's fixed timeout as the real, config-immune constraint and proposes the architectural fix (async) rather than another doomed synchronous timeout adjustment.",
      },
      {
        label: "B",
        text: "Increase the Lambda function's timeout even further, to 10 or 15 minutes, to give long reasoning chains more room.",
        isCorrect: false,
        rubric: "Won't work: the team already tried increasing Lambda's timeout and the failures persisted, because the real cap is API Gateway's fixed ~29-second integration timeout, which Lambda's own setting cannot override.",
      },
      {
        label: "C",
        text: "Add automatic client-side retries whenever a timeout response is received.",
        isCorrect: false,
        rubric: "Treats a symptom, not the cause: retrying a request that will deterministically exceed the same 29-second cap again just repeats the same failure - it doesn't change whether the request can complete within the window.",
      },
      {
        label: "D",
        text: "Move the Lambda function to a larger memory configuration so the reasoning chain executes faster overall.",
        isCorrect: false,
        rubric: "Unreliable fix for the wrong problem: more memory may or may not meaningfully speed up an LLM-reasoning-bound workload, and even if it helps somewhat, it doesn't remove the hard architectural ceiling imposed by API Gateway's fixed timeout for the longest chains.",
      },
    ],
  },
  {
    slug: "eventbridge-scheduled-kb-sync",
    title: "Keeping a Knowledge Base's vector index current as source documents change",
    type: "ARCHITECTURE",
    difficulty: "EASY",
    domainSlug: "more-tools",
    situation:
      "A Knowledge Base ingests policy documents from S3, but someone has to trigger each re-sync by hand, so the chatbot sometimes serves stale policy for days. Documents change irregularly, and the team wants no polling process and no needless syncs on a fixed timer.",
    constraints: "",
    question:
      "How should re-ingestion be automated?",
    referenceSolution:
      "Wire up an EventBridge rule reacting to S3 object-change events (object created/updated) on the policy document bucket, triggering a Lambda function that calls StartIngestionJob on the Knowledge Base's data source. This is event-driven rather than polling-based: nothing runs (and nothing costs money) until an actual document change occurs, re-ingestion happens promptly after a real edit rather than on a fixed timer, and there's no always-on process watching S3. EventBridge is explicitly the recommended 'keep your vector store up to date' automation backbone for this kind of Knowledge Base/vector-store sync need.",
    rubricNotes:
      "Correctness: must describe an event-driven flow (S3 change event -> EventBridge -> Lambda -> StartIngestionJob), not a fixed-interval polling approach, since the team explicitly wants to avoid always-on polling and wants prompt, change-triggered sync. An answer describing a periodic EventBridge Scheduler rule instead of event-driven S3 notifications is a plausible but weaker fit given the 'avoid polling, sync promptly on actual change' constraints.",
    tags: ["rag", "data-pipeline"],
    services: ["bedrock-knowledge-bases"],
    patterns: ["rag-ingestion-pipeline"],
    options: [
      {
        label: "A",
        text: "An EventBridge rule reacting to S3 object-change events triggers a Lambda function that calls StartIngestionJob on the Knowledge Base data source.",
        isCorrect: true,
        rubric: "Correct: event-driven, triggers promptly on actual changes, no always-on polling process - matches every stated constraint.",
      },
      {
        label: "B",
        text: "A cron job on a small EC2 instance that polls the S3 bucket for changes every few minutes.",
        isCorrect: false,
        rubric: "Wrong: this is exactly the always-on polling process the team wants to avoid, and introduces an EC2 instance to manage for what should be a lightweight, event-driven trigger.",
      },
      {
        label: "C",
        text: "Leave the manual console re-sync process in place, but add a recurring calendar reminder for the team.",
        isCorrect: false,
        rubric: "Doesn't automate anything: this still relies on a human remembering to act, which is the exact problem causing stale-policy answers today.",
      },
      {
        label: "D",
        text: "Rebuild the entire Knowledge Base from scratch on a fixed daily schedule regardless of whether anything changed.",
        isCorrect: false,
        rubric: "Wasteful and not prompt: re-ingesting everything on a fixed timer wastes cost/compute on days nothing changed, and still leaves up to a full day of staleness after a real edit - worse than an event-driven, incremental trigger.",
      },
    ],
  },
  {
    slug: "sqs-decouple-async-genai-processing",
    title: "Keeping a slow GenAI moderation step off the critical checkout path",
    type: "ARCHITECTURE",
    difficulty: "EASY",
    domainSlug: "more-tools",
    situation:
      "An e-commerce platform wants every submitted product review to be checked by a GenAI content-moderation call before it's published, but moderation sometimes takes several seconds and the team doesn't want review submission (which happens right after checkout) to feel slow or to fail if the moderation call has a transient issue.",
    constraints:
      "- Review submission should feel fast and reliable to the user regardless of moderation latency\n- A transient failure in the moderation call shouldn't break the user's submission experience\n- Moderation doesn't need to complete before the submission request returns - the review can show as 'pending' briefly\n- Team wants a simple, low-maintenance way to decouple these two steps",
    question: "How should review submission be decoupled from the GenAI moderation step?",
    referenceSolution:
      "Put an SQS queue between review submission and moderation: when a user submits a review, the app writes it as 'pending' and publishes a message to SQS, then immediately returns success to the user - submission latency is no longer tied to moderation latency at all. A separate worker (e.g., a Lambda consuming the queue) picks up the message, calls the GenAI moderation model, and updates the review's status (published/rejected) once done. SQS also naturally absorbs transient failures: a failed processing attempt leaves the message in the queue to be retried rather than losing the request or blocking the user, directly satisfying the reliability requirement.",
    rubricNotes:
      "Correctness: must recommend SQS (or equivalent async queueing) decoupling submission from moderation, with the submission path returning immediately and a worker processing the queue separately. Reliability: should mention that queueing also provides retry resilience against transient moderation failures, not just latency decoupling.",
    tags: ["agent-memory"],
    services: [],
    patterns: [],
    options: [
      {
        label: "A",
        text: "SQS between submission and moderation: submission writes the review as 'pending' and enqueues a message, returning immediately; a worker consumes the queue, moderates, and updates status.",
        isCorrect: true,
        rubric: "Correct: fully decouples submission latency from moderation latency and gives built-in retry resilience against transient failures.",
      },
      {
        label: "B",
        text: "Call the GenAI moderation model synchronously within the review-submission request, before returning a response to the user.",
        isCorrect: false,
        rubric: "Wrong: this is the exact coupling the team wants to avoid - submission latency and reliability become directly tied to the moderation call's speed and uptime.",
      },
      {
        label: "C",
        text: "Use AWS Step Functions to orchestrate this single hand-off from submission to moderation as a multi-step state machine.",
        isCorrect: false,
        rubric: "Over-engineered for this need: a single fire-and-forget hand-off between two steps is exactly what a queue solves simply - a full state machine adds unnecessary complexity for a 'low-maintenance' requirement.",
      },
      {
        label: "D",
        text: "Have the frontend poll a database table in a tight loop immediately after submission until moderation finishes.",
        isCorrect: false,
        rubric: "Inefficient and doesn't address decoupling: tight client-side polling wastes requests and doesn't solve how the backend hands work off to an asynchronous moderation step with retry resilience.",
      },
    ],
  },
  {
    slug: "appconfig-feature-flag-guardrail-rollout",
    title: "Toggling guardrail strictness without redeploying code",
    type: "OPTIMIZE",
    difficulty: "MEDIUM",
    domainSlug: "more-tools",
    situation:
      "A team wants to be able to quickly switch their GenAI app between a 'strict' and a 'relaxed' Bedrock Guardrail configuration (e.g., during a sensitive product launch vs. normal operation), and to do it fast - without a code deploy - including the ability to roll back the toggle instantly if it causes problems.",
    constraints:
      "- Needs to switch guardrail configuration at runtime, without redeploying application code\n- Needs a fast, reliable rollback path if a toggle causes unexpected issues\n- Currently the guardrail config ID is hardcoded in the Lambda function's code\n- Multiple environments (dev/staging/prod) need independent control over which config is active",
    question: "What should replace the hardcoded guardrail config ID, and why?",
    referenceSolution:
      "Use AWS AppConfig for dynamic feature-flag/configuration management: store the active guardrail config ID (and any other toggleable settings) in AppConfig instead of hardcoding it in Lambda, and have the Lambda function read the current value from AppConfig (with its built-in caching/polling) rather than from its own deployed code. This gives exactly what's needed: switching configurations happens by updating a value in AppConfig - no code deploy - takes effect quickly, and AppConfig's built-in deployment strategies support fast, controlled rollback if a change causes problems, all independently configurable per environment (dev/staging/prod).",
    rubricNotes:
      "Correctness: must name AWS AppConfig specifically (not just 'environment variables,' which still require a redeploy/restart to change) and should mention its fast rollback capability as directly satisfying that stated requirement.",
    tags: ["guardrails", "cost-optimization"],
    services: ["bedrock-guardrails"],
    patterns: [],
    options: [
      {
        label: "A",
        text: "AWS AppConfig storing the active guardrail config ID, read at runtime by the Lambda function - toggled and rolled back without any code deploy.",
        isCorrect: true,
        rubric: "Correct: purpose-built for exactly this - dynamic runtime configuration changes with built-in fast rollback, no redeploy needed.",
      },
      {
        label: "B",
        text: "Keep the config ID hardcoded, but streamline the CI/CD pipeline so redeploys happen faster when it needs to change.",
        isCorrect: false,
        rubric: "Doesn't meet the requirement: even a fast redeploy is still a code deploy, which the team explicitly wants to avoid for a quick runtime toggle.",
      },
      {
        label: "C",
        text: "Move the config ID into a Lambda environment variable instead of hardcoding it in the function body.",
        isCorrect: false,
        rubric: "Insufficient: changing a Lambda environment variable still requires an update/redeploy of the function configuration - it doesn't provide the live, no-deploy toggle (or the built-in fast-rollback deployment strategy) the team needs.",
      },
      {
        label: "D",
        text: "Build a custom DynamoDB table holding the active config ID, with the Lambda function polling it on every invocation.",
        isCorrect: false,
        rubric: "Reinvents what AppConfig already provides (dynamic config storage, caching, deployment/rollback strategies) with custom code the team would now have to build and maintain themselves.",
      },
    ],
  },
  {
    slug: "appsync-graphql-multi-source-frontend",
    title: "Serving a frontend that needs flexible queries across several backends",
    type: "ARCHITECTURE",
    difficulty: "MEDIUM",
    domainSlug: "more-tools",
    situation:
      "A frontend team building a GenAI-powered research dashboard needs to query vector-store metadata, an operational Postgres database, and live GenAI-generated summaries - all in varying combinations depending on which dashboard view a user is on. The backend team keeps adding new bespoke REST endpoints every time the frontend's query needs shift slightly, and it's becoming unmanageable.",
    constraints:
      "- Query needs vary by view and keep changing as the dashboard evolves\n- Data spans multiple distinct backend sources (vector-store metadata, operational DB, live GenAI output)\n- Growing list of narrow, single-purpose REST endpoints is already a maintenance burden\n- Needs a central layer with its own access protection, not direct browser-to-backend calls",
    question: "What API layer should replace the growing pile of bespoke REST endpoints?",
    referenceSolution:
      "Use AWS AppSync as a managed GraphQL layer: the frontend sends flexible, client-driven queries requesting exactly the fields/combinations it needs for a given view, and AppSync resolvers fan out to each backend data source (vector-store metadata, the operational Postgres DB, GenAI output) behind a single API, with WAF providing a protection layer in front. This directly solves the stated problem - new or shifting query shapes no longer require the backend team to hand-build a new REST endpoint each time, since GraphQL's query flexibility absorbs that variability within one managed API.",
    rubricNotes:
      "Correctness: must recommend AppSync/GraphQL specifically and explain why it absorbs changing query shapes better than continuing to add bespoke REST endpoints. Should mention WAF or an equivalent protection layer, since the team explicitly doesn't want direct browser-to-backend calls.",
    tags: ["data-pipeline"],
    services: ["aws-waf"],
    patterns: [],
    options: [
      {
        label: "A",
        text: "AWS AppSync (managed GraphQL) with resolvers fanning out to each backend source, protected by WAF in front.",
        isCorrect: true,
        rubric: "Correct: GraphQL's client-driven query flexibility directly solves the 'constantly adding new bespoke REST endpoints' problem, with WAF providing the needed protection layer.",
      },
      {
        label: "B",
        text: "Keep adding a new REST endpoint to API Gateway every time the frontend's query needs change.",
        isCorrect: false,
        rubric: "Doesn't solve the stated problem: this is the exact unmanageable pattern the team is already stuck in and wants to escape.",
      },
      {
        label: "C",
        text: "Have the frontend call the vector store, the operational database, and the GenAI service directly from the browser.",
        isCorrect: false,
        rubric: "Wrong: this removes any central access-control/protection layer (which the team explicitly wants) and exposes multiple backend systems directly to the client.",
      },
      {
        label: "D",
        text: "Stand up and self-manage an Apollo GraphQL server on EC2 instead of using a managed service.",
        isCorrect: false,
        rubric: "Unnecessary operational burden: this reinvents what AppSync already provides as a managed service, adding infrastructure the team now has to patch, scale, and maintain themselves for no added capability.",
      },
    ],
  },
  {
    slug: "codepipeline-model-registry-cicd",
    title: "Automating deployment the moment a model version is approved",
    type: "ARCHITECTURE",
    difficulty: "MEDIUM",
    domainSlug: "more-tools",
    situation:
      "A team has a disciplined process for approving model versions in SageMaker Model Registry, but once a version is marked 'Approved,' someone still has to manually SSH in and run a deployment script - which is slow and has been forgotten more than once, leaving an approved-but-not-deployed model sitting unused.",
    constraints:
      "- Model Registry approval process itself already works well - don't change that part\n- Needs automatic deployment to production triggered specifically by the approval event\n- Should require no manual script-running once a version is approved\n- Needs a defined build/deploy pipeline, not a single ad hoc script",
    question: "What should automate the step from 'approved in Model Registry' to 'live in production'?",
    referenceSolution:
      "Use AWS CodePipeline, triggered by the Model Registry approval-status change, to automate the build and deployment stages that take an approved model version into production - this is the standard 'CI/CD for ML' pattern. CodeBuild can power individual build steps within that pipeline (e.g., packaging/preparing the deployment), but CodeBuild alone doesn't model the multi-stage sequence and trigger needed here - CodePipeline is what orchestrates the stages end-to-end, removing the manual SSH-and-run-a-script step entirely once an approval event fires.",
    rubricNotes:
      "Correctness: must name CodePipeline as the orchestrating service triggered by the approval event, not just 'automate it somehow.' A strong answer notes CodeBuild's narrower role (an individual build step) vs. CodePipeline's role (orchestrating the full stage sequence) if both are mentioned.",
    tags: ["sagemaker-deployment"],
    services: [],
    patterns: ["model-customization-pipeline"],
    options: [
      {
        label: "A",
        text: "AWS CodePipeline triggered by the Model Registry approval-status change, automating the build/deploy stages to production.",
        isCorrect: true,
        rubric: "Correct: the standard CI/CD-for-ML automation that removes the manual script-running step entirely, triggered directly by the approval event.",
      },
      {
        label: "B",
        text: "Keep the manual process, but write a more detailed runbook so the deployment step is less likely to be forgotten.",
        isCorrect: false,
        rubric: "Doesn't automate anything: still relies on a human remembering and executing a manual step, which is the exact failure mode already causing missed deployments.",
      },
      {
        label: "C",
        text: "Use AWS CodeBuild alone, run manually whenever someone remembers an approval happened.",
        isCorrect: false,
        rubric: "Incomplete: CodeBuild performs an individual build step, but it doesn't provide the event-triggered, multi-stage orchestration (or the automatic trigger from the approval event) CodePipeline provides - and 'run manually whenever someone remembers' doesn't fix the core problem.",
      },
      {
        label: "D",
        text: "Configure SageMaker to auto-deploy every newly trained model version regardless of its approval status.",
        isCorrect: false,
        rubric: "Wrong: this removes the approval gate the team explicitly wants kept intact, deploying unapproved versions automatically instead of just automating the step after approval.",
      },
    ],
  },
  {
    slug: "outposts-wavelength-edge-latency-residency",
    title: "Running GenAI-assisted defect detection with no reliable internet and strict data residency",
    type: "ARCHITECTURE",
    difficulty: "HARD",
    domainSlug: "more-tools",
    situation:
      "A manufacturing company wants GenAI-assisted visual defect detection running directly on the factory floor. The facility has unreliable internet connectivity, and a strict company policy (tied to a customer contract) requires that inspection footage and any derived data never leave the physical premises.",
    constraints:
      "- Internet connectivity at the facility is unreliable - cannot depend on a live connection to any AWS region\n- Inspection data must never leave the premises, by contractual requirement\n- Needs to use AWS-managed infrastructure and services rather than a fully custom on-prem stack\n- Ultra-low latency is wanted but is secondary to the connectivity and data-residency requirements",
    question: "What AWS offering fits both the connectivity and the data-residency constraints?",
    referenceSolution:
      "Use AWS Outposts: it extends AWS infrastructure directly onto the customer's own premises, so the inference workload (and its data) runs physically on-site using AWS-managed hardware and services, without depending on a live connection to an AWS region and without the data ever leaving the facility - directly satisfying both the unreliable-connectivity and the never-leaves-premises requirements at once. AWS Wavelength, by contrast, extends AWS to telco 5G edge locations for ultra-low-latency *mobile* use cases - it still routes through telco/carrier infrastructure and doesn't address an on-premises, no-internet-dependency, data-never-leaves-the-building requirement the way Outposts does.",
    rubricNotes:
      "Correctness: must recommend Outposts specifically (not Wavelength) and explain why Wavelength doesn't fit - it's for telco 5G edge/mobile latency scenarios, not for a strict on-premises/no-internet-dependency/data-residency requirement. An answer that picks Wavelength because 'it's also edge-related' has missed the actual distinguishing requirement.",
    tags: ["edge-inference", "compliance-governance"],
    services: [],
    patterns: ["edge-iot-inference"],
    options: [
      {
        label: "A",
        text: "AWS Outposts, extending AWS infrastructure on-premises so inference and data stay physically on-site without depending on internet connectivity.",
        isCorrect: true,
        rubric: "Correct: the only option that satisfies both the unreliable-connectivity and the strict data-never-leaves-premises requirements simultaneously.",
      },
      {
        label: "B",
        text: "AWS Wavelength, extending AWS to telco 5G edge locations for ultra-low latency.",
        isCorrect: false,
        rubric: "Wrong fit: Wavelength targets telco/5G mobile edge latency use cases and still routes through carrier infrastructure - it doesn't address the facility's unreliable-internet dependency or the strict on-premises data-residency requirement.",
      },
      {
        label: "C",
        text: "A standard AWS region with Bedrock Cross-Region Inference profiles for resilience.",
        isCorrect: false,
        rubric: "Wrong: cross-region inference still requires a working internet connection to an AWS region and sends data off-premises - it solves a different problem (regional capacity resilience), not unreliable local connectivity or data-residency.",
      },
      {
        label: "D",
        text: "A fully custom, self-built on-premises server stack with no AWS-managed components at all.",
        isCorrect: false,
        rubric: "Doesn't match the stated preference: the team wants to use AWS-managed infrastructure and services, which Outposts provides on-premises - building a fully custom stack from scratch forgoes that without being asked to.",
      },
    ],
  },
  {
    slug: "amplify-fast-mvp-genai-frontend",
    title: "Shipping a GenAI product's frontend fast with a small team",
    type: "ARCHITECTURE",
    difficulty: "EASY",
    domainSlug: "more-tools",
    situation:
      "A two-person startup with a working Bedrock agent backend needs a hosted web frontend with authentication and basic backend provisioning as fast as possible, and has no DevOps engineer.",
    constraints: "",
    question:
      "What is the fastest path to a hosted MVP frontend?",
    referenceSolution:
      "Use AWS Amplify: a full-stack framework combining frontend hosting (with CI/CD from a git repo) and backend provisioning (including authentication, typically via Cognito under the hood, and other supporting resources) in one tool built specifically for small teams/MVP-stage products to ship quickly without hand-assembling infrastructure. This directly matches the stated priority (speed, small team, no dedicated infra engineer) better than manually wiring together S3, CloudFront, Cognito, and a CI/CD pipeline as separate pieces.",
    rubricNotes:
      "Correctness: must recommend AWS Amplify specifically as the fast, small-team-friendly path combining hosting + auth + backend provisioning, rather than describing the same outcome built manually from individual services (which is a valid architecture elsewhere, but not the fastest MVP path being asked for here).",
    tags: [],
    services: [],
    patterns: [],
    options: [
      {
        label: "A",
        text: "AWS Amplify, combining frontend hosting, authentication, and backend provisioning in one tool built for fast, small-team MVP delivery.",
        isCorrect: true,
        rubric: "Correct: purpose-built for exactly this - a small team shipping a hosted frontend with auth and backend provisioning quickly, without hand-assembling infrastructure.",
      },
      {
        label: "B",
        text: "Manually wire together S3 static hosting, CloudFront, Cognito, and a custom CodePipeline CI/CD setup from scratch.",
        isCorrect: false,
        rubric: "Slower path: this can reach a similar end state, but manually assembling and wiring four separate services takes meaningfully longer than Amplify's integrated setup - the wrong trade-off when speed is the explicit priority for a two-person team.",
      },
      {
        label: "C",
        text: "Hire a contract DevOps engineer before building any frontend, to set up infrastructure the 'right' way first.",
        isCorrect: false,
        rubric: "Contradicts the stated constraints: the team explicitly wants to avoid hiring additional engineers and wants speed to MVP, not an upfront infrastructure-first hiring cycle.",
      },
      {
        label: "D",
        text: "Host the frontend as a plain static S3 website with no authentication or backend-provisioning support.",
        isCorrect: false,
        rubric: "Incomplete: this skips the stated authentication and backend-provisioning requirements entirely, leaving the team to solve those separately anyway.",
      },
    ],
  },
  {
    slug: "step-functions-vs-agent-native-parallel-fanout",
    title: "Deciding whether to rebuild working multi-agent orchestration in Step Functions",
    type: "AGENTIC_DESIGN",
    difficulty: "HARD",
    domainSlug: "more-tools",
    situation:
      "A Strands/Agent Squad Orchestrator-Workers research system works well in production. A newly joined engineer argues it should be rebuilt on Step Functions because \"state machines are inherently more reliable than agent frameworks.\" No requirement is currently unmet, and engineering time is limited.",
    constraints: "",
    question:
      "Should the team rebuild it, and how should they evaluate the proposal?",
    referenceSolution:
      "No - not without a concrete, currently-unmet need driving it. Step Functions is a legitimate and sometimes-better choice for multi-step orchestration (it's explicitly called out as an alternative for parallel multi-agent fan-out, and it's well suited to things agent frameworks handle poorly, like a workflow step that must pause for days waiting on a human approval gate, or coordinating a mix of agent and non-agent business-process steps). But 'state machines are inherently more reliable' isn't, by itself, a reason to discard a working system and re-implement functionality (fan-out, parallel execution, synthesis) that Strands/Agent Squad already provides and that's already proven in production. The right framing: keep the native orchestration since it already satisfies every current requirement, and reach for Step Functions specifically when a new requirement appears that the agent framework genuinely doesn't cover well - not as a wholesale, unmotivated replacement.",
    rubricNotes:
      "Correctness: must not simply agree to the rebuild - the right answer pushes back on 'rebuild because it's inherently better' as an insufficient justification absent a concrete unmet requirement, while still acknowledging Step Functions is a legitimate tool for orchestration needs an agent framework doesn't cover (e.g., long-running human-approval gates). An answer that either blindly endorses the rebuild or claims Step Functions is never appropriate here both miss the nuance being tested.",
    tags: ["multi-agent-orchestration"],
    services: ["strands-agents", "agent-squad"],
    patterns: ["multi-agent-orchestrator-worker"],
    options: [
      {
        label: "A",
        text: "Keep the working native Strands/Agent Squad orchestration; reach for Step Functions only when a concrete new requirement appears that it doesn't cover well (e.g., a multi-day human-approval gate), not as an unmotivated 'more reliable' rewrite.",
        isCorrect: true,
        rubric: "Correct: doesn't discard a working, proven system without a concrete unmet need, while correctly acknowledging Step Functions' legitimate role for orchestration needs agent frameworks don't natively cover.",
      },
      {
        label: "B",
        text: "Rebuild the whole system in Step Functions immediately, since state machines are inherently more reliable than agent-framework orchestration.",
        isCorrect: false,
        rubric: "Wrong: 'inherently more reliable' isn't a concrete requirement - this discards a working, production-proven system and re-implements already-solved fan-out/synthesis logic for no stated benefit.",
      },
      {
        label: "C",
        text: "Run both the agent-framework orchestration and a parallel Step Functions implementation side by side for every request, for redundancy.",
        isCorrect: false,
        rubric: "Wrong: doubles cost and complexity for no reliability benefit - running two independent orchestration systems in parallel isn't how redundancy is achieved, and nothing in the scenario calls for this level of duplication.",
      },
      {
        label: "D",
        text: "Remove the orchestrator and synthesizer entirely and have each worker agent call the next one directly in a fixed sequence.",
        isCorrect: false,
        rubric: "Wrong: this isn't a response to the Step Functions proposal at all - it destroys the parallel execution and synthesis step that made the current system work well in the first place.",
      },
    ],
  },
  {
    slug: "full-genai-integration-stack-composition",
    title: "Sketching the integration-services shape of a new support-agent app",
    type: "ARCHITECTURE",
    difficulty: "MEDIUM",
    domainSlug: "more-tools",
    situation:
      "A team is starting a new customer-support GenAI application from scratch: users submit questions through a web app, an agent answers using a Knowledge Base, some requests need a human-approval step before a refund action is taken, and the underlying Knowledge Base needs to stay in sync with a changing support-documentation S3 bucket. The team is deciding the overall integration-services shape before writing code.",
    constraints:
      "- Public-facing entry point with authenticated users\n- A synchronous conversational flow for most requests\n- Some requests need a multi-stage flow including a human-approval gate (refund actions)\n- Background maintenance work (keeping the Knowledge Base in sync) that shouldn't run on the user-facing request path",
    question: "What's the right overall shape for the integration-services layer, and what does each piece own?",
    referenceSolution:
      "Follow the canonical composition: API Gateway (with Cognito for auth and WAF for protection) as the public entry point, routing to Lambda for the synchronous conversational turns that call Bedrock (Converse/Agent/Knowledge Base). For requests needing the human-approval gate before a refund, use Step Functions to model that multi-stage flow explicitly (including the wait-for-approval step), rather than trying to force it through a single synchronous Lambda call. EventBridge drives the background Knowledge Base sync job (reacting to S3 changes) independently of the user-facing request path, so maintenance work never blocks or slows a live conversation. SQS decouples any other step that doesn't need an immediate response from the critical path. Each integration service owns a distinct concern: API Gateway/Cognito/WAF (ingress+auth+protection), Lambda (synchronous logic), Step Functions (multi-stage/human-in-the-loop flows), EventBridge (background/scheduled triggers), SQS (decoupling non-immediate work) - collapsing these into one piece (e.g., one Lambda handling everything including the approval wait) reintroduces the problems this composition is designed to avoid.",
    rubricNotes:
      "Correctness: a strong answer maps each distinct requirement (auth/ingress, synchronous chat, human-approval gate, background sync) to the specific service that owns it, rather than offering a vague 'use several AWS services.' Should specifically flag Step Functions for the human-approval gate and EventBridge for the background sync as the two most requirement-specific choices, not just list every service generically.",
    tags: ["rag", "multi-agent-orchestration"],
    services: ["bedrock-knowledge-bases"],
    patterns: ["rag-ingestion-pipeline"],
    options: [
      {
        label: "A",
        text: "API Gateway (+Cognito+WAF) -> Lambda for synchronous chat with Bedrock; Step Functions for the human-approval refund flow; EventBridge driving background Knowledge Base sync; SQS decoupling non-immediate work.",
        isCorrect: true,
        rubric: "Correct: maps each distinct stated requirement to the specific service built for it, matching the course's canonical composition pattern.",
      },
      {
        label: "B",
        text: "One large Lambda function handling ingress, authentication, synchronous chat, the human-approval wait, and the background Knowledge Base sync all in a single codebase.",
        isCorrect: false,
        rubric: "Wrong: a single Lambda handling a multi-stage human-approval wait and background maintenance work alongside live request handling reintroduces exactly the scaling/ops/separation-of-concerns problems this composition pattern is designed to avoid, and Lambda isn't well-suited to a wait-for-human-approval step at all.",
      },
      {
        label: "C",
        text: "Use Step Functions to orchestrate every single request, including simple one-shot conversational turns with no multi-stage needs.",
        isCorrect: false,
        rubric: "Over-applies the tool: most conversational turns here are a simple synchronous flow with no multi-stage/human-in-the-loop requirement - routing every request through a state machine adds unnecessary overhead where plain Lambda already fits.",
      },
      {
        label: "D",
        text: "Skip EventBridge and SQS entirely, and run all background Knowledge Base syncing via a cron job on a single always-on EC2 instance.",
        isCorrect: false,
        rubric: "Wrong: reintroduces an always-on server to manage for work that EventBridge/Lambda already handles in an event-driven, serverless way - exactly the kind of infrastructure the managed-service composition is meant to replace.",
      },
    ],
  },
  {
    slug: "jumpstart-vs-custom-training-time-to-value",
    title: "Do they really need to train a model from scratch?",
    type: "OPTIMIZE",
    difficulty: "EASY",
    domainSlug: "sagemaker",
    situation:
      "A team wants to add object detection to a retail app (identify products on a shelf from a photo) and has started scoping a custom model-training project from scratch, including data collection and architecture design, expecting it to take a couple of months before they have anything working.",
    constraints:
      "- Use case (object detection) is a common, well-studied computer-vision problem\n- Team hasn't checked whether a pre-built option exists before scoping a from-scratch build\n- Wants to minimize time-to-first-working-version\n- Still open to custom training later if a pre-built option doesn't fit well enough",
    question: "What should they check before committing to a from-scratch training project?",
    referenceSolution:
      "Check SageMaker JumpStart first - it offers one-click access to 150+ open-source pre-trained models and algorithms across common tasks including object detection, image classification, and NLP. For a well-studied, common computer-vision problem like shelf object detection, a JumpStart model (potentially fine-tuned on their own product images rather than trained fully from scratch) is very likely to get them to a working version far faster than a from-scratch training project with its own data collection and architecture design phase - and they can still invest in a more custom approach later if JumpStart's models don't fit well enough.",
    rubricNotes:
      "Correctness: must recommend checking SageMaker JumpStart before committing to a from-scratch build, specifically because object detection is a common, well-studied task JumpStart's model zoo likely already covers - this is a time-to-value judgment question, not purely a service-selection one. An answer that jumps straight to a full custom training pipeline without first checking for an existing pre-built option should be marked down for skipping the faster, lower-risk path.",
    tags: [],
    services: [],
    patterns: [],
    options: [
      { label: "A", text: "Check SageMaker JumpStart's model zoo (150+ pre-trained models, including object detection) first - likely much faster than a from-scratch training project for a common CV task.", isCorrect: true, rubric: "Correct: JumpStart is purpose-built for exactly this 'don't reinvent a well-studied capability' situation and directly addresses the stated time-to-value goal." },
      { label: "B", text: "Proceed with the from-scratch custom training project as originally scoped, since custom models always outperform pre-built ones.", isCorrect: false, rubric: "Wrong: this isn't generally true, and more importantly skips checking a much faster, lower-risk path (JumpStart) that's very likely sufficient for a common, well-studied task like shelf object detection." },
      { label: "C", text: "Use SageMaker Ground Truth to generate a large labeled dataset before deciding on a modeling approach.", isCorrect: false, rubric: "Wrong order of operations: labeling a large dataset is exactly the time-consuming step the team should try to avoid or minimize by first checking whether a pre-built JumpStart model (possibly needing only light fine-tuning) already solves the problem." },
      { label: "D", text: "Use SageMaker Neo to compile an existing model for edge deployment before any model has been selected or trained.", isCorrect: false, rubric: "Wrong order and wrong tool for this question: Neo compiles an already-chosen model for edge targets - it doesn't help decide whether a pre-built model exists for the task in the first place, which is the actual question being asked." },
    ],
  },
];
