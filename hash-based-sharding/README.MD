# Hash Based Sharding [Read more](https://lgabrielrebelatto.substack.com/p/hash-based-sharding)

An educational proof of concept exploring hash-based sharding, deterministic routing, distributed queries, and failure handling using independent application servers and PostgreSQL instances.

The goal of this project is to demonstrate how data can be distributed across multiple shards and understand the architectural decisions and trade-offs involved in building a sharded system.

### Components Architecture
![Components Arquitecture](./assets/components-arq.png) 

The architecture consists of:
- **API Gateway:** Receives incoming requests and coordinates distributed operations.
- **Shard Router:** Determines the destination shard using a deterministic routing algorithm.
- **Shard Metadata:** Maintains shard identifiers, connection addresses, and topology information.
- **Scatter-Gather:** Executes distributed queries and aggregates their results.
- **Shard Client:** Manages communication, timeouts, retries, and failure handling.
- **Shard Servers:** Execute operations independently.
- **PostgreSQL Instances:** Provide isolated and persistent storage for each shard.

### API Reference

- GET `/health` Gateway health check
- GET `/routing/:key` Inspect deterministic routing
- POST `/users` Create a user
- GET `/users/:userId` Retrieve a specific user
- GET `/users` Retrieve users across all shards
- GET `/stats` Retrieve data distribution

### Complete Request Flow

The API Gateway determines whether an incoming request requires deterministic routing or Scatter-Gather. Single-shard operations calculate the destination using a hash function and a modulo operation, while global queries are distributed concurrently across all configured shards. The shard client manages communication and failure handling before returning individual or aggregated results

```mermaid
flowchart TD
    A["HTTP Client"] --> B["API Gateway"]
    B --> C["Request Handling"]
    C --> D{"Request type?"}

    D -->|"POST /users<br/>GET /users/:userId"| E["Extract Shard Key"]
    D -->|"GET /users<br/>GET /stats"| F["Select All Shards"]

    subgraph ROUTING["Deterministic Routing"]
        E --> G["Hash Function — SHA-256"]
        G --> H["Modulo Operation<br/>hash(key) % N"]
        H --> I["Resolve Target Shard"]
    end

    M["Shard Metadata<br/>Shard IDs · URLs · N = 3"]

    M -.-> H
    M -.-> I
    M -.-> F

    I --> J["Single-Shard Request"]
    F --> K["Scatter — Fan-out"]

    J --> L["Shard Client"]
    K -->|"Concurrent Requests"| L

    subgraph CLIENT["Failure Handling"]
        L --> N["Execute HTTP Request"]
        N --> O["Timeout · Retry · Error Classification"]
    end

    O --> P["Collect Result or Error"]

    P --> Q{"Scatter-Gather operation?"}

    Q -->|No| R["Return Single-Shard Result or Error"]
    Q -->|Yes| S["Promise.allSettled()"]

    S --> T{"All required shards succeeded?"}

    T -->|Yes| U["Gather — Fan-in"]
    U --> V["Aggregate Results"]

    T -->|No| W["503 Service Unavailable<br/>Identify Failed Shards"]

    R --> X["HTTP Response"]
    V --> X
    W --> X

    classDef process fill:#193c65,stroke:#5689d8,color:#fff
    classDef decision fill:#4a371d,stroke:#d97736,color:#fff
    classDef success fill:#164e3b,stroke:#24966c,color:#fff
    classDef error fill:#521f25,stroke:#dc5555,color:#fff
    classDef metadata fill:#392d50,stroke:#9070bf,color:#fff

    class A,B,C,E,F,G,H,I,J,K,L,N,O,P,S process
    class D,Q,T decision
    class R,U,V,X success
    class W error
    class M metadata

```

### Failure Handling & Retry Policy
- Request Timeout.
- Failure Classification.
- Retry Policy.
- Idempotency.
- Retry Counter.
- Fixed Delay.
- Same-Shard Retry.

```mermaid
flowchart TD
    A["Request to Target Shard"] --> B["Initialize Attempt Counter = 1"]
    B --> C["Start Timeout — 3000 ms"]
    C --> D["Execute HTTP Request"]

    D --> E{"Fetch succeeded?"}

    E -->|No| I
    E -->|Yes| F{"Upstream status<br/>502, 503 or 504?"}

    F -->|Yes| H["Preserve Upstream Error Status"]
    F -->|No| JSON["Parse JSON Response"]

    JSON --> PARSED{"Valid response?"}
    PARSED -->|Yes| G["Return Original Response"]
    PARSED -->|No| I

    I{"Timeout exceeded?"}

    I -->|Yes| J["Classify Error<br/>504 Gateway Timeout"]
    I -->|No| K{"Invalid JSON response?"}

    K -->|Yes| L["Classify Error<br/>502 Bad Gateway"]
    K -->|No| M["Classify Error<br/>503 Service Unavailable"]

    H --> N
    J --> N
    L --> N
    M --> N

    N{"Does retry policy allow<br/>this HTTP method?"}

    N -->|"Yes — GET"| P{"Retry attempts remaining?"}
    N -->|"No — POST"| O["Return Controlled HTTP Error"]

    subgraph RETRY["Retry Policy"]
        RP["Strategy: Fixed Delay<br/>Allowed Method: GET<br/>Maximum Retries: 1<br/>Maximum GET Attempts: 2<br/>Delay: 500 ms<br/>Timeout: 3000 ms"]
    end

    RP -.-> N
    RP -.-> P
    RP -.-> C

    subgraph IDEMPOTENCY["Idempotency — Retry Safety"]
        SAFE["GET is Safe and Idempotent"]
        UNSAFE["POST is Not Guaranteed<br/>to Be Idempotent"]
        FUTURE["Future Improvement<br/>Server-Side Idempotency Keys"]
        UNSAFE -.-> FUTURE
    end

    SAFE -.-> N
    UNSAFE -.-> N

    P -->|No| O
    P -->|Yes| Q["Wait 500 ms"]

    Q --> R["Increment Attempt Counter"]
    R --> S["Retry on Original Shard"]
    S --> C

    classDef process fill:#193c65,stroke:#5689d8,color:#fff
    classDef decision fill:#4a371d,stroke:#d97736,color:#fff
    classDef success fill:#164e3b,stroke:#24966c,color:#fff
    classDef error fill:#521f25,stroke:#dc5555,color:#fff
    classDef policy fill:#392d50,stroke:#9070bf,color:#fff

    class A,B,C,D,JSON,Q,R,S process
    class E,F,PARSED,I,K,N,P decision
    class H,J,L,M,O error
    class G,SAFE success
    class RP,UNSAFE,FUTURE policy

    style IDEMPOTENCY stroke:#9070bf,stroke-width:2px,stroke-dasharray:5 5

```

The shard client implements a limited retry policy with a fixed delay of 500 milliseconds and a timeout of 3 seconds per attempt. Failures are classified before evaluating whether the original operation is eligible for a retry.

Automatic retries are restricted to GET requests to avoid unintended side effects on write operations. All retries target the original shard, preserving deterministic routing and data locality.
