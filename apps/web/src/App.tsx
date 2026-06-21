import React, { useState } from "react";
import { DiscussionList } from "./pages/DiscussionList.js";
import { CreateDiscussionForm } from "./pages/CreateDiscussionForm.js";
import { LineupPreview } from "./pages/LineupPreview.js";
import { StudioPage } from "./pages/StudioPage.js";
import { startDiscussion } from "./api/discussionApi.js";

type Page = "home" | "create" | "lineup" | "studio";

export function App() {
  const [page, setPage] = useState<Page>("home");
  const [lineupData, setLineupData] = useState<any>(null);
  const [studioId, setStudioId] = useState("");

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
                onJoin={(id) => { setStudioId(id); setPage("studio"); }}
                onCreateNew={() => setPage("create")}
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
