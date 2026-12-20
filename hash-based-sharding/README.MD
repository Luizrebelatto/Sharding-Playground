# Hash Based Sharding

### Components Architecture
![Components Arquitecture](./assets/components-arq.png) 

### flow

```
flowchart TD
    A["HTTP Client"] --> B["API Gateway :3000"]
    B --> C{"Shard key available?"}

    C -->|Yes| D["Extract shard key"]
    D --> E["Hash Function — SHA-256"]
    E --> F["Modulo Operation — hash % N"]
    F --> G["Resolve target shard"]

    M["Shard Metadata<br/>N = 3 · IDs · URLs"] -.-> F
    M -.-> G

    C -->|No| H["Scatter — Fan-out"]
    M -.-> H

    G --> I["Shard Client"]
    H -->|"Parallel requests"| I

    I --> J["Execute HTTP Request"]
    J --> K{"Request successful?"}

    K -->|Yes| P["Collect response"]
    K -->|No| L{"Retryable failure?"}

    L -->|Yes| N{"GET and retries remaining?"}
    N -->|Yes| O["Wait 500 ms"]
    O --> J

    N -->|No| Q["Return controlled error<br/>502 · 503 · 504"]
    L -->|No| Q2["Preserve HTTP status<br/>400 · 404 · etc."]

    P --> R{"Scatter-Gather?"}
    R -->|No| S["Return single-shard response"]
    R -->|Yes| T{"All shards succeeded?"}

    Q -.-> T
    Q2 -.-> T

    T -->|Yes| U["Gather — Aggregate results"]
    T -->|No| V["Return Scatter-Gather error"]

    S --> W["HTTP Response"]
    U --> W
    V --> W
    Q --> W
    Q2 --> W

    classDef router fill:#193c65,stroke:#5689d8,color:#fff
    classDef decision fill:#4a371d,stroke:#d97736,color:#fff
    classDef success fill:#164e3b,stroke:#24966c,color:#fff
    classDef failure fill:#521f25,stroke:#dc5555,color:#fff
    classDef metadata fill:#392d50,stroke:#9070bf,color:#fff

    class B,D,E,F,G,I,J router
    class C,K,L,N,R,T decision
    class P,S,U,W success
    class Q,Q2,V failure
    class M metadata

```
