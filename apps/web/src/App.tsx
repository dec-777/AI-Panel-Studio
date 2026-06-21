import React, { useState } from "react";
import { DiscussionList } from "./pages/DiscussionList.js";
import { CreateDiscussionForm } from "./pages/CreateDiscussionForm.js";
import { LineupPreview } from "./pages/LineupPreview.js";

type Page = "home" | "create" | "lineup";

export function App() {
  const [page, setPage] = useState<Page>("home");
  const [lineupData, setLineupData] = useState<any>(null);

  return (
    <div style={{ maxWidth: 900, margin: "0 auto", padding: 24, fontFamily: "sans-serif" }}>
      <h1 style={{ textAlign: "center" }}>🎙️ AI 圆桌讨论演播厅</h1>
      {page === "home" && (
        <DiscussionList
          onJoin={(id) => alert(`加入讨论: ${id}`)}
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
          onConfirm={() => alert("确认阵容，进入演播厅（Task 30 实现）")}
        />
      )}
    </div>
  );
}
