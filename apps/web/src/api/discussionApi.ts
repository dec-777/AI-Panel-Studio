const BASE = "http://localhost:3000/api";

export async function fetchDiscussions() {
  const res = await fetch(`${BASE}/discussions`);
  if (!res.ok) throw new Error("获取讨论列表失败");
  return res.json();
}

export async function createDiscussion(topic: string, expertCount: number) {
  const res = await fetch(`${BASE}/discussions`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ topic, expertCount }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "创建讨论失败");
  }
  return res.json();
}

export async function fetchDiscussionDetail(id: string) {
  const res = await fetch(`${BASE}/discussions/${id}`);
  if (!res.ok) throw new Error("获取讨论详情失败");
  return res.json();
}

export async function startDiscussion(id: string) {
  const res = await fetch(`${BASE}/discussions/${id}/start`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
  if (!res.ok) throw new Error("启动讨论失败");
  return res.json();
}

export async function endDiscussion(id: string) {
  const res = await fetch(`${BASE}/discussions/${id}/end`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
  if (!res.ok) throw new Error("结束讨论失败");
  return res.json();
}
