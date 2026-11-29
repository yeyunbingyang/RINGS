export function DeleteConfirmBackdrop() {
  return (
    <div
      className="modal-backdrop"
      id="deleteConfirmBackdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="deleteConfirmTitle"
    >
      <div className="modal delete-modal">
        <div className="modal-head">
          <div>
            <div className="delete-modal-title" id="deleteConfirmTitle">
              确认删除
            </div>
            <div className="delete-modal-subtitle" id="deleteConfirmSubtitle" />
          </div>
          <button
            type="button"
            className="modal-close"
            data-close=""
            aria-label="关闭"
          >
            ×
          </button>
        </div>
        <div className="modal-scroll">
          <div className="delete-impact" id="deleteConfirmBody" />
        </div>
        <div className="delete-modal-actions">
          <button type="button" className="secondary-button" data-close="">
            取消
          </button>
          <button
            type="button"
            className="primary-button delete-confirm"
            id="deleteConfirmButton"
          >
            确认删除
          </button>
        </div>
      </div>
    </div>
  );
}

export function Toast() {
  return <div className="toast" id="toast" role="status" />;
}
