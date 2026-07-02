# Campus Notification System — Design Document

**Author:** Karpagavalli V | Roll No: 2312023  
**Purpose:** System Design for a full-stack Campus Notification Platform  
**Stack:** React (Frontend) · Node.js (Backend) · MongoDB (Database) · Logging Middleware

---

## Stage 1 — REST API Design

### Overview

The Notification REST API follows stateless HTTP design principles. Each request must carry an `Authorization` header with a valid Bearer token. All responses are returned in `application/json` format. The system supports filtering, pagination, and real-time delivery.

---

### API Endpoints

#### 1. Retrieve Notifications

```
GET /notifications
```

| Property | Details |
|---|---|
| **Purpose** | Returns a sorted, paginated list of notifications for the authenticated student |
| **Auth** | `Authorization: Bearer <token>` |

**Query Parameters:**

| Parameter | Type | Description |
|---|---|---|
| `page` | integer | Page number (default: 1) |
| `limit` | integer | Items per page (default: 20) |
| `notification_type` | string | One of: `Placement`, `Result`, `Event` |

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "notifications": [
      {
        "ID": "uuid-001",
        "Type": "Placement",
        "Message": "Google on-campus recruitment drive scheduled for July 10th",
        "isRead": false,
        "Timestamp": "2026-07-02T09:00:00Z"
      }
    ],
    "meta": {
      "currentPage": 1,
      "totalPages": 8,
      "totalItems": 160
    }
  }
}
```

---

#### 2. Get a Specific Notification

```
GET /notifications/:id
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "ID": "uuid-001",
    "Type": "Placement",
    "Message": "Google on-campus recruitment drive scheduled for July 10th",
    "isRead": false,
    "Timestamp": "2026-07-02T09:00:00Z"
  }
}
```

**Error (404 Not Found):**
```json
{ "success": false, "error": "Notification not found" }
```

---

#### 3. Create a Notification

```
POST /notifications
```

**Headers:**
- `Authorization: Bearer <token>`
- `Content-Type: application/json`

**Request Body:**
```json
{
  "studentId": "2312023",
  "type": "Event",
  "message": "Annual Tech Symposium — Register before July 15th"
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "message": "Notification created successfully",
  "data": {
    "ID": "uuid-007",
    "Timestamp": "2026-07-02T11:30:00Z"
  }
}
```

---

#### 4. Mark Notification as Read

```
PUT /notifications/:id/read
```

**Response (200 OK):**
```json
{ "success": true, "message": "Notification marked as read" }
```

---

#### 5. Delete a Notification

```
DELETE /notifications/:id
```

**Response (200 OK):**
```json
{ "success": true, "message": "Notification removed successfully" }
```

---

### Real-Time Notification Mechanism

For immediate delivery without page refresh, the system uses **WebSockets** via `Socket.io`.

**How it works:**
1. Each student opens a persistent WebSocket connection upon login.
2. When a new notification is created via `POST /notifications`, the server emits an event directly to that student's socket channel.
3. The React frontend listens for this event and instantly appends the notification to the list, updating the badge count — no API polling required.

This removes the need for repeated HTTP requests and provides a seamless, real-time experience.

---

## Stage 2 — Database Design

### Database Choice: MongoDB (NoSQL)

After evaluating both relational (PostgreSQL) and document-oriented (MongoDB) options, **MongoDB** is the recommended choice for this system.

**Reasoning:**

| Factor | SQL (PostgreSQL) | NoSQL (MongoDB) ✅ |
|---|---|---|
| Schema changes | Requires migrations | Add fields anytime |
| Write speed | Moderate | High throughput |
| Auto-expiry | Manual jobs | Native TTL index |
| Horizontal scaling | Complex (sharding) | Built-in sharding |
| JSON data | Needs serialization | Native fit |

---

### Collections & Schema

**`students` Collection**
```json
{
  "_id": "ObjectId",
  "rollNo": "2312023",
  "name": "Karpagavalli V",
  "email": "2312023@nec.edu.in",
  "createdAt": "ISODate"
}
```

**`notifications` Collection**
```json
{
  "_id": "ObjectId",
  "studentId": "ObjectId → ref: students",
  "type": "Placement | Result | Event",
  "message": "String",
  "isRead": false,
  "createdAt": "ISODate"
}
```

---

### Relationships

```
students (1) ──────────── (Many) notifications
```

Each notification stores the `studentId` as a reference. We avoid embedding an array of notifications inside the student document because MongoDB documents have a 16 MB limit — as notification volume grows (thousands per student), embedding would cause data overflow and unpredictable performance.

---

### Indexes

```js
// Compound index for the most frequent query pattern
db.notifications.createIndex(
  { studentId: 1, isRead: 1, createdAt: -1 }
)

