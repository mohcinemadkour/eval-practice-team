# Market Map v1: who needs AI evaluation, and where they are

_Scout, run of 2026-12-10, ticket #6. All sources accessed 2026-12-10._

**How to read this.** Each claim carries a footnote with the source and access date. Marks:
**[verified-search]** means a web search returned the source and summarised it, but I could not open the page myself
(this session's network policy blocked several hosts, e.g. fda.gov, pinsentmasons.com, jobs.generalcatalyst.com).
**[unverified]** means a secondary or unnamed source, or my inference. Sentinel should open the linked pages before anything here is relied on.
No prices, rates or client names appear in this file.

## Segments

### 1. Health and life-sciences teams building RAG, extraction or agents
- **Pain:** Healthcare AI teams say evaluation is the bottleneck. They need evaluation frameworks for clinical NLP, LLM, RAG and structured extraction systems, and a way to decide whether a production system is ready to launch. [1][2]
- **Buying signals:**
  - Dedicated "AI Evaluation Engineer" and "LLM Evaluations" job posts at healthcare AI companies, mostly dated 2026 (a Hippocratic AI post dated 5 May 2026 and a Judi Health post dated 16 July 2026 were in the results; a Triomics post from July 2026 asks for evaluation frameworks for clinical NLP, LLM and RAG). [1]
  - For AI-enabled medical device software, the FDA's January 2025 draft guidance (issued 7 Jan 2025, non-binding, status after that not checked) asks sponsors to describe post-market performance monitoring in marketing submissions. [3]
- **Where they gather:** Healthcare-AI job boards and venture-backed company career pages (as in [1]); regulatory documents and dockets (FDA docket FDA-2024-D-4488). [3] Conferences and communities: **not researched**.
- **Fit with profile:** Strong. Profile lists RAG evaluation (5) with a PubMed knowledge-graph project that may be mentioned publicly.

### 2. Early-stage startups with agents or LLM features in production
- **Pain:** Teams instrument their agents but do not evaluate them. In LangChain's survey of about 1,300 professionals, about 89% had observability but about 52% ran offline evals and about 37% online evals. LangChain notes teams struggle to turn traces into evals and fixes. [4]
- **Buying signals:**
  - Funding is flowing into eval and observability tooling: Braintrust reported an $80M round in February 2026; Raindrop reported a Series A (total $50M) to catch agent failures in production; Lemma raised $2.3M pre-seed for silent agent failures. [5]
  - A vendor blog says 57% of companies have agents in production and that quality and reliability is the top barrier. The survey is not named: **[unverified]**. [5]
- **Where they gather:** The "AI Evals for Engineers & PMs" course (private Discord and community); its sellers claim between about 2,000 and over 5,000 students, self-reported and inconsistent across pages. [6]
- **Note on competitors:** the funded tools above sell software, not advisory work. That is a gap for hands-on error analysis, but this is my inference, **[unverified]**.
- **Fit with profile:** Strong (error analysis 5, LLM-as-judge 5). Second priority in the profile.

### 3. SaaS companies adding AI assistants
- **Pain and signals:** I found **no direct source** for this segment. The survey in [4] and funding in [5] are about agents generally, not SaaS specifically. Everything here is **[unverified]** inference.
- **Where they gather:** not researched.
- **Fit with profile:** Listed as "also open to". Needs its own research pass before it can be ranked.

### 4. Insurers using AI (US)
- **Pain:** State insurance regulators expect governance and testing of AI used by insurers. The NAIC adopted a model bulletin on insurers' use of AI in December 2023. Quarles reported 24 states had adopted it with little to no material change as of March 2025; the NAIC adoption map listed Hawaii as the latest, on 10 Dec 2025. Counts vary by source and date. [7]
- **Buying signals:** Adoption of the bulletin by states, plus separate state guidance in Colorado, New York, California and Texas. [7]
- **Where they gather:** State insurance departments and NAIC meetings (the NAIC adoption map is the tracker). [7] Other venues: **not researched**.
- **Fit with profile:** Medium. It is not in the owner's stated priority segments, and the bulletin is about governance, so evaluation work would be one part of it (**[unverified]**).

### 5. Providers of high-risk AI systems under the EU AI Act
- **Pain:** High-risk obligations originally applied from 2 Aug 2026. A provisional agreement on the Digital Omnibus (7 May 2026) would move stand-alone high-risk systems to 2 Dec 2027 and systems embedded in products to 2 Aug 2028. One source says it still needed formal adoption, and a 30 Jun 2026 update warned that without adoption before 2 Aug 2026 the original dates would apply. [8]
- **Open question:** I could not confirm whether the Omnibus was formally adopted. **[unverified]**. Check the Official Journal before using any date.
- **Where they gather:** law-firm and compliance-vendor guidance (the sources in [8]). Others: **not researched**.
- **Fit with profile:** Unclear. It adds regulatory pressure but also legal and compliance work outside the owner's offer.

### Not covered
Banks and model-risk guidance (SR 11-7): my search returned nothing usable. Legal, education, customer-support and coding-assistant segments were not researched.

## Top 3 segments to focus on

1. **Health and life-sciences RAG/agent teams.**
   - *Reason:* the most direct evidence of a stated eval need (several 2026 evaluation job posts) [1], it matches the owner's first priority and strongest evidenced project, and regulation points the same way. [3]
   - *First move:* Scout researches and scores 3 health-AI companies with public evaluation-role posts as prospect issues (board only; no contact). Owner decides whether to reach out.
2. **Early-stage agent and LLM-feature startups.**
   - *Reason:* a measured gap between observability and evals [4], active funding in the category [5], and a reachable community [6]. It is the owner's second priority.
   - *First move:* use the Eval clinic page as the way in, and have Scout draft (not send) a short note about "traces to evals" for the owner to review.
3. **US insurers using AI.**
   - *Reason:* an explicit regulatory hook with state-by-state adoption [7]. It is the best-evidenced segment outside the owner's list.
   - *First move:* Scout checks the NAIC adoption map and lists 3 insurers that publicly describe using generative AI. This needs a decision from the owner on whether insurance is in scope at all.
   - *Alternative:* SaaS assistants are an owner-listed segment, but evidence here is missing. If the owner prefers it, the first move is a separate research pass.

## Sources (all accessed 2026-12-10)
1. Web search "LLM evaluation hiring AI evaluation engineer job posts healthcare RAG 2026", results incl. Hippocratic AI, Judi Health, Triomics and Dice listings, e.g. https://jobs.generalcatalyst.com/companies/hippocractic-ai/jobs/77302964-senior-machine-learning-engineer-llm-evaluations and https://jobs.generalcatalyst.com/companies/judi-health-2/jobs/86572762-ai-evaluation-engineer , https://www.choppingblock.ai/jobs/ml-model-evaluation-engineer-at-triomics **[verified-search; pages not opened, host blocked for generalcatalyst; salaries and dates may have changed]**
2. Dice remote contract listing "AI Evaluation Engineer", https://www.dice.com/job-detail/08e5b0e1-7c4a-425a-bc66-62aaf36f7b7d **[verified-search]**
3. FDA, "Artificial Intelligence-Enabled Device Software Functions: Lifecycle Management and Marketing Submission Recommendations" (draft), https://www.fda.gov/regulatory-information/search-fda-guidance-documents/artificial-intelligence-enabled-device-software-functions-lifecycle-management-and-marketing ; Federal Register notice https://www.govinfo.gov/content/pkg/FR-2025-01-07/html/2024-31543.htm **[verified-search; fda.gov blocked; finalisation not checked]**
4. LangChain, "State of Agent Engineering", https://www.langchain.com/state-of-agent-engineering ; overview https://www.kdnuggets.com/the-state-of-agent-engineering-report-overview **[verified-search; summary pages only, primary report not opened]**
5. Funding: https://siliconangle.com/2026/02/17/braintrust-breaks-80m-series-b-funding-round-become-observability-layer-ai/ ; https://thenextweb.com/news/raindrop-series-a-50m-crv-agent-failures-simulations ; https://www.unite.ai/lemma-raises-2-3m-pre-seed-to-tackle-silent-ai-agent-failures-in-production/ ; the 57% figure came from an unnamed vendor blog in the same search **[verified-search for the rounds; 57% unverified]**
6. "AI Evals For Engineers & PMs", https://maven.com/parlance-labs/evals ; O'Reilly colophon https://www.oreilly.com/library/view/evals-for-ai/9798341660717/colophon01.html **[verified-search; enrolment figures self-reported]**
7. NAIC AI model bulletin adoption map https://content.naic.org/sites/default/files/legal-adoption-map-ai-model-bulletin.pdf ; Quarles https://www.quarles.com/newsroom/publications/nearly-half-of-states-have-now-adopted-naic-model-bulletin-on-insurers-use-of-ai **[verified-search]**
8. EU Digital Omnibus: https://www.pinsentmasons.com/out-law/news/rules-high-risk-ai-delayed-under-eu-omnibus-deal ; https://cms.law/en/gbr/publication/the-eu-s-digital-omnibus-on-ai-what-the-provisional-agreement-really-changes ; https://knowledge.dlapiper.com/dlapiperknowledge/globalemploymentlatestdevelopments/2026/The-Digital-AI-Omnibus-Proposed-deferral-of-high-risk-AI-obligations-under-the-AI-Act **[verified-search; adoption status unconfirmed]**
