# TypeScript Multithreading & Multi-Process Samples

Learn parallel programming in TypeScript/Node.js through hands-on examples with **async/await** and **Promise.all()**.

## Prerequisites

```bash
cd typescript-samples
npm install
```

## Sample Overview

| Sample | Topic | What You'll Learn | async/await Focus |
|--------|-------|-------------------|-------------------|
| `01-worker-threads` | Worker Threads | True multithreading with message passing | Wrapping workers in Promises, Promise.all() |
| `02-worker-pool` | Worker Pool | Efficient thread management pattern | async task submission, Promise.all() |
| `03-child-process` | Child Processes | spawn, exec, fork for multi-process | Built-in async/await support |
| `04-cluster` | Cluster Module | Scale HTTP servers across CPU cores | Graceful async shutdown |
| `05-shared-memory` | SharedArrayBuffer | Zero-copy shared memory with Atomics | Promise.all() with workers |
| `06-message-channel` | MessageChannel | Advanced inter-thread communication | Event-to-Promise conversion |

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

### async/await & Promise.all()

Throughout these samples, you'll learn:
- **async/await**: Modern syntax for handling asynchronous operations
- **Promise.all()**: Run multiple async operations in parallel and wait for all to complete
- **Wrapping Events**: Convert event-based APIs (workers, channels) to Promise-based
- **Error Handling**: Using try/catch with async/await
- **Sequential vs Parallel**: When to await sequentially vs use Promise.all()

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

1. Start with **Worker Threads** to understand basic multithreading and async/await patterns
2. Learn **Worker Pool** for production-ready patterns with Promise.all()
3. Explore **Child Process** for system integration (already async-friendly!)
4. Study **Cluster** for web server scaling with graceful async shutdown
5. Master **SharedArrayBuffer** for advanced memory sharing with Promise.all()
6. Use **MessageChannel** for complex communication patterns and async coordination

### async/await Skills You'll Gain

- Converting callback-based APIs to Promise-based
- Using Promise.all() for parallel execution
- Sequential async operations with await
- Error handling in async functions
- Combining multithreading with modern async patterns

## Additional Resources

### Multithreading & Multi-Process
- [Node.js Worker Threads](https://nodejs.org/api/worker_threads.html)
- [Node.js Child Process](https://nodejs.org/api/child_process.html)
- [Node.js Cluster](https://nodejs.org/api/cluster.html)
- [MDN SharedArrayBuffer](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/SharedArrayBuffer)
- [MDN Atomics](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Atomics)

### async/await & Promises
- [MDN async/await](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/async_function)
- [MDN Promise.all()](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/all)
- [MDN Promises](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise)