// TTL index — auto-delete notifications older than 60 days
db.notifications.createIndex(
  { createdAt: 1 },
  { expireAfterSeconds: 5184000 }
)
```

---

### Scaling Strategy

| Scale Level | Strategy |
|---|---|
| Moderate (10K users) | Single replica set with compound index |
| High (100K+ users) | Shard by `studentId` hash — routes queries to correct shard |
| Very High (1M+) | Add read replicas; route read traffic to secondaries |

TTL indexes automatically purge stale data, preventing uncontrolled growth without requiring manual cleanup jobs.

---

## Stage 3 — Database Optimization

### Provided Query

```sql
SELECT *
FROM notifications
WHERE studentId = 1042
  AND isRead = false
ORDER BY createdAt ASC;
```

---

### Why Can This Query Be Slow?

Without a proper index, the database engine cannot locate rows for `studentId = 1042` directly. It must scan **every row** in the table sequentially — this is called a **Full Table Scan**. At scale (millions of rows), this is extremely expensive.

Additionally, `ORDER BY createdAt` on an unindexed column forces the engine to load all matching rows into memory and sort them — an operation called a **filesort** — which adds significant CPU and memory overhead.

---

### Is the Query Logically Correct?

Partially. The filtering logic is accurate — it correctly selects unread notifications for a specific student. However:

- `ORDER BY createdAt ASC` returns the oldest notification first, which is rarely useful for users who expect the most recent items at the top.
- **Recommended fix:** Change to `ORDER BY createdAt DESC`.

**Improved Query:**
```sql
SELECT id, type, message, createdAt
FROM notifications
WHERE studentId = 1042
  AND isRead = false
ORDER BY createdAt DESC
LIMIT 20;
```

Additional improvements:
- Replace `SELECT *` with specific columns to reduce I/O.
- Add `LIMIT 20` to prevent fetching unlimited rows.

---

### Recommended Index

```sql
CREATE INDEX idx_notifications_student_read_date
ON notifications (studentId, isRead, createdAt DESC);
```

With this **composite index**, the database engine:
1. Instantly locates all rows for `studentId = 1042` using the B-Tree structure.
2. Filters `isRead = false` within that subset.
3. Returns results in pre-sorted order — no in-memory sort needed.

**Performance improvement:** Query time drops from seconds (full scan) to milliseconds (index seek).

---

### Alternative Query & Cost Analysis

**Requirement:** Find all Placement notifications from the last 7 days.

```sql
SELECT id, message, createdAt
FROM notifications
WHERE type = 'Placement'
  AND createdAt >= NOW() - INTERVAL 7 DAY
ORDER BY createdAt DESC;
```

**Without index on `(type, createdAt)`:**
- Full table scan → O(N) cost
- All rows loaded, filtered in memory, then sorted
- At 1 million rows: ~200ms–2s query time

**With composite index on `(type, createdAt)`:**
- B-Tree lookup → O(log N) + K (K = result count)
- Only Placement rows from last 7 days are read
- At 1 million rows: ~2–10ms query time

**Recommended index:**
```sql
CREATE INDEX idx_notifications_type_date
ON notifications (type, createdAt DESC);
```

---

## Stage 4 — Performance Strategies

### The Problem

Every time a student opens the notification page, the app makes a fresh database request. When thousands of students access the app simultaneously (e.g., after exam results are published), the database receives a flood of identical queries, causing:
- Increased response latency
- Database CPU spikes
- Potential server crashes under heavy load

---

### Solution 1 — Server-Side Caching with Redis

**How it works:**
When a student's notifications are first fetched from the database, the result is stored in Redis (an in-memory cache) with a key like `notifications:studentId:2312023`. Subsequent requests within the next 5 minutes are served from Redis — no database hit required.

**Tradeoffs:**

| Pros | Cons |
|---|---|
| Sub-millisecond response time | Cache invalidation complexity |
| Dramatic reduction in DB load | Memory cost increases with user base |
| Scales independently | Stale data risk if cache isn't invalidated on updates |

**Cache invalidation rule:** Whenever a student marks a notification as read, the corresponding cache entry must be deleted so the next request fetches fresh data.

---

### Solution 2 — Pagination

**How it works:**
Instead of fetching the entire notification history, the API returns only 20 notifications per request. The frontend renders them page by page.

```
GET /notifications?page=1&limit=20
GET /notifications?page=2&limit=20
```

**Tradeoffs:**

| Pros | Cons |
|---|---|
| Smaller payloads per request | Deep pages (OFFSET 10000) still slow in SQL |
| Faster initial load time | Cursor-based pagination needed at scale |
| Easy to implement | Requires UI pagination controls |

---

### Solution 3 — Infinite Scroll (Lazy Loading)

**How it works:**
Notifications are loaded in batches of 10. As the user scrolls to the bottom, the next batch is automatically fetched. This gives the illusion of a continuous list without loading everything upfront.

**Tradeoffs:**

| Pros | Cons |
|---|---|
| Better perceived performance | Harder to jump to a specific page |
| Only loads what the user sees | Requires scroll event listener management |
| Great mobile UX | Can complicate accessibility |

---

### Solution 4 — WebSockets for Real-Time Delivery

**How it works:**
Instead of the frontend polling the API every few seconds, the server pushes new notifications directly to connected clients via a persistent WebSocket connection. The client maintains a local cache in React state — no re-fetch required on page navigation.

**Tradeoffs:**

| Pros | Cons |
|---|---|
| Zero unnecessary API calls | Requires stateful connections (harder to load balance) |
| Instant delivery | Higher server resource usage |
| Excellent UX | Connection handling logic needed on both ends |

---

### Recommended Hybrid Strategy

```
Initial page load    → Serve from Redis Cache
Historical scroll    → Cursor-based Pagination from DB  
New notifications    → WebSocket push to client
```

This combination minimizes database hits, ensures instant delivery of new alerts, and keeps the user experience fast and seamless.

---

## Stage 5 — Reliable Notification Architecture

### The Problematic Pseudo-Code

```
notify_all(student_ids):
    send_email()
    save_to_db()
    push_notification()
