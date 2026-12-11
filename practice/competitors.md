# Competitors and rates v1

_Scout, run of 2026-12-11, ticket #7. All sources accessed 2026-12-11._

**How to read this.** Every row has a source and the access date. **[search]** means a web search returned and summarised the page, but I did not open it myself
(this session's network policy blocks many hosts, and Sentinel reported the same problem on #6). Prices are what vendors list publicly, in USD, and can change.
Where sources disagreed I say so instead of choosing one. This file makes no recommendation about the owner's own prices; that is the owner's call.

## Offerings

| # | Offering | Type | What it sells | Audience | Public pricing | Source |
|---|---|---|---|---|---|---|
| 1 | Braintrust | Eval platform | Evaluation and observability platform for AI products | Teams shipping LLM features | Starter $0 (1 GB data, 10k scores, 14-day retention); Pro about $249/month (5 GB, 50k scores, 30-day retention); Enterprise custom. One source lists Pro's included credits differently, so the credit figure is unconfirmed. | [1] |
| 2 | LangSmith (LangChain) | Eval and tracing platform | Tracing, evaluation, monitoring | LangChain/LangGraph users and other agent builders | Developer $0 per seat (1 seat, about 5k traces); Plus about $39 per seat per month (about 10k traces); Enterprise custom. Trace overage rates conflict across three third-party sources, so they are **not given here**. | [2] |
| 3 | Arize AX | Eval and observability platform | Hosted tracing and evaluation | ML and AI teams | Free (25k spans, 15-day retention); Pro about $50/month (50k spans, 10 GB, 30-day retention); overage per span is stated inconsistently. | [3] |
| 4 | Arize Phoenix | Open-source tool | Self-hosted tracing and evaluation (source-available, Elastic License 2.0) | Teams that run their own infrastructure | No platform fee when self-hosted. One aggregator gave a conflicting range, not used. | [3] |
| 5 | Langfuse | Open-source plus cloud | Tracing, evaluation, prompt management; reported acquired by ClickHouse in January 2026 (one secondary source) | Engineering teams, including self-hosters | Cloud tiers reported: Free, Core about $29/month, Pro about $199/month, Teams, Enterprise. Billed by units, no seat fees. Comparison pages are written by competitors. | [3] |
| 6 | Galileo | Eval platform | Evaluation and guardrails, including "Luna" evaluation models | Enterprise AI teams | Not clear. One source says it is now listed on Splunk's pricing page; treat as **not public** until checked. | [3] |
| 7 | Parlance Labs | Consultancy and education | Consulting centred on evaluation, observability and LLM product quality; co-runs the "AI Evals for Engineers & PMs" course | Teams building LLM products | **Not public**: engagements by email enquiry. Course price not captured in my results. | [4] |
| 8 | "AI Evals" course (Maven) | Course | Cohort course on error analysis and evals, with community access and a course reader | Engineers and PMs | Price not captured in my results (promo-code pages only). Enrolment claims range from about 2,000 to over 5,000 across pages and are self-reported. | [4] |
| 9 | Upwork freelancers and job posts | Freelance marketplace | Evaluation-related freelance work, mostly output-rating and AI-training tasks, plus some engineering roles | Buyers wanting a cheap individual | Posted job ranges in the results: about $10-$20 to $30-$60 per hour. One vendor blog (UpHunt, 2026) says the median AI-consultant post is $20-$40 per hour. These are rates *clients offer*, not what experienced evaluation specialists charge. | [5] |
| 10 | Toptal ("LLM evaluators") | Talent marketplace | Vetted freelance specialists, hourly, part- or full-time | Companies hiring contractors | **Not public** in my results. | [5] |

## Gaps we could own
These are my inferences from the table above, not verified findings.

1. **Hands-on error analysis for a specific domain.** Platforms (rows 1-6) sell software; the one eval-focused consultancy found (row 7) lists general LLM product work. No offering found is aimed specifically at health and life-sciences RAG teams (the owner's first segment, see the market map).
2. **Small, fixed-scope entry offer.** Row 7 shows no public engagement format or price, and marketplace work (rows 9-10) is mostly rating tasks, not audits. A clearly scoped, free-to-start clinic review followed by a short audit is not visible among these 10 offerings.
3. **Judge validation.** Platforms ship LLM-as-judge scoring (e.g. row 6), but I found no offering that sells checking whether a judge agrees with human labels. This ties to the toolkit work in the backlog (#4).
4. **Tool-neutral advice.** Each platform vendor recommends its own stack. An independent reviewer who works with whatever tracing the team already has is a possible position.

## Not verified / not covered
- Rates of specialist consultants: not public in anything found. I did not find any figure for the "monthly retainer" or "eval audit" formats and will not guess one.
- Other consultancies, boutique agencies and big-firm AI assurance practices: not researched.
- Row 7's client list appears only on third-party pages; I left the names out.

## Sources (accessed 2026-12-11)
1. Braintrust pricing and plans: https://www.braintrust.dev/pricing ; https://braintrust.dev/docs/plans-and-limits ; https://www.capterra.com/p/10050154/Braintrust/pricing/ **[search]**
2. LangSmith pricing: https://www.langchain.com/pricing?product=langsmith ; https://docs.langchain.com/langsmith/pricing-faq ; trace-rate conflicts: https://inference.net/content/langsmith-pricing/ , https://flexprice.io/pricing-index/langsmith , https://markaicode.com/pricing/langsmith-pricing/ **[search]**
3. Arize pricing https://arize.com/pricing/ ; Langfuse comparison https://langfuse.com/compare/arize-phoenix ; aggregator https://www.costbench.com/software/ai-observability/arize-phoenix/ ; Galileo/Arize/Braintrust comparison https://resources.rework.com/tools/ai-data-infra/arize-vs-galileo-vs-braintrust ; Langfuse acquisition per a G2 listing seen in the #6 search https://www.g2.com/products/ai-agent-infrastructure-startups/reviews **[search]**
4. Parlance Labs: https://hamel.quarto.pub/parlance/services.html ; https://ai.engineer/orgs/parlance-labs ; https://hamel.dev/hire.html ; course https://maven.com/parlance-labs/evals **[search]**
5. Upwork: https://www.upwork.com/hire/ai-evaluation-engineers/ ; https://uphunt.io/blog/upwork-ai-consultant-hourly-rate-2026-data ; Toptal https://www.toptal.com/developers/llm-evaluators **[search]**
