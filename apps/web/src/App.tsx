import React, { useState } from "react";
import { DiscussionList } from "./pages/DiscussionList.js";
import { CreateDiscussionForm } from "./pages/CreateDiscussionForm.js";
import { LineupPreview } from "./pages/LineupPreview.js";
import { StudioPage } from "./pages/StudioPage.js";
import { startDiscussion, fetchDiscussionDetail, deleteDiscussion } from "./api/discussionApi.js";
import { colors, font } from "./styles/design-tokens.js";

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
      const detail = await fetchDiscussionDetail(id);
      if (detail.discussion.status === "preparing" || detail.discussion.status === "running") await startDiscussion(id);
      setStudioId(id); setPage("studio");
    } catch (e: any) { alert(e.message); }
    finally { setJoining(false); }
  }

  async function handleConfirmLineup() {
    if (!lineupData) return;
    try { await startDiscussion(lineupData.discussion.id); setStudioId(lineupData.discussion.id); setPage("studio"); }
    catch (e: any) { alert(e.message); }
  }

  async function handleCancelLineup() {
    if (lineupData) { try { await deleteDiscussion(lineupData.discussion.id); } catch {} }
    setLineupData(null); setPage("create");
  }

  return (
    <div style={{ background: colors.page, minHeight: "100vh", fontFamily: font.body, color: colors.ink }}>
      {page === "studio"
        ? <StudioPage discussionId={studioId} onBack={() => setPage("home")} />
        : (
          <div style={{ maxWidth: 900, margin: "0 auto", padding: "36px 24px" }}>
            <h1 style={{ textAlign: "center", fontFamily: font.display, fontSize: 24, fontWeight: 700, color: colors.ink, margin: "0 0 32px" }}>AI 圆桌讨论演播厅</h1>
            {page === "home"   && <DiscussionList onJoin={handleJoin} onCreateNew={() => setPage("create")} joining={joining} />}
            {page === "create"  && <CreateDiscussionForm onBack={() => setPage("home")} onLineupReady={(d: any) => { setLineupData(d); setPage("lineup"); }} />}
            {page === "lineup"  && lineupData && <LineupPreview data={lineupData} onBack={handleCancelLineup} onConfirm={handleConfirmLineup} />}
          </div>
        )}
    </div>
  );
}
