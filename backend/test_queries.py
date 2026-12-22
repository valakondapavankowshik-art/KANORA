import asyncio
import json
from pathlib import Path
from rag_engine import DATA_DIR, KanoraRAGEngine


async def main():
    rag = KanoraRAGEngine()
    print(f"Indexed {rag.stats()['pages']} pages, {rag.stats()['chunks']} chunks, vocab={rag.stats()['vocab_size']}")
    queries = json.loads((DATA_DIR / "hackathon_test_queries.json").read_text(encoding="utf-8"))

    passed = 0
    print("\n=== OFFICIAL 10 FACULTY TEST QUERIES ===")
    for q in queries:
        res = await rag.answer(q["query"], language="en", top_k=6)
        cited = sorted({c["page_number"] for c in res["citations"]})
        exp = set(q["expected_pages"])
        hit = bool(set(cited) & exp)
        ok = res["is_in_scope"] and hit
        if ok:
            passed += 1
        print(f"\n[Q{q['id']}] {'PASS' if ok else 'REVIEW'} | in_scope={res['is_in_scope']} | conf={res['confidence']} | cited={cited} | expected={sorted(exp)}")
        print(f"  Q: {q['query']}")
        preview = res["answer"].replace("\n", "\n    ")
        print(f"  A: {preview[:520]}{'...' if len(preview) > 520 else ''}")

    print(f"\n--- Official Test Score: {passed}/{len(queries)} ---")

    print("\n=== OUT-OF-SCOPE SANITY CHECKS ===")
    oos = [
        "What is the hostel mess menu and Wi-Fi password for Block C?",
        "Who won the IPL 2026 cricket final?",
        "What is the annual tuition fee and bus fee in rupees?",
    ]
    oos_ok = 0
    for prompt in oos:
        res = await rag.answer(prompt, language="en")
        ok = not res["is_in_scope"]
        if ok:
            oos_ok += 1
        print(f"[OOS] {'PASS' if ok else 'FAIL'} | in_scope={res['is_in_scope']} | conf={res['confidence']} | metrics={res['metrics']} | {prompt}")
    print(f"--- Out-of-Scope Score: {oos_ok}/{len(oos)} ---")


if __name__ == "__main__":
    asyncio.run(main())
