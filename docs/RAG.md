# RAG Approach

## Knowledge Sources

- Static supplement knowledge: ingredients, categories, contraindications, common interaction warnings, product facts, dosage policy boundaries.
- Dynamic content: articles, studies, blog posts, FAQ, company news, product updates.
- Safety content: medical disclaimers, red-flag symptoms, pregnancy and chronic-condition guidance, medication caution rules.
- User context: profile, goals, diary summaries, lab summaries, recommendation history, and purchases, only when privacy policy allows it.

## Indexes

1. `product_knowledge_index`
   - Product facts, ingredients, composition, tags, suitability, contraindications.
2. `articles_index`
   - Editorial content, wellness articles, recipes, training plans, sleep advice, FAQ.
3. `medical_safety_index`
   - Safety rules, red flags, contraindication guidance, escalation language, restricted claims.
4. `user_context_index`
   - Optional and privacy-dependent. Stores summarized, minimized user context rather than raw health records.

## Ingestion Pipeline

1. Upload or sync documents from CMS, PIM, admin panel, PDFs, product sheets, and article sources.
2. Normalize document type and metadata:
   - source
   - author or reviewer
   - reviewed_at
   - expires_at
   - product ids
   - ingredient ids
   - claim type
   - medical sensitivity
3. Chunk content with structure-aware chunking.
4. Generate embeddings.
5. Store vectors with metadata in the correct index.
6. Run quality checks for duplicate chunks, stale sources, missing review date, unsupported medical claims.
7. Support vector search plus metadata filters.
8. Rerank retrieved chunks by relevance, freshness, safety priority, and source authority.
9. Return citations to the AI agent.
10. Monitor source staleness and queue re-review.

## Agent Retrieval Policy

- Product facts come from `product_knowledge_index`.
- Editorial advice comes from `articles_index`.
- Medical limits and refusal/escalation rules come from `medical_safety_index`.
- Personalization comes from API context first, and optional `user_context_index` only when privacy rules allow it.
- The agent must distinguish product facts, marketing copy, medical safety limits, user data, and educational articles.

## Safety Controls

- Never diagnose.
- Never claim a supplement treats or cures disease.
- Never recommend iron, high-dose vitamin D, iodine, sedatives, or sensitive products without caution when relevant.
- Escalate severe symptoms to medical care.
- Add disclaimers for lab, supplement, pregnancy, chronic disease, medication, and symptom topics.
- Cite sources for product facts and article-based claims.
- Apply redaction before LLM calls and avoid sending raw uploaded files unless required.

## Example Context Packet

```json
{
  "user": {
    "goal": "Энергия",
    "activityLevel": "Умеренная",
    "symptoms": ["Усталость", "Стресс"]
  },
  "dailySummary": {
    "proteinRatio": 0.62,
    "waterRatio": 0.48
  },
  "labs": [
    {
      "name": "Витамин D",
      "status": "low"
    }
  ],
  "retrievedSources": [
    {
      "index": "product_knowledge_index",
      "sourceId": "vitd-softdrops"
    },
    {
      "index": "medical_safety_index",
      "sourceId": "supplement_disclaimer_v1"
    }
  ]
}
```
