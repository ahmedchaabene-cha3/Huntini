import { useEffect, useState } from "react";
import ProgramCard from "../../components/programs/ProgramCard";
import Button from "../../components/ui/Button";
import { EmptyState, ErrorState, SkeletonCards } from "../../components/ui/Feedback";
import { PageHero } from "../../components/ui/PageHeader";
import Pagination from "../../components/ui/Pagination";
import SearchField from "../../components/ui/SearchField";
import SegmentedFilter from "../../components/ui/SegmentedFilter";
import { useAsync } from "../../hooks/useAsync";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { useUrlFilters } from "../../hooks/useUrlFilters";
import { publicApi } from "../../services/endpoints";
import { plural } from "../../utils/format";
import { asPage } from "../../utils/pagination";

const KINDS = [
  ["", "Toutes"],
  ["web", "Web"],
  ["api", "API"],
];
const DEFAULTS = { q: "", kind: "", order: "recent" };
const PAGE_SIZE = 9; // grille de 3 colonnes

export default function Programs() {
  useDocumentTitle(
    "Programmes",
    "Programmes de bug bounty ouverts aux étudiants : périmètre, règles et barème de chaque organisation.",
  );
  const [{ q, kind, order, page }, update] = useUrlFilters(DEFAULTS);
  const [text, setText] = useState(q);

  // La recherche du header modifie l'URL : on resynchronise le champ.
  useEffect(() => setText(q), [q]);

  // Filtre en direct, avec un court delai pour ne pas interroger l'API a chaque touche.
  useEffect(() => {
    if (text.trim() === q) return undefined;
    const t = setTimeout(() => update({ q: text.trim() }), 250);
    return () => clearTimeout(t);
  }, [text, q, update]);

  const { data, loading, error, reload } = useAsync(
    () => publicApi.programs({ q, kind, order, page, page_size: PAGE_SIZE }),
    [q, kind, order, page],
  );
  const list = asPage(data);

  function goTo(p) {
    update({ page: p });
    window.scrollTo({ top: 0 });
  }

  return (
    <main>
      <PageHero
        title="Programmes"
        lead="Chaque programme précise ce que vous pouvez tester, ce qui est interdit et les règles à respecter."
      />
      <section className="band">
        <div className="wrap stack-l">
          <div className="toolbar">
            <div className="row grow">
              <SearchField
                label="Filtrer les programmes"
                placeholder="Nom, organisation, domaine"
                value={text}
                onChange={setText}
              />
              <SegmentedFilter
                label="Type de cible"
                options={KINDS}
                value={kind}
                onChange={(v) => update({ kind: v })}
              />
            </div>
            <div className="row">
              <label className="sr-only" htmlFor="order">
                Trier
              </label>
              <select
                id="order"
                className="input input-auto"
                value={order}
                onChange={(e) => update({ order: e.target.value })}
              >
                <option value="recent">Plus récents</option>
                <option value="reports">Plus actifs</option>
                <option value="name">Ordre alphabétique</option>
              </select>
              <span className="muted small" aria-live="polite">
                {data ? plural(list.count, "programme") : ""}
              </span>
            </div>
          </div>

          <h2 className="sr-only">Résultats</h2>
          {loading && !data ? (
            <SkeletonCards n={6} />
          ) : error ? (
            <ErrorState error={error} onRetry={reload} />
          ) : list.count === 0 ? (
            <div className="card">
              <EmptyState
                titleAs="h3"
                title="Aucun programme ne correspond"
                action={
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setText("");
                      update({ q: "", kind: "", order: "" });
                    }}
                  >
                    Effacer les filtres
                  </Button>
                }
              >
                Essayez un autre mot-clé, ou affichez toutes les cibles.
              </EmptyState>
            </div>
          ) : (
            <>
              <div className={`grid g3${loading ? " is-reloading" : ""}`} aria-busy={loading}>
                {list.results.map((p) => (
                  <ProgramCard key={p.id} program={p} />
                ))}
              </div>
              <Pagination
                page={list.page}
                pages={list.pages}
                onChange={goTo}
                label="Pages de programmes"
              />
            </>
          )}
        </div>
      </section>
    </main>
  );
}