```

---

### Identified Problems

**1. Synchronous Blocking Execution**
All three operations run one after another in the same thread. If 5,000 students must be notified and each email takes 300ms, the total execution time is over **25 minutes**. The server is frozen and unable to handle any other requests during this time.

**2. Cascading Failure on Partial Errors**
If `send_email()` crashes at student #200 (e.g., due to an SMTP timeout), the entire function stops. The remaining 4,800 students never receive the notification, and `save_to_db()` was never called — leaving the system in an inconsistent state.

**3. No Idempotency / Duplicate Risk**
If an administrator retries the failed function, students 1–199 receive the same email a second time. There is no deduplication mechanism.

**4. No Visibility into Failures**
There is no audit trail. It is impossible to determine how many emails were actually sent versus failed.

---

### Redesigned Architecture: Asynchronous Event-Driven System

```
Admin triggers notify_all()
         │
         ▼
  [API validates request]
         │
         ▼
  Publishes ONE event to Message Broker
  "BroadcastEvent: Placement drive for all students"
         │
         ▼
  Message Broker fans out individual tasks
         │
    ┌────┴───────────┐
    ▼                ▼
Worker 1          Worker 2
(send_email)    (push_notification)
    │                │
    └────┬───────────┘
         ▼
    save_to_db (per student, independently)
```

**Technology options:** RabbitMQ (simple queuing) or Apache Kafka (high-throughput event streaming)

---

### Retry & Dead Letter Queue (DLQ)

If a worker fails to send a notification (e.g., email server is temporarily down):

1. **Retry with exponential backoff:** Retry after 1 minute → 5 minutes → 15 minutes.
2. **Max retries exceeded:** Move the task to a **Dead Letter Queue (DLQ)**.
3. **DLQ Monitoring:** Ops team is alerted and can inspect + reprocess failed tasks manually.

This guarantees:
- ✅ No notification is permanently lost
- ✅ No duplicate deliveries (idempotency keys per task)
- ✅ Full visibility into delivery status
- ✅ One student's failure does not block others

---

### Should the DB Save Rollback if 200 Emails Fail?

**No.** The `save_to_db()` step and the `send_email()` step must be **decoupled**. The notification record should be persisted to the database as soon as it is created — regardless of whether the email delivery succeeds. Email delivery is a best-effort channel. If it fails, the student can still see the notification in the app. Marking a DB operation as failed just because an email bounced would cause unnecessary data loss.

---

## Summary

| Stage | Topic | Key Decision |
|---|---|---|
| 1 | API Design | REST with JWT auth, WebSocket for real-time |
| 2 | Database | MongoDB with compound index + TTL |
| 3 | Query Optimization | Composite index, DESC order, SELECT specific columns |
| 4 | Performance | Redis + Pagination + WebSocket hybrid |
| 5 | Reliability | Async queues, retry + DLQ, decouple DB from email delivery |
