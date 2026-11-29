import { useSyncExternalStore } from "react";
import { ringsStorage } from "./model/workspace-storage";

const compactLabels: Record<string, string> = {
  loading: "读取中",
  saving: "保存中",
  saved: "已保存",
  failed: "未保存",
};

export function WorkspaceSaveStatus() {
  const { state, message, conflict } = useSyncExternalStore(
    ringsStorage.subscribeStatus,
    ringsStorage.getStatus,
  );

  function recover() {
    if (conflict) {
      if (
        confirm(
          "重新载入会放弃此窗口未保存的改动。可先从设置导出当前副本。继续吗？",
        )
      )
        location.reload();
      return;
    }
    void ringsStorage.retrySave().catch(() => {});
  }

  return (
    <div className="workspace-save-status" data-state={state}>
      <span role="status" className="workspace-save-message" title={message}>
        <span className="workspace-save-full">{message}</span>
        <span aria-hidden="true" className="workspace-save-compact">
          {compactLabels[state]}
        </span>
      </span>
      {state === "failed" && (
        <>
          <button
            type="button"
            className="secondary-button workspace-save-recover"
            onClick={recover}
          >
            {conflict ? "重新载入" : "重试保存"}
          </button>
          <button
            type="button"
            className="secondary-button workspace-save-details"
            popoverTarget="workspace-save-error"
          >
            详情
          </button>
          <div
            id="workspace-save-error"
            className="workspace-save-error"
            popover="auto"
          >
            <p>{message}</p>
            <button
              type="button"
              className="secondary-button"
              onClick={recover}
            >
              {conflict ? "重新载入" : "重试保存"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
