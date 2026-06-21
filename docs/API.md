# API.md — AI Panel Studio API 参考文档

> 本文档为前端开发者提供完整的后端 API 参考。

Base URL: `http://localhost:3000`

---

## 1. 讨论列表

### GET /api/discussions

获取所有讨论列表。

**响应** `200 OK`

```json
[
  {
    "id": "dsc_001",
    "topic": "AI 是否会取代初级程序员",
    "expertCount": 4,
    "status": "running",
    "phase": "debate",
    "messageCount": 12,
    "createdAt": "2026-06-22T01:00:00.000Z",
    "updatedAt": "2026-06-22T01:05:00.000Z"
  }
]
```

---

## 2. 创建讨论

### POST /api/discussions

创建新讨论并生成嘉宾阵容。

**请求体**

```json
{
  "topic": "AI 是否会取代初级程序员",
  "expertCount": 4
}
```

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| topic | string | 是 | 讨论话题，不能为空 |
| expertCount | number | 否 | 专家人数，默认 4，V1 范围 2-6 |

**响应** `201 Created`

```json
{
  "discussionId": "dsc_001",
  "topic": "AI 是否会取代初级程序员",
  "status": "preparing",
  "participants": [
    {
      "id": "p_001",
      "role": "host",
      "name": "林知远",
      "profession": "科技评论主持人",
      "title": "圆桌主持人",
      "stance": "中立串联，推动观点碰撞",
      "color": "#7C3AED",
      "status": "idle"
    },
    {
      "id": "p_002",
      "role": "expert",
      "name": "周启明",
      "profession": "AI 工程负责人",
      "title": "技术乐观派",
      "stance": "认为 AI 会替代重复性编码但不会替代工程判断",
      "color": "#2563EB",
      "status": "idle"
    }
  ]
}
```

**错误**

| 状态码 | 场景 |
|---|---|
| 400 | topic 为空或 expertCount 不合法 |
| 422 | LLM 返回的 JSON 格式不正确 |
| 502 | LLM 调用失败 |

---

## 3. 讨论详情

### GET /api/discussions/:id

获取单个讨论的完整详情。

**响应** `200 OK`

```json
{
  "id": "dsc_001",
  "topic": "AI 是否会取代初级程序员",
  "expertCount": 4,
  "status": "running",
  "phase": "debate",
  "messageCount": 12,
  "createdAt": "2026-06-22T01:00:00.000Z",
  "updatedAt": "2026-06-22T01:05:00.000Z",
  "participants": [...],
  "messages": [...],
  "insights": {
    "consensus": ["多位专家一致认为 AI 对初级程序员岗位的影响是深远的"],
    "disagreements": ["关于 AI 的影响程度存在分歧"]
  }
}
```

**错误**

| 状态码 | 场景 |
|---|---|
| 404 | discussion 不存在 |

---

## 4. 开始讨论

### POST /api/discussions/:id/start

确认嘉宾阵容并启动讨论。

**响应** `200 OK`

```json
{
  "discussionId": "dsc_001",
  "status": "running"
}
```

**错误**

| 状态码 | 场景 |
|---|---|
| 404 | discussion 不存在 |
| 409 | participants 不完整（阵容未就绪） |

---

## 5. 获取 Transcript

### GET /api/discussions/:id/messages

获取讨论的完整 transcript。

**响应** `200 OK`

```json
[
  {
    "id": "msg_001",
    "discussionId": "dsc_001",
    "participantId": "p_001",
    "speakerName": "林知远",
    "speakerTitle": "圆桌主持人",
    "speakerProfession": "科技评论主持人",
    "speakerRole": "host",
    "color": "#7C3AED",
    "content": "欢迎来到今天的 AI 圆桌讨论...",
    "createdAt": "2026-06-22T01:01:00.000Z"
  }
]
```

**错误**

| 状态码 | 场景 |
|---|---|
| 404 | discussion 不存在 |

---

## 6. 获取实时共识与分歧

### GET /api/discussions/:id/insights

获取最新的共识与分歧快照。

**响应** `200 OK`

```json
{
  "discussionId": "dsc_001",
  "consensus": [
    "多位专家一致认为 AI 对初级程序员岗位的影响是深远的",
    "专家们普遍认可 AI 大幅提升了开发效率"
  ],
  "disagreements": [
    "关于 AI 的影响程度存在分歧：技术乐观派认为将创造新机遇，保守派则担忧过渡期的阵痛"
  ],
  "updatedAt": "2026-06-22T01:03:00.000Z"
}
```

**错误**

| 状态码 | 场景 |
|---|---|
| 404 | discussion 不存在 |

---

## 7. 手动结束讨论

### POST /api/discussions/:id/end

手动结束正在进行的讨论。

**响应** `200 OK`

```json
{
  "discussionId": "dsc_001",
  "status": "ended",
  "summary": "今天几位专家围绕..."
}
```

**错误**

| 状态码 | 场景 |
|---|---|
| 404 | discussion 不存在 |
| 409 | discussion 不是 running 状态 |
| 502 | 总结生成失败 |

---

## 8. SSE 实时事件流

### GET /api/discussions/:id/events

Server-Sent Events 端点，接收讨论的实时事件推送。

**请求头**

```
Accept: text/event-stream
Cache-Control: no-cache
```

**事件类型**

#### discussion_started

```json
{
  "type": "discussion_started",
  "payload": {
    "discussionId": "dsc_001",
    "status": "running"
  }
}
```

#### agent_status_update

```json
{
  "type": "agent_status_update",
  "payload": {
    "participantId": "p_002",
    "status": "preparing"
  }
}
```

status 可能值：`preparing` | `speaking` | `idle`

#### message_created

```json
{
  "type": "message_created",
  "payload": {
    "message": {
      "id": "msg_001",
      "speakerName": "周启明",
      "speakerTitle": "AI 工程负责人 / 技术乐观派",
      "speakerRole": "expert",
      "content": "我认为 AI 会替代重复性编码...",
      "color": "#2563EB"
    }
  }
}
```

#### insights_updated

```json
{
  "type": "insights_updated",
  "payload": {
    "consensus": ["多位专家一致认为..."],
    "disagreements": ["关于 AI 的影响程度存在分歧..."]
  }
}
```

#### discussion_summary

```json
{
  "type": "discussion_summary",
  "payload": {
    "message": {
      "speakerName": "林知远",
      "speakerRole": "host",
      "content": "今天几位专家围绕..."
    }
  }
}
```

#### discussion_ended

```json
{
  "type": "discussion_ended",
  "payload": {
    "discussionId": "dsc_001",
    "status": "ended"
  }
}
```

#### error

```json
{
  "type": "error",
  "payload": {
    "message": "讨论不存在"
  }
}
```

**连接关闭**

SSE 连接在以下情况关闭：
- 讨论结束（`discussion_ended` 事件后）
- 客户端断开连接
- 服务端异常

---

## 通用错误响应格式

```json
{
  "error": {
    "code": "INVALID_INPUT",
    "message": "话题不能为空"
  }
}
```

## 状态码总览

| 状态码 | 含义 | 典型场景 |
|---|---|---|
| 200 | 成功 | 查询、启动、结束 |
| 201 | 已创建 | 创建讨论 |
| 400 | 请求错误 | topic 为空、expertCount 不合法 |
| 404 | 未找到 | discussion 不存在 |
| 409 | 冲突 | 状态不允许当前操作 |
| 422 | 无法处理的实体 | LLM Schema 校验失败 |
| 500 | 服务器错误 | 未预期的内部错误 |
| 502 | 网关错误 | LLM 调用失败 |
