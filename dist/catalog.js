// Catalog data for the explorer. Refreshes update only this module.
export const catalog = {
  "updatedOn": "2026-12-03",
  "categories": [
    {
      "id": "agents",
      "name": "Agent frameworks",
      "glyph": "agent",
      "color": "mint"
    },
    {
      "id": "vectors",
      "name": "Vector databases",
      "glyph": "database",
      "color": "blue"
    },
    {
      "id": "rag",
      "name": "RAG & retrieval",
      "glyph": "layers",
      "color": "amber"
    },
    {
      "id": "eval",
      "name": "Evaluation",
      "glyph": "check",
      "color": "lilac"
    },
    {
      "id": "observe",
      "name": "Observability",
      "glyph": "activity",
      "color": "mint"
    },
    {
      "id": "models",
      "name": "Model platforms",
      "glyph": "model",
      "color": "blue"
    },
    {
      "id": "mcp",
      "name": "MCP & interoperability",
      "glyph": "link",
      "color": "amber"
    },
    {
      "id": "security",
      "name": "Security",
      "glyph": "shield",
      "color": "lilac"
    },
    {
      "id": "governance",
      "name": "Governance",
      "glyph": "policy",
      "color": "mint"
    },
    {
      "id": "cloud",
      "name": "Cloud services",
      "glyph": "cloud",
      "color": "blue"
    },
    {
      "id": "document-processing",
      "name": "Document processing",
      "glyph": "document",
      "color": "lilac"
    },
    {
      "id": "workflow-runtimes",
      "name": "Workflow runtimes",
      "glyph": "flow",
      "color": "mint"
    }
  ],
  "tools": [
    {
      "id": "maf",
      "name": "Microsoft Agent Framework",
      "category": "agents",
      "ecosystem": "Microsoft",
      "role": "Code-first orchestration",
      "summary": "Build agents and explicit workflows in .NET or Python.",
      "fit": "An ASP.NET Core or Python team building a support agent with explicit handoffs and approval steps.",
      "strength": "With the Durable Task extension, workflows can checkpoint progress and resume after a worker restart.",
      "tradeoff": "Configure Durable Task for recovery and keep external writes idempotent.",
      "docs": "https://learn.microsoft.com/en-us/agent-framework/overview/",
      "aliases": "Semantic Kernel, AutoGen"
    },
    {
      "id": "langgraph",
      "name": "LangGraph",
      "category": "agents",
      "ecosystem": "Independent",
      "role": "Code-first orchestration",
      "summary": "Run stateful agent graphs with checkpoints and human interrupts.",
      "fit": "A Python or TypeScript team that needs to pause, resume and debug a branching workflow.",
      "strength": "Explicit state and durable execution make long-running paths inspectable.",
      "tradeoff": "Graph and checkpoint design add complexity for a thin tool-calling loop.",
      "docs": "https://docs.langchain.com/oss/python/langgraph/overview",
      "aliases": ""
    },
    {
      "id": "openai-sdk",
      "name": "OpenAI Agents SDK",
      "category": "agents",
      "ecosystem": "OpenAI",
      "role": "Code-first orchestration",
      "summary": "Build tool-using agents with handoffs, guardrails and tracing.",
      "fit": "An OpenAI-first application where a few agents route work across typed tools.",
      "strength": "Quick path to a working agent loop and built-in traces.",
      "tradeoff": "The application owns the hosting, persistence and recovery policies.",
      "docs": "https://openai.github.io/openai-agents-python/",
      "aliases": ""
    },
    {
      "id": "adk",
      "name": "Agent Development Kit (ADK)",
      "category": "agents",
      "ecosystem": "Google Cloud",
      "role": "Code-first orchestration",
      "summary": "Compose tool-using agents and workflows in Google’s framework.",
      "fit": "A Gemini-oriented team that wants a code-first framework and a managed runtime path.",
      "strength": "Local development with a direct route to Google Cloud Agent Runtime.",
      "tradeoff": "Verify language and model-provider feature parity before choosing the SDK.",
      "docs": "https://adk.dev/",
      "aliases": "Google ADK"
    },
    {
      "id": "strands",
      "name": "Strands Agents",
      "category": "agents",
      "ecosystem": "AWS",
      "role": "Code-first orchestration",
      "summary": "A model-driven agent SDK for tools and multi-agent patterns.",
      "fit": "An AWS team assembling a small Bedrock-backed agent or deploying to AgentCore.",
      "strength": "Small orchestration surface and a natural fit with AWS services.",
      "tradeoff": "Add explicit process controls when the business needs fixed steps or durable approvals.",
      "docs": "https://strandsagents.com/latest/documentation/docs/",
      "aliases": ""
    },
    {
      "id": "pydantic",
      "name": "Pydantic AI",
      "category": "agents",
      "ecosystem": "Independent",
      "role": "Code-first orchestration",
      "summary": "Use Python types for agent inputs, dependencies and outputs.",
      "fit": "A FastAPI team that wants structured outputs and testable tool dependencies.",
      "strength": "Pydantic validation catches malformed model output before it hits business logic.",
      "tradeoff": "Type checks still need semantic validation and a plan for workflow recovery.",
      "docs": "https://pydantic.dev/docs/ai/overview/",
      "aliases": ""
    },
    {
      "id": "crewai",
      "name": "CrewAI",
      "category": "agents",
      "ecosystem": "Independent",
      "role": "Code-first orchestration",
      "summary": "Coordinate role-based agents and define process steps with Flows.",
      "fit": "A research or back-office workflow where distinct specialist roles are easy to model.",
      "strength": "Makes delegation and role boundaries quick to express.",
      "tradeoff": "Extra agent calls can raise latency, cost and variance. Benchmark a single-agent baseline.",
      "docs": "https://docs.crewai.com/",
      "aliases": ""
    },
    {
      "id": "copilot-studio",
      "name": "Microsoft Copilot Studio",
      "category": "agents",
      "ecosystem": "Microsoft",
      "role": "Low-code orchestration",
      "summary": "Build agents and agent flows with Power Platform connectors.",
      "fit": "A Power Platform team building internal approvals or a customer support agent with live escalation.",
      "strength": "Low-code authoring supports employee workflows and customer voice or chat handoff with context.",
      "tradeoff": "Validate connector licensing, data loss prevention policies and environment promotion.",
      "docs": "https://learn.microsoft.com/en-us/microsoft-copilot-studio/fundamentals-what-is-copilot-studio",
      "aliases": ""
    },
    {
      "id": "pgvector",
      "name": "PostgreSQL + pgvector",
      "category": "vectors",
      "ecosystem": "Independent",
      "role": "Relational vector search",
      "summary": "Store embeddings with relational data and query them in SQL.",
      "fit": "A PostgreSQL application that needs similarity search with joins and tenant filters.",
      "strength": "One data model and transaction boundary for metadata and vectors.",
      "tradeoff": "Tune approximate indexes and benchmark selective filters under concurrent writes.",
      "docs": "https://github.com/pgvector/pgvector",
      "aliases": "Azure Database for PostgreSQL, Supabase, Aurora PostgreSQL"
    },
    {
      "id": "qdrant",
      "name": "Qdrant",
      "category": "vectors",
      "ecosystem": "Independent",
      "role": "Vector database",
      "summary": "A vector database with payload filters and dense or sparse retrieval.",
      "fit": "A multi-tenant retrieval service that needs expressive metadata filters and deployment flexibility.",
      "strength": "Supports self-hosted and managed options with a vector-oriented API.",
      "tradeoff": "Own capacity planning, backups and upgrades when self-hosting.",
      "docs": "https://qdrant.tech/documentation/",
      "aliases": ""
    },
    {
      "id": "pinecone",
      "name": "Pinecone",
      "category": "vectors",
      "ecosystem": "Independent",
      "role": "Vector database",
      "summary": "Managed vector indexes for similarity retrieval.",
      "fit": "A regulated SaaS team that needs managed vector search with the data plane in its own cloud account.",
      "strength": "Run on-demand or dedicated-read indexes in your own AWS, Google Cloud or Azure account.",
      "tradeoff": "Bring Your Own Cloud requires Enterprise and leaves cloud infrastructure costs with your team.",
      "docs": "https://docs.pinecone.io/home",
      "aliases": ""
    },
    {
      "id": "weaviate",
      "name": "Weaviate",
      "category": "vectors",
      "ecosystem": "Independent",
      "role": "Vector database",
      "summary": "A vector database with hybrid search and integrated modules.",
      "fit": "A catalog or search product that needs both keyword and semantic retrieval.",
      "strength": "Hybrid search and integrations reduce retrieval plumbing.",
      "tradeoff": "Move GraphQL queries to gRPC clients before Weaviate Cloud disables GraphQL on May 1, 2027.",
      "docs": "https://docs.weaviate.io/weaviate",
      "aliases": ""
    },
    {
      "id": "milvus",
      "name": "Milvus",
      "category": "vectors",
      "ecosystem": "Independent",
      "role": "Vector database",
      "summary": "A distributed vector database with multiple index and deployment options.",
      "fit": "A dedicated search team operating a large embedding corpus at high throughput.",
      "strength": "Provides a range of indexes and deployment layouts for scaling.",
      "tradeoff": "A distributed setup takes more operating effort than a managed vector service.",
      "docs": "https://milvus.io/docs/overview.md",
      "aliases": "Zilliz Cloud"
    },
    {
      "id": "chroma",
      "name": "Chroma",
      "category": "vectors",
      "ecosystem": "Independent",
      "role": "Vector database",
      "summary": "Open-source embedding collections for local and self-hosted retrieval workflows.",
      "fit": "A Python team validating chunking or retrieval with a compact prototype.",
      "strength": "Simple local development and a low-friction collection API.",
      "tradeoff": "Export and move to self-hosted Chroma before Cloud writes stop December 7, 2026, and reads stop December 22, 2026.",
      "docs": "https://docs.trychroma.com/docs/overview/introduction",
      "aliases": "ChromaDB"
    },
    {
      "id": "cosmos",
      "name": "Azure Cosmos DB for NoSQL",
      "category": "vectors",
      "ecosystem": "Microsoft",
      "role": "Operational vector search",
      "summary": "Query embeddings alongside partitioned JSON application records.",
      "fit": "A globally distributed application already storing state or product data in Cosmos DB.",
      "strength": "Retrieve directly from operational records and semantically rerank candidates without building a custom ranker.",
      "tradeoff": "Partitioning and request units shape retrieval cost; semantic reranking adds another inference call.",
      "docs": "https://learn.microsoft.com/en-us/azure/cosmos-db/vector-search",
      "aliases": ""
    },
    {
      "id": "documentdb",
      "name": "Azure DocumentDB",
      "category": "vectors",
      "ecosystem": "Microsoft",
      "role": "Operational vector search",
      "summary": "MongoDB-compatible managed document storage with vector search.",
      "fit": "An Azure application using MongoDB drivers and document-oriented queries.",
      "strength": "Fits vector retrieval alongside an existing document model.",
      "tradeoff": "Check driver compatibility, index behavior and resource sizing.",
      "docs": "https://learn.microsoft.com/en-us/azure/documentdb/overview",
      "aliases": "vCore-based Azure Cosmos DB for MongoDB"
    },
    {
      "id": "agent-vector",
      "name": "Vector Search on Gemini Enterprise Agent Platform",
      "category": "vectors",
      "ecosystem": "Google Cloud",
      "role": "Vector index",
      "summary": "Google Cloud’s managed vector similarity search service.",
      "fit": "A Google Cloud team running vector retrieval with a large corpus and measured latency targets.",
      "strength": "Managed indexing and serving with a Google Cloud integration path.",
      "tradeoff": "Plan index updates and validate filters and latency on representative data.",
      "docs": "https://docs.cloud.google.com/gemini-enterprise-agent-platform/build/vector-search/overview",
      "aliases": "Vertex AI Vector Search, Agent Platform Vector Search"
    },
    {
      "id": "foundry-iq",
      "name": "Foundry IQ (Azure AI Search)",
      "category": "rag",
      "ecosystem": "Microsoft",
      "role": "Hybrid search & knowledge bases",
      "summary": "Index and rank content with keyword, vector and semantic search.",
      "fit": "An Azure policy assistant that needs citations, hybrid search and filtering by each caller’s access.",
      "strength": "Enforce supported Azure Storage and indexed SharePoint permissions without building a separate query filter.",
      "tradeoff": "Verify permission and deletion behavior by connector; standard Blob Storage uses container roles, not per-blob ACLs.",
      "docs": "https://learn.microsoft.com/en-us/azure/search/search-what-is-azure-search",
      "aliases": "Azure Search, Azure Cognitive Search, Azure AI Search"
    },
    {
      "id": "bedrock-kb",
      "name": "Amazon Bedrock Knowledge Bases",
      "category": "rag",
      "ecosystem": "AWS",
      "role": "Managed retrieval",
      "summary": "Ingest enterprise content and retrieve grounding passages through Bedrock.",
      "fit": "An AWS team building an internal assistant over S3 and SharePoint without operating a vector store.",
      "strength": "The managed option handles vector storage, hybrid retrieval and permission filtering for supported connectors.",
      "tradeoff": "Use a customer-managed knowledge base when you need direct control of the vector store or index settings.",
      "docs": "https://docs.aws.amazon.com/bedrock/latest/userguide/knowledge-base.html",
      "aliases": "Knowledge Bases for Amazon Bedrock, Bedrock Knowledge Bases"
    },
    {
      "id": "rag-engine",
      "name": "RAG Engine",
      "category": "rag",
      "ecosystem": "Google Cloud",
      "role": "Managed retrieval",
      "summary": "Build and query managed retrieval corpora on Gemini Enterprise Agent Platform.",
      "fit": "A Google Cloud team grounding a Gemini application on its own documents.",
      "strength": "Managed corpus and retrieval APIs reduce ingestion plumbing.",
      "tradeoff": "Check supported regions and validate permission filtering on the chosen store.",
      "docs": "https://docs.cloud.google.com/gemini-enterprise-agent-platform/build/rag-engine/rag-overview",
      "aliases": "Vertex AI RAG Engine, Agent Platform RAG Engine"
    },
    {
      "id": "file-search",
      "name": "OpenAI File Search",
      "category": "rag",
      "ecosystem": "OpenAI",
      "role": "Managed retrieval",
      "summary": "Search uploaded documents through a hosted Responses API tool.",
      "fit": "A product prototype that needs document search and citations quickly.",
      "strength": "The provider handles indexing and tool execution.",
      "tradeoff": "Control over retrieval internals and data lifecycle is narrower than a custom index.",
      "docs": "https://developers.openai.com/api/docs/guides/tools-file-search/",
      "aliases": ""
    },
    {
      "id": "llamaindex",
      "name": "LlamaIndex",
      "category": "rag",
      "ecosystem": "Independent",
      "role": "RAG framework",
      "summary": "Compose ingestion, document indexes and retrieval workflows.",
      "fit": "A team testing multiple chunking, indexing and retrieval approaches on the same corpus.",
      "strength": "Connectors and retrieval abstractions make comparative experiments fast.",
      "tradeoff": "You operate production ingestion and validate connector behavior.",
      "docs": "https://developers.llamaindex.ai/python/framework/",
      "aliases": ""
    },
    {
      "id": "haystack",
      "name": "Haystack",
      "category": "rag",
      "ecosystem": "Independent",
      "role": "RAG framework",
      "summary": "Compose modular Python pipelines for search and generation.",
      "fit": "A team that wants explicit stages for parsing, retrieval, ranking and generation.",
      "strength": "Components can be swapped and tested individually.",
      "tradeoff": "Application state, background ingestion and deployment still need design.",
      "docs": "https://docs.haystack.deepset.ai/docs/pipelines",
      "aliases": ""
    },
    {
      "id": "docling",
      "name": "Docling",
      "category": "document-processing",
      "ecosystem": "Independent",
      "role": "Document parsing",
      "summary": "Convert complex files into structured, ingestion-ready documents.",
      "fit": "A multilingual document pipeline with scanned pages, tables and mixed layouts.",
      "strength": "Preserves structure for citations or extracts embedded PDF text and images without running models.",
      "tradeoff": "Native PDF mode skips OCR and layout analysis, so use the standard pipeline for scans or tables.",
      "docs": "https://docling-project.github.io/docling/",
      "aliases": ""
    },
    {
      "id": "elastic",
      "name": "Elasticsearch",
      "category": "rag",
      "ecosystem": "Independent",
      "role": "Hybrid search",
      "summary": "Combine lexical search, vector similarity, filters and ranking.",
      "fit": "A search team extending a legacy keyword index to handle paraphrased questions.",
      "strength": "Mature text search, analyzers and filters alongside semantic retrieval.",
      "tradeoff": "Shard sizing, ranking configuration and operating model need benchmarking.",
      "docs": "https://www.elastic.co/docs/solutions/search",
      "aliases": ""
    },
    {
      "id": "databricks-search",
      "name": "Databricks AI Search",
      "category": "rag",
      "ecosystem": "Independent",
      "role": "Hybrid search",
      "summary": "Serve search indexes over data already in Databricks.",
      "fit": "A lakehouse team building retrieval over governed tables.",
      "strength": "Integrates with Databricks data pipelines and governance.",
      "tradeoff": "Check index sync lag, data permissions and serving cost.",
      "docs": "https://learn.microsoft.com/en-us/azure/databricks/resources/product-name-changes",
      "aliases": "Databricks Vector Search, Mosaic AI Vector Search"
    },
    {
      "id": "foundry-eval",
      "name": "Evaluation in Microsoft Foundry",
      "category": "eval",
      "ecosystem": "Microsoft",
      "role": "Model & agent evaluation",
      "summary": "Evaluate model outputs, multi-turn agents and supported tool behavior.",
      "fit": "An Azure team comparing candidate agents against repeatable business scenarios.",
      "strength": "Compare routed and single-model deployments on quality, latency and estimated cost in Foundry.",
      "tradeoff": "Calibrate judges with human examples and test writes with deterministic assertions.",
      "docs": "https://learn.microsoft.com/en-us/azure/foundry/how-to/evaluate-generative-ai-app",
      "aliases": ""
    },
    {
      "id": "promptfoo",
      "name": "Promptfoo",
      "category": "eval",
      "ecosystem": "OpenAI",
      "role": "CI regression testing",
      "summary": "Run open-source, multi-provider prompt, model and agent checks.",
      "fit": "An engineering team that wants repeatable quality gates in CI.",
      "strength": "Supports multiple providers and deterministic assertions alongside model grading.",
      "tradeoff": "Pin prompts, datasets and judge settings so release comparisons stay reproducible.",
      "docs": "https://www.promptfoo.dev/docs/intro/",
      "aliases": "OpenAI Evals migration"
    },
    {
      "id": "ragas",
      "name": "Ragas",
      "category": "eval",
      "ecosystem": "Independent",
      "role": "RAG evaluation",
      "summary": "Score retrieval and generation with composable metrics.",
      "fit": "A team comparing retrievers, rerankers and chunking on the same questions.",
      "strength": "Measures evidence quality separately from final answer quality.",
      "tradeoff": "Judge scores depend on the dataset and calibration. Track exact citations as well.",
      "docs": "https://docs.ragas.io/",
      "aliases": ""
    },
    {
      "id": "deepeval",
      "name": "DeepEval",
      "category": "eval",
      "ecosystem": "Independent",
      "role": "CI regression testing",
      "summary": "Write Python tests for LLM and RAG behavior.",
      "fit": "A pytest-oriented team adding evaluation checks to existing tests.",
      "strength": "Fits in normal Python development and CI workflows.",
      "tradeoff": "Model-graded tests are more variable and costly than deterministic tests.",
      "docs": "https://deepeval.com/docs/getting-started",
      "aliases": ""
    },
    {
      "id": "google-eval",
      "name": "Gen AI evaluation service",
      "category": "eval",
      "ecosystem": "Google Cloud",
      "role": "Model evaluation",
      "summary": "Evaluate generative models against datasets on Gemini Enterprise Agent Platform.",
      "fit": "A Google Cloud team comparing model outputs on the same business scenarios.",
      "strength": "Supports configurable metrics and repeatable evaluation alongside managed model deployments.",
      "tradeoff": "Validate judge agreement with humans and instrument actual business effects separately.",
      "docs": "https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/evaluation-overview",
      "aliases": "Vertex AI Gen AI evaluation service"
    },
    {
      "id": "otel",
      "name": "OpenTelemetry",
      "category": "observe",
      "ecosystem": "Independent",
      "role": "Instrumentation standard",
      "summary": "Collect and export traces, metrics and logs from applications and AI workloads.",
      "fit": "A cross-cloud platform requiring a vendor-neutral telemetry path.",
      "strength": "Use stable Collector rules to filter and transform traces, metrics and logs before export.",
      "tradeoff": "Choose a backend, configure sampling and redaction, and pin the GenAI conventions your instrumentation emits.",
      "docs": "https://opentelemetry.io/docs/",
      "aliases": "OTel"
    },
    {
      "id": "app-insights",
      "name": "Application Insights",
      "category": "observe",
      "ecosystem": "Microsoft",
      "role": "Application observability",
      "summary": "Trace requests and dependencies in Azure Monitor.",
      "fit": "An Azure team correlating agent and application incidents while requiring identity-based trace ingestion.",
      "strength": "Correlates application telemetry and accepts Foundry agent traces authenticated with Microsoft Entra ID.",
      "tradeoff": "Control trace volume, access and retention before capturing AI payloads.",
      "docs": "https://learn.microsoft.com/en-us/azure/azure-monitor/app/app-insights-overview",
      "aliases": "Azure Monitor, App Insights"
    },
    {
      "id": "langsmith",
      "name": "LangSmith",
      "category": "observe",
      "ecosystem": "Independent",
      "role": "LLM tracing & evaluation",
      "summary": "Trace model and tool calls and use examples as evaluation datasets.",
      "fit": "A LangGraph team diagnosing failed runs and building regression cases from traces.",
      "strength": "Low integration overhead for LangChain and LangGraph.",
      "tradeoff": "Review deployment options, trace retention and platform dependency.",
      "docs": "https://docs.langchain.com/langsmith/home",
      "aliases": ""
    },
    {
      "id": "langfuse",
      "name": "Langfuse",
      "category": "observe",
      "ecosystem": "Independent",
      "role": "LLM tracing & evaluation",
      "summary": "Inspect traces, track prompt versions and capture quality scores.",
      "fit": "A multi-provider team wanting an AI-specific observability UI with a self-hosting option.",
      "strength": "Query and score individual model calls, tool executions and agent steps directly.",
      "tradeoff": "Self-hosted v3 gets security patches through January 2027; check v4 infrastructure requirements before upgrading.",
      "docs": "https://langfuse.com/docs",
      "aliases": ""
    },
    {
      "id": "phoenix",
      "name": "Arize Phoenix",
      "category": "observe",
      "ecosystem": "Independent",
      "role": "LLM tracing & evaluation",
      "summary": "An open-source workbench for AI traces and experiments.",
      "fit": "A retrieval team diagnosing failures with spans and repeatable experiments.",
      "strength": "OpenTelemetry-oriented instrumentation and local exploration.",
      "tradeoff": "Decide how to operate persistent storage and control production access.",
      "docs": "https://arize.com/docs/phoenix",
      "aliases": ""
    },
    {
      "id": "mlflow",
      "name": "MLflow",
      "category": "observe",
      "ecosystem": "Independent",
      "role": "Tracing & experiments",
      "summary": "Track AI runs, traces, metrics and model versions.",
      "fit": "A data platform team extending an existing MLflow workflow to agent evaluation.",
      "strength": "Share experiment results without automatically granting reviewers access to the underlying traces.",
      "tradeoff": "Trace permissions cannot target individual trace IDs, and service-level monitoring still needs a separate setup.",
      "docs": "https://mlflow.org/docs/latest/genai/",
      "aliases": ""
    },
    {
      "id": "foundry",
      "name": "Microsoft Foundry",
      "category": "models",
      "ecosystem": "Microsoft",
      "role": "Managed model platform",
      "summary": "Deploy and evaluate Azure-hosted and partner models within one AI platform.",
      "fit": "An Azure-centric enterprise with shared identity, private networking and deployment controls.",
      "strength": "Model catalog, deployment options and integrated evaluation.",
      "tradeoff": "Model, feature, capacity and data-boundary options vary by deployment and region.",
      "docs": "https://learn.microsoft.com/en-us/azure/foundry/what-is-foundry",
      "aliases": "Azure AI Foundry, Azure AI Studio, Foundry Models, Azure OpenAI"
    },
    {
      "id": "bedrock",
      "name": "Amazon Bedrock",
      "category": "models",
      "ecosystem": "AWS",
      "role": "Managed model platform",
      "summary": "Access multiple foundation model families through AWS.",
      "fit": "An AWS estate that needs managed inference with AWS-native controls.",
      "strength": "Provider choice and integration with Bedrock Guardrails and Knowledge Bases.",
      "tradeoff": "Confirm region, feature and throughput availability for the exact model.",
      "docs": "https://docs.aws.amazon.com/bedrock/latest/userguide/what-is-bedrock.html",
      "aliases": ""
    },
    {
      "id": "gemini-platform",
      "name": "Gemini Enterprise Agent Platform",
      "category": "models",
      "ecosystem": "Google Cloud",
      "role": "Managed model platform",
      "summary": "Run Google and partner models and build and manage agents on Google Cloud.",
      "fit": "A Google Cloud estate grounding Gemini solutions on its cloud data.",
      "strength": "Connects managed model access, retrieval, agent runtime and governance.",
      "tradeoff": "Availability and integration differ by model and feature. Some APIs retain Vertex AI names.",
      "docs": "https://docs.cloud.google.com/gemini-enterprise-agent-platform/overview",
      "aliases": "Vertex AI, Vertex AI Platform, Model Garden"
    },
    {
      "id": "responses",
      "name": "OpenAI Responses API",
      "category": "models",
      "ecosystem": "OpenAI",
      "role": "Direct model API",
      "summary": "Call OpenAI models with structured output and built-in tools.",
      "fit": "A product team that wants provider-native tooling and the latest supported OpenAI models.",
      "strength": "A single API for generation, tool calls and supported state options.",
      "tradeoff": "Check data retention and portability for each tool and state mode.",
      "docs": "https://developers.openai.com/api/reference/typescript/resources/responses",
      "aliases": "Assistants API, GPT-6.2"
    },
    {
      "id": "claude",
      "name": "Claude API",
      "category": "models",
      "ecosystem": "Anthropic",
      "role": "Direct model API",
      "summary": "Use the Messages API for Claude inference, structured requests and tool use.",
      "fit": "A document-heavy workflow comparing Claude on extraction or tool-use quality.",
      "strength": "Access native Claude API features directly or through an Anthropic-operated endpoint with Google Cloud IAM.",
      "tradeoff": "Compare operational controls and model availability with cloud-provider endpoints.",
      "docs": "https://platform.claude.com/docs/en/api/overview",
      "aliases": "Anthropic API, Claude Fable"
    },
    {
      "id": "vllm",
      "name": "vLLM",
      "category": "models",
      "ecosystem": "Independent",
      "role": "Self-managed inference",
      "summary": "Serve supported open-weight models with a high-throughput inference engine.",
      "fit": "A team that needs private GPU-hosted inference and can operate the serving stack.",
      "strength": "Control over model weights, hardware placement and serving configuration.",
      "tradeoff": "Own GPU utilization, scaling, upgrades and observability.",
      "docs": "https://docs.vllm.ai/",
      "aliases": ""
    },
    {
      "id": "mcp",
      "name": "Model Context Protocol (MCP)",
      "category": "mcp",
      "ecosystem": "Independent",
      "role": "Interoperability protocol",
      "summary": "Standardize how AI clients discover and use tools and resources.",
      "fit": "Several assistants need to call the same authorized ticket or inventory integration.",
      "strength": "A shared protocol reduces client-specific tool adapters.",
      "tradeoff": "The server still owns authorization, validation and safe handling of writes.",
      "docs": "https://modelcontextprotocol.io/specification/2026-07-28",
      "aliases": "tools resources prompts"
    },
    {
      "id": "mcp-sdks",
      "name": "Official MCP SDKs",
      "category": "mcp",
      "ecosystem": "Independent",
      "role": "Server & client libraries",
      "summary": "Implement MCP clients and servers with language-specific SDKs.",
      "fit": "A .NET, Python or TypeScript team exposing a reusable tool contract.",
      "strength": "SDK abstractions handle standard protocol mechanics.",
      "tradeoff": "Check supported capabilities by language and test against target clients.",
      "docs": "https://modelcontextprotocol.io/docs/sdk",
      "aliases": ""
    },
    {
      "id": "mcp-inspector",
      "name": "MCP Inspector",
      "category": "mcp",
      "ecosystem": "Independent",
      "role": "Developer tooling",
      "summary": "Inspect and load-test an MCP server’s exposed tools, resources and responses.",
      "fit": "A team validating an MCP server contract locally and checking performance regressions in CI.",
      "strength": "Script mixed MCP workloads and set latency and throughput thresholds in CI.",
      "tradeoff": "Production identity, negative authorization cases and tenancy need separate testing.",
      "docs": "https://modelcontextprotocol.io/docs/2026-07-28/tools/inspector",
      "aliases": ""
    },
    {
      "id": "azure-gateway",
      "name": "Azure AI Gateway",
      "category": "mcp",
      "ecosystem": "Microsoft",
      "role": "Managed AI gateway",
      "summary": "Govern access to model endpoints and MCP tools across providers.",
      "fit": "An Azure platform team setting usage and access policies for shared AI integrations.",
      "strength": "Centralizes routing, policy and operational visibility.",
      "tradeoff": "Validate stream behavior, policy coverage and service-specific latency.",
      "docs": "https://azure.microsoft.com/en-us/updates?id=580080",
      "aliases": "AI Gateway tier, Azure API Management, APIM"
    },
    {
      "id": "agentcore-gateway",
      "name": "Amazon Bedrock AgentCore Gateway",
      "category": "mcp",
      "ecosystem": "AWS",
      "role": "Managed AI gateway",
      "summary": "Expose APIs and functions as MCP tools and route inference to supported model providers.",
      "fit": "An AWS platform team standardizing MCP tool access and model routing for Bedrock and external agents.",
      "strength": "Existing Bedrock InvokeModel clients can use gateway-managed fallback across inference targets.",
      "tradeoff": "Verify target support and enforcement for each tool and identity boundary.",
      "docs": "https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/gateway.html",
      "aliases": ""
    },
    {
      "id": "a2a",
      "name": "Agent2Agent Protocol (A2A)",
      "category": "mcp",
      "ecosystem": "Independent",
      "role": "Interoperability protocol",
      "summary": "Delegate tasks between independently hosted agents.",
      "fit": "Two teams need to exchange task state and artifacts across service boundaries.",
      "strength": "Keeps each agent’s implementation behind its own service boundary.",
      "tradeoff": "Define task contracts, service identity and timeout or retry semantics across teams.",
      "docs": "https://a2a-protocol.org/latest/",
      "aliases": "Agent-to-Agent"
    },
    {
      "id": "entra",
      "name": "Microsoft Entra ID",
      "category": "security",
      "ecosystem": "Microsoft",
      "role": "Workload & user identity",
      "summary": "Authenticate users and workloads and issue tokens for downstream services.",
      "fit": "An Azure enterprise agent that reads Microsoft 365 or Azure data under scoped permissions.",
      "strength": "Supports user delegation, app identities and Azure managed identities.",
      "tradeoff": "Choose user versus app identity per operation and test the actual data-plane scopes.",
      "docs": "https://learn.microsoft.com/en-us/entra/fundamentals/whatis",
      "aliases": "Azure AD, managed identity, RBAC"
    },
    {
      "id": "agent-id",
      "name": "Microsoft Entra Agent ID",
      "category": "security",
      "ecosystem": "Microsoft",
      "role": "Agent identity",
      "summary": "Assign governable identities to supported agents.",
      "fit": "An enterprise platform registering agent principals with owners and scoped access.",
      "strength": "Identity blueprints and ownership can improve traceability.",
      "tradeoff": "Check supported platforms, sponsorship, lifecycle and token flows before rollout.",
      "docs": "https://learn.microsoft.com/en-us/microsoft-agent-365/developer/identity",
      "aliases": ""
    },
    {
      "id": "content-safety",
      "name": "Azure AI Content Safety",
      "category": "security",
      "ecosystem": "Microsoft",
      "role": "Runtime safeguards",
      "summary": "Classify harmful content and detect suspicious instructions with Prompt Shields.",
      "fit": "An Azure assistant reading untrusted prompts or third-party documents.",
      "strength": "Provides a separate control before invoking sensitive tools.",
      "tradeoff": "Measure false positives and keep tool authorization in the application and service.",
      "docs": "https://learn.microsoft.com/en-us/azure/ai-services/content-safety/overview",
      "aliases": "Prompt Shields"
    },
    {
      "id": "guardrails",
      "name": "Amazon Bedrock Guardrails",
      "category": "security",
      "ecosystem": "AWS",
      "role": "Runtime safeguards",
      "summary": "Apply configured checks to permitted model inputs and outputs.",
      "fit": "An AWS security team screening model traffic and supported MCP or A2A endpoints at the application edge.",
      "strength": "Runs checks in Bedrock, through standalone APIs, or at supported endpoints protected by AWS WAF.",
      "tradeoff": "AWS WAF integration has separate charges and regional limits, and content checks do not replace tool authorization.",
      "docs": "https://docs.aws.amazon.com/bedrock/latest/userguide/guardrails.html",
      "aliases": ""
    },
    {
      "id": "model-armor",
      "name": "Model Armor",
      "category": "security",
      "ecosystem": "Google Cloud",
      "role": "Runtime safeguards",
      "summary": "Inspect model traffic for undesirable content and risky instructions.",
      "fit": "A Google Cloud platform team enforcing controls before and after generation.",
      "strength": "Reusable screening policies can inspect images embedded in supported Office and PDF documents.",
      "tradeoff": "Move templates pinned to retiring v1 or v2 filters to v3 or Stable before December 17, 2026.",
      "docs": "https://docs.cloud.google.com/model-armor/overview",
      "aliases": ""
    },
    {
      "id": "key-vault",
      "name": "Azure Key Vault",
      "category": "security",
      "ecosystem": "Microsoft",
      "role": "Secrets & key management",
      "summary": "Store secrets, encryption keys and certificates with controlled access.",
      "fit": "An Azure agent calling a legacy API that requires a credential.",
      "strength": "Centralizes secret access and rotation practices.",
      "tradeoff": "Move control-plane clients to API 2026-02-01 or later before older versions retire on February 27, 2027.",
      "docs": "https://learn.microsoft.com/en-us/azure/key-vault/general/overview",
      "aliases": ""
    },
    {
      "id": "private-link",
      "name": "Azure Private Link",
      "category": "security",
      "ecosystem": "Microsoft",
      "role": "Private connectivity",
      "summary": "Access supported managed services through private endpoints.",
      "fit": "A regulated Azure workload connecting privately to its data and AI services.",
      "strength": "Keeps service access on a private connection path.",
      "tradeoff": "Plan DNS, outbound traffic and feature support for the exact service.",
      "docs": "https://learn.microsoft.com/en-us/azure/private-link/private-link-overview",
      "aliases": "private endpoints"
    },
    {
      "id": "foundry-gov",
      "name": "Microsoft Foundry governance",
      "category": "governance",
      "ecosystem": "Microsoft",
      "role": "AI platform governance",
      "summary": "Manage Foundry AI assets, policies, safety controls and cost visibility.",
      "fit": "An Azure platform team supervising Foundry model and agent deployments.",
      "strength": "Provides AI-specific management within the platform.",
      "tradeoff": "Fleet, Operations and new cost controls announced at Ignite were in public preview.",
      "docs": "https://learn.microsoft.com/en-us/azure/foundry/control-plane/overview",
      "aliases": "Foundry Control Plane"
    },
    {
      "id": "agent365",
      "name": "Microsoft Agent 365",
      "category": "governance",
      "ecosystem": "Microsoft",
      "role": "Enterprise agent governance",
      "summary": "Discover and manage supported agents across the organization.",
      "fit": "A global platform owner tracking agents, owners and lifecycle across teams.",
      "strength": "Enterprise inventory with governance, security and observability integrations.",
      "tradeoff": "Validate licensing and connected platform coverage before committing.",
      "docs": "https://learn.microsoft.com/en-us/microsoft-agent-365/overview",
      "aliases": "Agent 365"
    },
    {
      "id": "purview",
      "name": "Microsoft Purview",
      "category": "governance",
      "ecosystem": "Microsoft",
      "role": "Data governance",
      "summary": "Discover, classify and govern data and compliance across supported workloads.",
      "fit": "A regulated organization tracing sensitive content and governing its use in AI.",
      "strength": "Builds on information protection, data catalog and compliance workflows.",
      "tradeoff": "Confirm enforcement for the specific data source, workload and connector.",
      "docs": "https://learn.microsoft.com/en-us/purview/purview",
      "aliases": ""
    },
    {
      "id": "azure-policy",
      "name": "Azure Policy",
      "category": "governance",
      "ecosystem": "Microsoft",
      "role": "Infrastructure policy",
      "summary": "Audit or enforce Azure resource configuration using policy definitions.",
      "fit": "An enterprise landing zone enforcing regions, private networking or resource settings.",
      "strength": "Applies resource guardrails consistently across subscriptions.",
      "tradeoff": "Application-level quality, model behavior and data access require additional controls.",
      "docs": "https://learn.microsoft.com/en-us/azure/governance/policy/overview",
      "aliases": ""
    },
    {
      "id": "unity",
      "name": "Unity Catalog",
      "category": "governance",
      "ecosystem": "Independent",
      "role": "Data governance",
      "summary": "Govern access to data, models, functions, and registered MCP servers alongside audit and lineage for supported assets.",
      "fit": "A Databricks platform team governing shared datasets, models, and registered tools used by agents.",
      "strength": "Uses the same privilege model for registered MCP servers and models as for tables and volumes.",
      "tradeoff": "Check asset types, lineage granularity and cross-platform coverage.",
      "docs": "https://docs.databricks.com/aws/en/data-governance/unity-catalog/",
      "aliases": ""
    },
    {
      "id": "nist",
      "name": "NIST AI Risk Management Framework",
      "category": "governance",
      "ecosystem": "Independent",
      "role": "Risk framework",
      "summary": "Structure an AI risk program around Govern, Map, Measure and Manage.",
      "fit": "A cross-cloud architecture review defining ownership, evidence and risk thresholds.",
      "strength": "Gives teams a vendor-neutral vocabulary for documenting risk decisions.",
      "tradeoff": "Teams must translate the framework into concrete controls and evidence.",
      "docs": "https://www.nist.gov/itl/ai-risk-management-framework",
      "aliases": "AI RMF"
    },
    {
      "id": "foundry-agent",
      "name": "Foundry Agent Service",
      "category": "cloud",
      "ecosystem": "Microsoft",
      "role": "Managed agent runtime",
      "summary": "Run agent sessions, tools and hosted agents in Microsoft Foundry.",
      "fit": "An Azure team choosing managed sessions and tool hosting over operating its own runtime.",
      "strength": "Integrated agent deployment, identity options and tracing.",
      "tradeoff": "Classic agents retire March 31, 2027; migrate to the current Foundry Agent Service.",
      "docs": "https://learn.microsoft.com/en-us/azure/foundry/agents/overview",
      "aliases": "Microsoft Foundry Agent Service"
    },
    {
      "id": "agentcore",
      "name": "Amazon Bedrock AgentCore Runtime",
      "category": "cloud",
      "ecosystem": "AWS",
      "role": "Managed agent runtime",
      "summary": "Host agent workloads in serverless microVMs or on managed EC2 instances in your AWS account.",
      "fit": "An AWS team choosing between isolated microVM sessions and GPU-backed or long-running agents.",
      "strength": "Runtime instances support specialized EC2 hardware and agent sessions of up to 14 days.",
      "tradeoff": "Check regional capacity and session limits; runtime instances incur EC2 and management charges.",
      "docs": "https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/agents-tools-runtime.html",
      "aliases": "Bedrock AgentCore"
    },
    {
      "id": "agent-runtime",
      "name": "Agent Runtime on Gemini Enterprise Agent Platform",
      "category": "cloud",
      "ecosystem": "Google Cloud",
      "role": "Managed agent runtime",
      "summary": "Deploy ADK and supported custom agents to a managed Google Cloud runtime.",
      "fit": "A Google Cloud team that wants managed serving for an ADK application.",
      "strength": "Integrates with platform sessions, identity and observability.",
      "tradeoff": "Check deployment and session behavior before assuming portability from local runs.",
      "docs": "https://docs.cloud.google.com/gemini-enterprise-agent-platform/build/runtime/quickstart-adk",
      "aliases": "Vertex AI Agent Engine, Agent Platform Agent Runtime"
    },
    {
      "id": "aca",
      "name": "Azure Container Apps",
      "category": "cloud",
      "ecosystem": "Microsoft",
      "role": "Managed container hosting",
      "summary": "Host containerized APIs, workers and jobs, with hardware-isolated sandboxes for untrusted code.",
      "fit": "An Azure team hosting an agent API that needs separate, isolated execution of untrusted code.",
      "strength": "Keep app revisions and jobs in one service while giving sandbox workloads their own egress policies.",
      "tradeoff": "Measure cold starts, confirm workload profile limits and budget separately for retained sandbox storage.",
      "docs": "https://learn.microsoft.com/en-us/azure/container-apps/overview",
      "aliases": ""
    },
    {
      "id": "fargate",
      "name": "Amazon ECS on AWS Fargate",
      "category": "cloud",
      "ecosystem": "AWS",
      "role": "Managed container hosting",
      "summary": "Run container tasks and services without managing EC2 instances.",
      "fit": "An AWS team deploying an API and background workers into its VPC.",
      "strength": "ECS task definitions integrate with AWS identity, networking and logging.",
      "tradeoff": "Model task sizing and always-on costs and plan deployment health checks.",
      "docs": "https://docs.aws.amazon.com/AmazonECS/latest/developerguide/AWS_Fargate.html",
      "aliases": ""
    },
    {
      "id": "cloud-run",
      "name": "Cloud Run",
      "category": "cloud",
      "ecosystem": "Google Cloud",
      "role": "Managed container hosting",
      "summary": "Run containerized services and jobs on managed Google Cloud infrastructure.",
      "fit": "A stateless API or event-driven ingestion worker that benefits from managed scaling.",
      "strength": "Simple container deployment with separate services and run-to-completion jobs.",
      "tradeoff": "Design for ephemeral instances and measure latency under scaling.",
      "docs": "https://docs.cloud.google.com/run/docs/overview/what-is-cloud-run",
      "aliases": ""
    },
    {
      "id": "durable",
      "name": "Durable Functions",
      "category": "workflow-runtimes",
      "ecosystem": "Microsoft",
      "role": "Durable workflow runtime",
      "summary": "Run stateful workflows with retries, timers and human approval waits.",
      "fit": "A helpdesk workflow waiting for approval before calling a ticket write API.",
      "strength": "Orchestrations resume after interruptions, and Durable Task Scheduler supports private endpoints.",
      "tradeoff": "Orchestrator replay requires deterministic code and idempotent side effects.",
      "docs": "https://learn.microsoft.com/en-us/azure/durable-task/durable-functions/durable-functions-overview",
      "aliases": "Durable Task Scheduler"
    },
    {
      "id": "step-functions",
      "name": "AWS Step Functions",
      "category": "workflow-runtimes",
      "ecosystem": "AWS",
      "role": "Durable workflow runtime",
      "summary": "Coordinate AWS steps with managed state machines.",
      "fit": "An AWS ingestion or approval flow with well-defined states and retries.",
      "strength": "Visual execution history and direct service integrations, including Lambda MicroVMs for tasks that need isolation.",
      "tradeoff": "Choose the workflow type by duration, semantics and cost before implementation.",
      "docs": "https://docs.aws.amazon.com/step-functions/latest/dg/welcome.html",
      "aliases": ""
    },
    {
      "id": "workflows",
      "name": "Google Cloud Workflows",
      "category": "workflow-runtimes",
      "ecosystem": "Google Cloud",
      "role": "Durable workflow runtime",
      "summary": "Coordinate service calls and APIs with managed workflows.",
      "fit": "A Google Cloud pipeline sequencing data preparation and asynchronous service calls.",
      "strength": "Managed state and retry handling across HTTP and Google service calls.",
      "tradeoff": "Move large processing steps into services and check execution limits.",
      "docs": "https://docs.cloud.google.com/workflows/docs/overview",
      "aliases": ""
    },
    {
      "id": "fabric",
      "name": "Microsoft Fabric",
      "category": "cloud",
      "ecosystem": "Microsoft",
      "role": "Data & analytics platform",
      "summary": "Unify data engineering, warehousing, data science and Power BI in one SaaS platform.",
      "fit": "A team grounding business answers in governed measures and shared analytical data.",
      "strength": "OneLake and semantic models give data and AI teams an analytics foundation.",
      "tradeoff": "Evaluate capacity sizing, existing data estates and tenant requirements.",
      "docs": "https://learn.microsoft.com/en-us/fabric/fundamentals/microsoft-fabric-overview",
      "aliases": "OneLake, Fabric Lakehouse, Power BI, Fabric IQ"
    },
    {
      "id": "azureml",
      "name": "Azure Machine Learning",
      "category": "cloud",
      "ecosystem": "Microsoft",
      "role": "Custom ML platform",
      "summary": "Train, register and deploy custom predictive and ML models.",
      "fit": "An Azure forecasting or classification workload using managed training and endpoints.",
      "strength": "Supports reproducible ML workflows and managed online and batch endpoints.",
      "tradeoff": "Plan compute, experiment governance and lifecycle ownership.",
      "docs": "https://learn.microsoft.com/en-us/azure/machine-learning/overview-what-is-azure-machine-learning",
      "aliases": ""
    },
    {
      "id": "sagemaker",
      "name": "Amazon SageMaker AI",
      "category": "cloud",
      "ecosystem": "AWS",
      "role": "Custom ML platform",
      "summary": "Build, train and deploy custom models on AWS.",
      "fit": "An AWS team that needs control over training or custom inference.",
      "strength": "Managed training and serving include HyperPod inference across multiple GPU nodes with NVIDIA Dynamo.",
      "tradeoff": "Requires more model and infrastructure choices than a managed foundation model API.",
      "docs": "https://docs.aws.amazon.com/sagemaker/latest/dg/whatis.html",
      "aliases": "Amazon SageMaker"
    },
    {
      "id": "amazon-textract",
      "name": "Amazon Textract",
      "category": "document-processing",
      "ecosystem": "AWS",
      "role": "Document parsing",
      "summary": "Extract printed text, handwriting, tables and form fields from document images and PDFs.",
      "fit": "Use for an AWS accounts payable team processing scanned invoices and receipts already stored in S3.",
      "strength": "The expense API returns normalized invoice fields and line items without per-vendor templates.",
      "tradeoff": "Multipage PDF and TIFF analysis in Textract Core runs asynchronously and requires input files in Amazon S3.",
      "docs": "https://docs.aws.amazon.com/textract/",
      "aliases": ""
    },
    {
      "id": "google-document-ai",
      "name": "Document AI",
      "category": "document-processing",
      "ecosystem": "Google Cloud",
      "role": "Document parsing",
      "summary": "Use managed processors to digitize, classify, split and extract structured data from documents.",
      "fit": "Use for a Google Cloud ingestion team preparing scanned forms and structured documents for search.",
      "strength": "Layout Parser creates retrieval chunks that retain context from headings and other layout elements.",
      "tradeoff": "The published SLA covers online and batch prediction only through multi-region endpoints.",
      "docs": "https://docs.cloud.google.com/document-ai/docs",
      "aliases": "Google Cloud Document AI, DocAI"
    },
    {
      "id": "temporal",
      "name": "Temporal",
      "category": "workflow-runtimes",
      "ecosystem": "Independent",
      "role": "Durable workflow runtime",
      "summary": "Run code-defined workflows that persist execution state and resume after worker failures.",
      "fit": "Use for a platform team running long-lived provisioning or approval workflows on its own infrastructure.",
      "strength": "Workflow history lets execution resume after a restart without rerunning completed activities.",
      "tradeoff": "Self-hosting leaves database availability, cluster security and upgrades to the platform team.",
      "docs": "https://docs.temporal.io/self-hosted-guide",
      "aliases": ""
    },
    {
      "id": "apigee-x",
      "name": "Apigee X",
      "category": "mcp",
      "ecosystem": "Google Cloud",
      "role": "Managed AI gateway",
      "summary": "Expose selected API operations as MCP tools through Google Cloud’s managed Apigee gateway.",
      "fit": "A Google Cloud API platform team exposing existing partner or internal APIs to approved agents.",
      "strength": "Reuse Apigee API products to govern tool access without operating separate MCP servers.",
      "tradeoff": "The managed service limits each Apigee organization to 1,000 MCP tools.",
      "docs": "https://docs.cloud.google.com/apigee/docs/api-platform/apigee-mcp/apigee-mcp-overview",
      "aliases": "Apigee, Google Cloud Apigee"
    },
    {
      "id": "agentgateway",
      "name": "agentgateway",
      "category": "mcp",
      "ecosystem": "Independent",
      "role": "Self-managed AI gateway",
      "summary": "Route and govern model, MCP and A2A traffic through a self-managed proxy.",
      "fit": "A Kubernetes platform team that needs to keep model and agent traffic on infrastructure it controls.",
      "strength": "Apply shared traffic policies and export OpenTelemetry data across model, tool and agent calls.",
      "tradeoff": "The platform team owns gateway upgrades, availability and policy testing.",
      "docs": "https://agentgateway.dev/docs/",
      "aliases": ""
    },
    {
      "id": "mastra",
      "name": "Mastra",
      "category": "agents",
      "ecosystem": "Independent",
      "role": "Code-first orchestration",
      "summary": "Build TypeScript agents and workflows with tools, memory and model-provider integrations.",
      "fit": "A Node.js product team adding an agent to an existing application without deploying a separate service.",
      "strength": "Server adapters expose agent and workflow endpoints on the Express or Hono server the team already runs.",
      "tradeoff": "When self-hosting, the application team owns endpoint access, persistent storage and recovery.",
      "docs": "https://mastra.ai/docs",
      "aliases": ""
    },
    {
      "id": "amazon-opensearch",
      "name": "Amazon OpenSearch Service",
      "category": "rag",
      "ecosystem": "AWS",
      "role": "Hybrid search",
      "summary": "Managed OpenSearch for keyword, vector and hybrid retrieval.",
      "fit": "An AWS search team adding semantic retrieval to a catalog that still needs exact term matching and filters.",
      "strength": "Run lexical and vector retrieval in one service with AWS identity and private networking.",
      "tradeoff": "Benchmark shard sizing and ranking on managed domains, or test capacity costs on serverless collections.",
      "docs": "https://docs.aws.amazon.com/opensearch-service/latest/developerguide/what-is.html",
      "aliases": "Amazon Elasticsearch Service, Amazon OpenSearch Serverless"
    },
    {
      "id": "cloudwatch",
      "name": "Amazon CloudWatch",
      "category": "observe",
      "ecosystem": "AWS",
      "role": "Application observability",
      "summary": "Monitor AWS applications with metrics, logs, traces and alarms.",
      "fit": "An AWS operations team investigating a Bedrock agent incident alongside the services it calls.",
      "strength": "Inspect Bedrock and AgentCore telemetry alongside AWS application dashboards and alarms.",
      "tradeoff": "Set sampling, retention and metric cardinality limits to control telemetry costs.",
      "docs": "https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/WhatIsCloudWatch.html",
      "aliases": "CloudWatch"
    },
    {
      "id": "cloud-trace",
      "name": "Cloud Trace",
      "category": "observe",
      "ecosystem": "Google Cloud",
      "role": "Application observability",
      "summary": "Collect distributed traces and identify slow requests and dependencies in Google Cloud.",
      "fit": "A Cloud Run team tracing slow AI requests across model calls and downstream services.",
      "strength": "Join trace spans and Cloud Logging records with SQL to investigate slow or failed requests.",
      "tradeoff": "Instrument model and tool calls explicitly when automatic tracing captures only request latency.",
      "docs": "https://docs.cloud.google.com/trace/docs",
      "aliases": "Google Cloud Trace"
    },
    {
      "id": "nvidia-dynamo",
      "name": "NVIDIA Dynamo",
      "category": "models",
      "ecosystem": "Independent",
      "role": "Distributed inference orchestration",
      "summary": "Orchestrate distributed inference across GPU workers running engines such as vLLM or TensorRT-LLM.",
      "fit": "A platform team serving high-volume open-weight models across multiple GPU pools.",
      "strength": "Route requests to reuse cached work and scale prompt processing separately from token generation.",
      "tradeoff": "You operate the GPU fleet and tune routing, cache transfer and worker scaling for real traffic.",
      "docs": "https://docs.nvidia.com/dynamo/latest/",
      "aliases": "Dynamo"
    },
    {
      "id": "open-policy-agent",
      "name": "Open Policy Agent",
      "category": "security",
      "ecosystem": "Independent",
      "role": "Authorization policy engine",
      "summary": "Evaluate declarative Rego policies and return authorization decisions to applications and gateways.",
      "fit": "A platform security team applying the same authorization rules to agent tool calls across clouds.",
      "strength": "Reuses policy logic across gateways and services without tying decisions to one cloud.",
      "tradeoff": "Teams must distribute policy updates and enforce decisions in each gateway or service.",
      "docs": "https://www.openpolicyagent.org/docs",
      "aliases": "OPA"
    },
    {
      "id": "azure-logic-apps",
      "name": "Azure Logic Apps",
      "category": "workflow-runtimes",
      "ecosystem": "Microsoft",
      "role": "Low-code orchestration",
      "summary": "Build and run visual workflows that connect cloud apps, APIs and on-premises systems.",
      "fit": "An integration team routing extracted invoice fields through approval and into an on-premises ERP.",
      "strength": "Prebuilt connectors reduce the integration code needed to connect business applications.",
      "tradeoff": "Standard stateful workflows require a storage account for workflow state.",
      "docs": "https://learn.microsoft.com/en-us/azure/logic-apps/",
      "aliases": ""
    },
    {
      "id": "argo-workflows",
      "name": "Argo Workflows",
      "category": "workflow-runtimes",
      "ecosystem": "Independent",
      "role": "Batch workflow orchestration",
      "summary": "Run parallel container jobs on Kubernetes as declarative steps or dependency graphs.",
      "fit": "An ML platform team running parallel preprocessing and evaluation jobs on Kubernetes.",
      "strength": "Workflow steps run as containers and can use Kubernetes scheduling controls for their compute needs.",
      "tradeoff": "The platform team operates the workflow controller, cluster permissions and artifact storage.",
      "docs": "https://argo-workflows.readthedocs.io/en/latest/",
      "aliases": ""
    },
    {
      "id": "apache-airflow",
      "name": "Apache Airflow",
      "category": "workflow-runtimes",
      "ecosystem": "Independent",
      "role": "Batch workflow orchestration",
      "summary": "Schedule and monitor batch workflows defined as dependency graphs in Python.",
      "fit": "A data platform team scheduling feature preparation and batch scoring across storage and compute services.",
      "strength": "Task-level retries and scheduler-managed backfills make it easier to recover failed or missed batch runs.",
      "tradeoff": "Self-hosting requires operating the scheduler, task execution infrastructure and metadata database.",
      "docs": "https://airflow.apache.org/docs/apache-airflow/stable/",
      "aliases": "Airflow"
    },
    {
      "id": "apache-tika",
      "name": "Apache Tika",
      "category": "document-processing",
      "ecosystem": "Independent",
      "role": "Document parsing",
      "summary": "Detect file types and extract text and metadata through a common parsing toolkit.",
      "fit": "An e-discovery team indexing mixed office files, email attachments and archives on its own infrastructure.",
      "strength": "A common parser interface handles many file types without separate ingestion code for each format.",
      "tradeoff": "Tika Server has no built-in caller authentication, so deploy it behind your own access controls.",
      "docs": "https://tika.apache.org/docs/4.2.x/index.html",
      "aliases": "Tika"
    }
  ],
  "cloudMap": [
    [
      "Model access",
      "foundry",
      "bedrock",
      "gemini-platform"
    ],
    [
      "Code-first agents",
      "maf",
      "strands",
      "adk"
    ],
    [
      "Managed agent runtime",
      "foundry-agent",
      "agentcore",
      "agent-runtime"
    ],
    [
      "Managed knowledge",
      "foundry-iq",
      "bedrock-kb",
      "rag-engine"
    ],
    [
      "Vector & hybrid infrastructure",
      "foundry-iq",
      "Amazon OpenSearch Service",
      "agent-vector"
    ],
    [
      "Container hosting",
      "aca",
      "fargate",
      "cloud-run"
    ],
    [
      "Kubernetes",
      "Azure Kubernetes Service (AKS)",
      "Amazon EKS",
      "Google Kubernetes Engine (GKE)"
    ],
    [
      "Durable workflows",
      "durable",
      "step-functions",
      "workflows"
    ],
    [
      "Queue & event delivery",
      "Azure Service Bus / Event Grid",
      "Amazon SQS / EventBridge",
      "Cloud Tasks / Pub/Sub"
    ],
    [
      "Identity & secrets",
      "entra",
      "AWS IAM / Secrets Manager",
      "Cloud IAM / Secret Manager"
    ],
    [
      "Private service access",
      "private-link",
      "AWS PrivateLink",
      "Private Service Connect"
    ],
    [
      "Application telemetry",
      "app-insights",
      "Amazon CloudWatch",
      "Cloud Monitoring / Cloud Trace"
    ],
    [
      "Custom training",
      "azureml",
      "sagemaker",
      "Gemini Enterprise Agent Platform Managed Training"
    ],
    [
      "Analytics & governed data",
      "fabric",
      "Amazon Redshift / AWS Glue",
      "BigQuery / Looker"
    ]
  ],
  "namingNotes": [
    [
      "Azure AI Studio / Azure AI Foundry",
      "Microsoft Foundry",
      "https://learn.microsoft.com/en-us/azure/foundry/how-to/navigate-from-classic"
    ],
    [
      "Azure AI Search / Azure Cognitive Search",
      "Foundry IQ (Azure AI Search)",
      "https://learn.microsoft.com/en-us/azure/search/search-faq-frequently-asked-questions"
    ],
    [
      "Foundry Control Plane",
      "Microsoft Foundry governance",
      "https://learn.microsoft.com/en-us/azure/foundry/control-plane/overview"
    ],
    [
      "AI Gateway tier of API Management",
      "Azure AI Gateway",
      "https://azure.microsoft.com/en-us/updates?id=580080"
    ],
    [
      "Semantic Kernel / AutoGen",
      "Microsoft Agent Framework (successor)",
      "https://learn.microsoft.com/en-us/agent-framework/overview/"
    ],
    [
      "Azure Cosmos DB for MongoDB (vCore)",
      "Azure DocumentDB",
      "https://learn.microsoft.com/en-us/azure/documentdb/overview"
    ],
    [
      "Azure Cache for Redis",
      "Azure Managed Redis (migration target)",
      "https://learn.microsoft.com/en-us/azure/azure-cache-for-redis/cache-migration-guide"
    ],
    [
      "Databricks Vector Search",
      "Databricks AI Search",
      "https://learn.microsoft.com/en-us/azure/databricks/resources/product-name-changes"
    ],
    [
      "Vertex AI Platform / Vertex AI Agent Engine",
      "Gemini Enterprise Agent Platform / Agent Runtime",
      "https://docs.cloud.google.com/gemini-enterprise-agent-platform/vertex-ai-name-changes"
    ],
    [
      "OpenAI Assistants API",
      "Responses API (migration path)",
      "https://developers.openai.com/api/docs/assistants/migration"
    ],
    [
      "OpenAI Evals",
      "Promptfoo (migration path)",
      "https://developers.openai.com/api/docs/deprecations"
    ]
  ],
  "reviewEvidence": {
    "amazon-textract": {
      "date": "2019-05-29",
      "source": "https://docs.aws.amazon.com/textract/latest/dg/document-history.html"
    },
    "google-document-ai": {
      "date": "2026-12-01",
      "source": "https://docs.cloud.google.com/document-ai/docs/release-notes"
    },
    "section:document-processing": {
      "appliedOn": "2026-12-03",
      "source": "https://learn.microsoft.com/en-us/power-platform/architecture/reference-architectures/secure-document-automation"
    },
    "temporal": {
      "date": "2020-09-29",
      "source": "https://temporal.io/blog/temporal-v1-announcement"
    },
    "section:workflow-runtimes": {
      "appliedOn": "2026-12-03",
      "source": "https://learn.microsoft.com/en-us/azure/durable-task/sdks/durable-agents-patterns"
    },
    "maf": {
      "date": "2026-12-01",
      "source": "https://devblogs.microsoft.com/agent-framework/engineering-durable-ai-agents-for-production-design-decisions-behind-ga"
    },
    "agentcore-gateway": {
      "date": "2026-10-22",
      "source": "https://aws.amazon.com/about-aws/whats-new/2026/10/agentcore-gateway-invokemodel-fallback"
    },
    "copilot-studio": {
      "date": "2026-11-18",
      "source": "https://www.microsoft.com/en-us/copilot/blog/copilot-studio/build-and-manage-business-processes-with-microsoft-copilot-studio"
    },
    "mcp-inspector": {
      "date": "2026-11-12",
      "source": "https://github.com/modelcontextprotocol/inspector/releases/tag/2.15.0"
    },
    "apigee-x": {
      "date": "2026-03-31",
      "source": "https://docs.cloud.google.com/apigee/docs/release-notes"
    },
    "agentgateway": {
      "date": "2026-03-16",
      "source": "https://agentgateway.dev/blog/2026-03-12-agentgateway-v1.0"
    },
    "mastra": {
      "date": "2026-01-20",
      "source": "https://mastra.ai/blog/announcing-mastra-1"
    },
    "horizondb": {
      "date": "2026-11-17",
      "source": "https://techcommunity.microsoft.com/blog/AzureSQLBlog/whats-new-in-databases-at-microsoft-ignite-2026-ai-ready-data-for-apps-and-agent/4570764"
    },
    "chroma": {
      "date": "2026-10-23",
      "source": "https://www.trychroma.com/cloud-wind-down"
    },
    "weaviate": {
      "date": "2026-10-26",
      "source": "https://weaviate.io/blog/graphql-api-deprecation"
    },
    "foundry-iq": {
      "date": "2026-11-17",
      "source": "https://learn.microsoft.com/en-us/azure/search/search-what-is-azure-search"
    },
    "pinecone": {
      "date": "2026-10-15",
      "source": "https://docs.pinecone.io/release-notes/2026"
    },
    "cosmos": {
      "date": "2026-11-17",
      "source": "https://devblogs.microsoft.com/cosmosdb/improve-search-relevance-with-semantic-reranking-and-bm25-score-projection-in-azure-cosmos-db"
    },
    "bedrock-kb": {
      "date": "2026-11-12",
      "source": "https://aws.amazon.com/blogs/machine-learning/migrate-to-amazon-bedrock-managed-knowledge-base-with-your-coding-agent"
    },
    "amazon-opensearch": {
      "date": "2023-11-29",
      "source": "https://docs.aws.amazon.com/opensearch-service/latest/developerguide/release-notes.html"
    },
    "langfuse": {
      "date": "2026-08-17",
      "source": "https://langfuse.com/changelog/2026-08-17-langfuse-v4"
    },
    "app-insights": {
      "date": "2026-11-26",
      "source": "https://learn.microsoft.com/en-us/azure/foundry/observability/how-to/trace-ingestion-entra-authentication"
    },
    "foundry-eval": {
      "date": "2026-11-18",
      "source": "https://learn.microsoft.com/en-us/azure/foundry/foundry-models/whats-new-model-router"
    },
    "otel": {
      "date": "2026-10-27",
      "source": "https://opentelemetry.io/blog/2026/ottl-v1"
    },
    "mlflow": {
      "date": "2026-10-06",
      "source": "https://mlflow.org/releases/3.17.0"
    },
    "cloudwatch": {
      "date": "2024-06-10",
      "source": "https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/DocumentHistory.html"
    },
    "cloud-trace": {
      "date": "2026-11-23",
      "source": "https://docs.cloud.google.com/trace/docs/release-notes"
    },
    "openai-managed": {
      "date": "2026-09-10",
      "source": "https://developers.openai.com/api/docs/changelog"
    },
    "claude-managed": {
      "date": "2026-09-28",
      "source": "https://claude.com/resources/articles/giving-companies-more-control-over-their-ai-agents-with-nvidia?selectaccount=true"
    },
    "foundry-agent": {
      "date": "2026-09-11",
      "source": "https://learn.microsoft.com/en-us/azure/foundry-classic/agents/whats-new"
    },
    "agentcore": {
      "date": "2026-11-16",
      "source": "https://aws.amazon.com/about-aws/whats-new/2026/11/agentcore-aws-regions"
    },
    "aca": {
      "date": "2026-09-23",
      "source": "https://techcommunity.microsoft.com/blog/appsonazureblog/azure-container-apps-sandboxes-now-generally-available/4559125"
    },
    "claude": {
      "date": "2026-10-22",
      "source": "https://platform.claude.com/docs/en/release-notes/overview"
    },
    "sagemaker": {
      "date": "2026-11-17",
      "source": "https://aws.amazon.com/about-aws/whats-new/2026/11/sagemaker-hyperpod-nvidia-dynamo"
    },
    "nvidia-dynamo": {
      "date": "2026-03-12",
      "source": "https://docs.nvidia.com/dynamo/latest/reference/releases/v1-0-0"
    },
    "key-vault": {
      "date": "2026-11-14",
      "source": "https://learn.microsoft.com/en-us/azure/key-vault/general/migrate-api-version"
    },
    "model-armor": {
      "date": "2026-12-02",
      "source": "https://docs.cloud.google.com/model-armor/release-notes"
    },
    "guardrails": {
      "date": "2026-11-23",
      "source": "https://aws.amazon.com/about-aws/whats-new/2026/11/waf-ai-endpoint-discovery-protection"
    },
    "unity": {
      "date": "2026-11-30",
      "source": "https://docs.databricks.com/aws/en/ai-gateway/ai-governance"
    },
    "open-policy-agent": {
      "date": "2024-12-20",
      "source": "https://www.openpolicyagent.org/blog/announcing-opa-1-0-a-new-standard-for-policy-as-code-a6d8427ee828"
    },
    "durable": {
      "date": "2026-11-17",
      "source": "https://techcommunity.microsoft.com/blog/appsonazureblog/whats-new-in-azure-functions-durable-task-scheduler-durable-agents-disaster-reco/4573351"
    },
    "step-functions": {
      "date": "2026-09-15",
      "source": "https://aws.amazon.com/about-aws/whats-new/2026/06/aws-step-functions-integrations"
    },
    "docling": {
      "date": "2026-09-04",
      "source": "https://github.com/docling-project/docling/releases/tag/v2.126.0"
    },
    "azure-logic-apps": {
      "date": "2026-11-20",
      "source": "https://learn.microsoft.com/en-us/azure/azure-government/documentation-government-product-roadmap"
    },
    "argo-workflows": {
      "date": "2026-08-11",
      "source": "https://argo-workflows.readthedocs.io/en/release-4.1/new-features"
    },
    "apache-airflow": {
      "date": "2025-04-22",
      "source": "https://airflow.apache.org/docs/apache-airflow/3.0.0/release_notes.html"
    },
    "apache-tika": {
      "date": "2026-10-28",
      "source": "https://tika.apache.org"
    }
  }
};
export const { updatedOn, categories, tools, cloudMap, namingNotes } = catalog;
export const categoriesById = Object.fromEntries(categories.map(category => [category.id, category]));
export const sectionGlyphs = {"agent":"⌘","database":"▤","layers":"◫","check":"✓","activity":"≋","model":"✳","link":"↔","shield":"◇","policy":"▧","cloud":"☁","blueprint":"⊞","gateway":"⇄","chip":"▣","document":"◧","flow":"⇉","memory":"◎","gauge":"◔","spark":"✦"};
