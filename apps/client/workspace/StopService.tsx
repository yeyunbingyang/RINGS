import { useState } from "react";
import { ringsStorage } from "./model/workspace-storage";

export function StopService() {
  const [stopping, setStopping] = useState(false);
  const [status, setStatus] = useState("");

  async function stop() {
    setStopping(true);
    setStatus("");
    try {
      await ringsStorage.flush();
      const response = await fetch("/shutdown", { method: "POST" });
      if (!response.ok) throw new Error("退出失败");
      setStatus("服务已退出，可以关闭此页面。");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "退出失败，请重试。");
      setStopping(false);
    }
  }

  return (
    <div className="workspace-service">
      <button
        type="button"
        className="secondary-button workspace-stop-button"
        id="rings-stop-service"
        aria-label="退出服务"
        disabled={stopping}
        onClick={stop}
      >
        <span className="workspace-stop-full">退出服务</span>
        <span className="workspace-stop-compact" aria-hidden="true">
          退出
        </span>
      </button>
      <div
        role="status"
        id="rings-service-status"
        className="workspace-service-status"
      >
        {status}
      </div>
    </div>
  );
}
