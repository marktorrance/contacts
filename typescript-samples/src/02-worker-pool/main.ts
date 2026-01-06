/**
 * =============================================================================
 * WORKER POOL PATTERN - EFFICIENT THREAD MANAGEMENT
 * =============================================================================
 *
 * Creating workers is expensive. A Worker Pool maintains a fixed number of
 * worker threads and distributes tasks among them. This is similar to a
 * thread pool in traditional multithreaded languages.
 *
 * BENEFITS:
 * - Reuses workers instead of creating/destroying them
 * - Limits concurrent threads to prevent resource exhaustion
 * - Queues tasks when all workers are busy
 * - Ideal for high-throughput applications
 *
 * ASYNC/AWAIT PATTERNS DEMONSTRATED:
 * - async/await with Promise-based task submission
 * - Promise.all() to wait for multiple concurrent tasks
 * - Graceful shutdown with Promise.all()
 * - Real-world production pattern combining async/await with worker pools
 */

import { Worker, isMainThread, parentPort, workerData } from 'worker_threads';
import { cpus } from 'os';
import { EventEmitter } from 'events';

// ============================================================================
// WORKER POOL IMPLEMENTATION
// ============================================================================

interface Task<T, R> {
  id: number;
  data: T;
  resolve: (result: R) => void;
  reject: (error: Error) => void;
}

interface WorkerWrapper {
  worker: Worker;
  busy: boolean;
}

class WorkerPool<T = any, R = any> extends EventEmitter {
  private workers: WorkerWrapper[] = [];
  private taskQueue: Task<T, R>[] = [];
  private taskIdCounter = 0;
  private completedTasks = 0;

  constructor(
    private workerScript: string,
    private poolSize: number = cpus().length,
    private useEval: boolean = false
  ) {
    super();
    this.initializeWorkers();
  }

  private initializeWorkers(): void {
    console.log(`📦 Initializing Worker Pool with ${this.poolSize} workers\n`);

    for (let i = 0; i < this.poolSize; i++) {
      const worker = new Worker(this.workerScript, { eval: this.useEval });

      worker.on('message', (result) => {
        this.handleWorkerMessage(i, result);
      });

      worker.on('error', (error) => {
        console.error(`❌ Worker ${i} error:`, error);
        this.emit('error', error);
      });

      this.workers.push({ worker, busy: false });
    }
  }

  private handleWorkerMessage(workerIndex: number, result: any): void {
    const wrapper = this.workers[workerIndex];
    wrapper.busy = false;
    this.completedTasks++;

    // Find and resolve the task
    this.emit('taskComplete', { workerIndex, result });

    // Process next task in queue
    this.processNextTask();
  }

  private processNextTask(): void {
    if (this.taskQueue.length === 0) return;

    const availableWorker = this.workers.findIndex(w => !w.busy);
    if (availableWorker === -1) return;

    const task = this.taskQueue.shift()!;
    const wrapper = this.workers[availableWorker];

    wrapper.busy = true;
    wrapper.worker.postMessage({ taskId: task.id, data: task.data });

    // Set up one-time listener for this task's result
    const resultHandler = (msg: any) => {
      if (msg.taskId === task.id) {
        task.resolve(msg.result);
        wrapper.worker.removeListener('message', resultHandler);
      }
    };
    wrapper.worker.on('message', resultHandler);
  }

  /**
   * Submit a task to the pool
   * Returns a promise that resolves when the task completes
   */
  async runTask(data: T): Promise<R> {
    return new Promise((resolve, reject) => {
      const task: Task<T, R> = {
        id: this.taskIdCounter++,
        data,
        resolve,
        reject
      };

      this.taskQueue.push(task);
      this.processNextTask();
    });
  }

  /**
   * Get pool statistics
   */
  getStats() {
    return {
      totalWorkers: this.poolSize,
      busyWorkers: this.workers.filter(w => w.busy).length,
      queuedTasks: this.taskQueue.length,
      completedTasks: this.completedTasks
    };
  }

  /**
   * Gracefully shutdown all workers
   * ASYNC/AWAIT LEARNING: Promise.all() ensures all workers terminate before continuing
   */
  async shutdown(): Promise<void> {
    console.log('\n🛑 Shutting down worker pool...');
    // Promise.all() waits for ALL workers to terminate in parallel
    await Promise.all(
      this.workers.map(w => w.worker.terminate())
    );
    console.log('✅ All workers terminated\n');
  }
}

// ============================================================================
// MAIN EXECUTION
// ============================================================================

if (isMainThread) {
  console.log('🚀 Worker Pool Pattern Demo\n');
  console.log('=' .repeat(60));

  // Worker code that will process tasks
  const workerCode = `
    const { parentPort } = require('worker_threads');

    // Simulate CPU-intensive work
    function heavyComputation(n) {
      let result = 0;
      for (let i = 0; i < n * 1000000; i++) {
        result += Math.sqrt(i);
      }
      return result;
    }

    parentPort.on('message', ({ taskId, data }) => {
      const startTime = Date.now();
      const result = heavyComputation(data.complexity);
      const duration = Date.now() - startTime;

      parentPort.postMessage({
        taskId,
        result: {
          taskId,
          input: data,
          output: result,
          duration,
          threadId: require('worker_threads').threadId
        }
      });
    });
  `;

  // Create pool with 4 workers
  const pool = new WorkerPool(workerCode, 4, true);

  // Generate 20 tasks with varying complexity
  const tasks = Array.from({ length: 20 }, (_, i) => ({
    taskNumber: i + 1,
    complexity: Math.floor(Math.random() * 50) + 10
  }));

  console.log(`📋 Submitting ${tasks.length} tasks to worker pool...\n`);

  const startTime = Date.now();

  // ASYNC/AWAIT LEARNING: Submit all tasks and collect promises
  // Each pool.runTask() returns a Promise that resolves when the task completes
  const taskPromises = tasks.map(async (task) => {
    console.log(`📤 Submitting Task #${task.taskNumber} (complexity: ${task.complexity})`);
    const result = await pool.runTask(task);
    console.log(`📥 Task #${task.taskNumber} completed in ${result.duration}ms by Worker ${result.threadId}`);
    return result;
  });

  console.log(`\n💡 LEARNING: Created ${taskPromises.length} promises, now waiting with Promise.all()...\n`);

  // ASYNC/AWAIT LEARNING: Wait for ALL tasks to complete
  // Promise.all() waits for the slowest task, giving us maximum parallelism
  Promise.all(taskPromises)
    .then((results) => {
      const totalTime = Date.now() - startTime;
      const totalComputation = results.reduce((sum, r) => sum + r.duration, 0);

      console.log('\n' + '=' .repeat(60));
      console.log('📊 RESULTS SUMMARY');
      console.log('=' .repeat(60));
      console.log(`Total tasks completed: ${results.length}`);
      console.log(`Total elapsed time: ${totalTime}ms`);
      console.log(`Sum of individual task times: ${totalComputation}ms`);
      console.log(`Parallelization speedup: ${(totalComputation / totalTime).toFixed(2)}x`);
      console.log(`Pool stats:`, pool.getStats());

      console.log('\n💡 ASYNC/AWAIT LEARNING: Worker pool handles task queueing automatically!');
      console.log(`   With only 4 workers, we processed ${results.length} tasks efficiently.`);

      return pool.shutdown();
    })
    .then(() => {
      console.log('🎉 Worker Pool demo completed!');
      console.log('\nTIP: Run "npm run start:child-process" to see Child Process examples');
    })
    .catch(console.error);

} else {
  // This branch won't be used since we use eval workers
}
