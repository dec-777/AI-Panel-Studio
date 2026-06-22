# 数据库 ER 图

```mermaid
erDiagram
    discussions ||--o{ participants : "has"
    discussions ||--o{ messages : "contains"
    discussions ||--o| discussion_insights : "has"
    discussions ||--o{ discussion_events : "generates"
    participants ||--o{ messages : "speaks"

    discussions {
        TEXT id PK "讨论唯一标识 (seed-001 / api_0001)"
        TEXT topic "讨论话题"
        INTEGER expert_count "专家人数 (2-6)"
        TEXT status "状态: preparing | running | ended | failed"
        TEXT phase "阶段: opening | exploration | debate | synthesis | closing | ended"
        INTEGER message_count "发言计数"
        INTEGER max_messages "最大发言数 (可选)"
        TEXT error_message "错误信息 (仅 failed 状态)"
        TEXT created_at "创建时间 (ISO 8601)"
        TEXT updated_at "更新时间 (ISO 8601)"
    }

    participants {
        TEXT id PK "参与者唯一标识"
        TEXT discussion_id FK "所属讨论 ID"
        TEXT role "角色: host | expert"
        TEXT name "中文姓名"
        TEXT profession "专业领域 (如: AI工程负责人)"
        TEXT title "简短标签 (3-6字，如: 技术乐观派)"
        TEXT stance "立场描述 (一句话，host为中立)"
        TEXT color "十六进制颜色 (如: #2563EB)"
        TEXT status "状态: idle | preparing | speaking"
        TEXT focus_summary "当前关注点 (可选)"
        INTEGER sort_order "排序 (host=0, experts=1..n)"
        TEXT created_at "创建时间"
        TEXT updated_at "更新时间"
    }

    messages {
        TEXT id PK "消息唯一标识"
        TEXT discussion_id FK "所属讨论 ID"
        TEXT participant_id FK "发言人 ID"
        TEXT speaker_role "角色: host | expert"
        TEXT speaker_name "发言人姓名"
        TEXT speaker_title "发言人标签"
        TEXT speaker_profession "发言人专业领域"
        TEXT color "发言人颜色"
        TEXT content "发言内容"
        TEXT action "动作类型 (可选)"
        TEXT created_at "创建时间"
    }

    discussion_insights {
        TEXT id PK "洞察唯一标识 (insight_{discussion_id})"
        TEXT discussion_id FK U "所属讨论 ID (唯一)"
        TEXT consensus_json "共识列表 (JSON数组)"
        TEXT disagreements_json "分歧列表 (JSON数组)"
        TEXT updated_at "更新时间"
    }

    discussion_events {
        TEXT id PK "事件唯一标识"
        TEXT discussion_id FK "所属讨论 ID"
        TEXT type "事件类型: discussion_started | agent_status_update | message_created | insights_updated | discussion_summary | discussion_ended"
        TEXT payload_json "事件载荷 (JSON)"
        TEXT created_at "创建时间"
    }
```

## 关系说明

| 关系 | 类型 | 说明 |
|------|------|------|
| discussions → participants | 1:N | 一个讨论有 1 个主持人 + N 个专家 |
| discussions → messages | 1:N | 一个讨论包含多条发言记录 |
| discussions → discussion_insights | 1:1 | 一个讨论有一份共识/分歧快照（持续更新） |
| discussions → discussion_events | 1:N | 一个讨论产生多个事件 |
| participants → messages | 1:N | 一个参与者可以发表多条发言 |
