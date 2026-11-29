import type { CandidateListState } from "./workspace-state";

export function CandidateList({ list }: { list: CandidateListState | null }) {
  return (
    <div className="module-list candidate-list" id="candidatePageList">
      {list &&
        (list.rows.length ? (
          list.rows.map((row) => (
            <article
              key={row.id}
              className={
                row.id === list.selectedId
                  ? "module-item selected"
                  : "module-item"
              }
              data-select-candidate={row.id}
            >
              <input
                type="checkbox"
                className="candidate-check"
                value={row.id}
                aria-label={`选择 ${row.title}`}
              />
              <div className="module-item-main">
                <div className="module-item-title">
                  <button
                    type="button"
                    className="candidate-select-title"
                    data-candidate-select=""
                    aria-controls="candidateDetailPane"
                    aria-current={
                      row.id === list.selectedId ? "true" : undefined
                    }
                  >
                    {row.title}
                  </button>{" "}
                  <span className="module-pill">{row.category}</span>
                </div>
                <div className="module-item-desc">{row.context}</div>
                <div className="module-item-meta">
                  {row.status} · {row.created}
                </div>
                {row.tags.length > 0 && (
                  <div className="business-tag-list">
                    {row.tags.map(({ name, tone }, index) => (
                      <span
                        key={`${name}-${index}`}
                        className="detail-tag"
                        data-tag-tone={tone}
                      >
                        {name}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div className="module-actions">
                <button type="button" data-open-candidate={row.id}>
                  编辑
                </button>
              </div>
            </article>
          ))
        ) : (
          <div className="empty-pool">当前筛选条件下没有候选事项。</div>
        ))}
    </div>
  );
}
