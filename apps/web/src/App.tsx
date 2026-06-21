import React, { useState } from "react";
import { DiscussionList } from "./pages/DiscussionList.js";
import { CreateDiscussionForm } from "./pages/CreateDiscussionForm.js";
import { LineupPreview } from "./pages/LineupPreview.js";
import { StudioPage } from "./pages/StudioPage.js";
import { startDiscussion, fetchDiscussionDetail } from "./api/discussionApi.js";

type Page = "home" | "create" | "lineup" | "studio";

export function App() {
  const [page, setPage] = useState<Page>("home");
  const [lineupData, setLineupData] = useState<any>(null);
  const [studioId, setStudioId] = useState("");
  const [joining, setJoining] = useState(false);

  async function handleJoin(id: string) {
    if (joining) return;
    setJoining(true);
    try {
      // 先获取讨论详情，判断状态
      const detail = await fetchDiscussionDetail(id);
      // 如果是 preparing 状态，先启动讨论（触发后端 orchestrator 循环 + 专家发言）
      if (detail.discussion.status === "preparing") {
        await startDiscussion(id);
      }
      setStudioId(id);
      setPage("studio");
    } catch (e: any) { alert(e.message); }
    finally { setJoining(false); }
  }

  async function handleConfirmLineup() {
    if (!lineupData) return;
    try {
      await startDiscussion(lineupData.discussion.id);
      setStudioId(lineupData.discussion.id);
      setPage("studio");
    } catch (e: any) { alert(e.message); }
  }

  return (
    <div>
      {page === "studio"
        ? <StudioPage discussionId={studioId} onBack={() => setPage("home")} />
        : (
          <div style={{ maxWidth: 900, margin: "0 auto", padding: 24, fontFamily: "sans-serif" }}>
            <h1 style={{ textAlign: "center" }}>🎙️ AI 圆桌讨论演播厅</h1>
            {page === "home" && (
              <DiscussionList
                onJoin={handleJoin}
                onCreateNew={() => setPage("create")}
                joining={joining}
              />
            )}
            {page === "create" && (
              <CreateDiscussionForm
                onBack={() => setPage("home")}
                onLineupReady={(data: any) => { setLineupData(data); setPage("lineup"); }}
              />
            )}
            {page === "lineup" && lineupData && (
              <LineupPreview
                data={lineupData}
                onBack={() => setPage("create")}
                onConfirm={handleConfirmLineup}
              />
            )}
          </div>
        )}
    </div>
  );
}
