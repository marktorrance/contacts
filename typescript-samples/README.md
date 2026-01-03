# TypeScript Multithreading & Multi-Process Samples

Learn parallel programming in TypeScript/Node.js through hands-on examples.

## Prerequisites

```bash
cd typescript-samples
npm install
```

## Sample Overview

| Sample | Topic | What You'll Learn |
|--------|-------|-------------------|
| `01-worker-threads` | Worker Threads | True multithreading with message passing |
| `02-worker-pool` | Worker Pool | Efficient thread management pattern |
| `03-child-process` | Child Processes | spawn, exec, fork for multi-process |
| `04-cluster` | Cluster Module | Scale HTTP servers across CPU cores |
| `05-shared-memory` | SharedArrayBuffer | Zero-copy shared memory with Atomics |
| `06-message-channel` | MessageChannel | Advanced inter-thread communication |

## Running the Samples

```bash
# Worker Threads - Basic multithreading
npm run start:workers

# Worker Pool - Thread pool pattern
npm run start:worker-pool

# Child Process - Multi-process programming
npm run start:child-process

# Cluster - Scaling web servers
npm run start:cluster

# Shared Memory - SharedArrayBuffer & Atomics
npm run start:shared-memory

# Message Channels - Advanced IPC
npm run start:message-channel
```

## Key Concepts

### Worker Threads vs Child Processes

| Aspect | Worker Threads | Child Processes |
|--------|---------------|-----------------|
| Memory | Can share via SharedArrayBuffer | Completely isolated |
| Communication | postMessage, MessageChannel | IPC, stdio streams |
| Overhead | Lower (same process) | Higher (new process) |
| Use case | CPU-intensive JS/TS | Shell commands, external apps |
| Crash isolation | Can crash parent | Full isolation |

### When to Use What

- **Worker Threads**: CPU-intensive calculations, image processing, parsing
- **Child Process (spawn)**: Long-running external commands with streaming
- **Child Process (exec)**: Quick shell commands
- **Child Process (fork)**: Node.js processes with IPC
- **Cluster**: Scaling HTTP/WebSocket servers
- **SharedArrayBuffer**: High-performance data sharing, lock-free algorithms

## Learning Path

1. Start with **Worker Threads** to understand basic multithreading
2. Learn **Worker Pool** for production-ready patterns
3. Explore **Child Process** for system integration
4. Study **Cluster** for web server scaling
5. Master **SharedArrayBuffer** for advanced memory sharing
6. Use **MessageChannel** for complex communication patterns

## Additional Resources

- [Node.js Worker Threads](https://nodejs.org/api/worker_threads.html)
- [Node.js Child Process](https://nodejs.org/api/child_process.html)
- [Node.js Cluster](https://nodejs.org/api/cluster.html)
- [MDN SharedArrayBuffer](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/SharedArrayBuffer)
- [MDN Atomics](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Atomics)
