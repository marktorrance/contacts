/**
 * =============================================================================
 * CHILD PROCESSES - MULTI-PROCESS PROGRAMMING IN NODE.JS
 * =============================================================================
 *
 * Child Processes allow you to spawn separate OS processes. Unlike Worker
 * Threads, child processes have completely isolated memory and run as
 * separate OS processes.
 *
 * KEY METHODS:
 * - spawn(): For long-running processes with streaming I/O
 * - exec(): For short commands, buffers output
 * - execFile(): Like exec() but doesn't spawn a shell
 * - fork(): Special case for spawning Node.js processes with IPC
 *
 * CHILD PROCESS vs WORKER THREADS:
 * ┌─────────────────┬──────────────────────┬─────────────────────┐
 * │ Aspect          │ Child Process        │ Worker Thread       │
 * ├─────────────────┼──────────────────────┼─────────────────────┤
 * │ Memory          │ Separate (isolated)  │ Shared possible     │
 * │ Communication   │ IPC, stdio streams   │ postMessage, shared │
 * │ Overhead        │ Higher (new process) │ Lower (same process)│
 * │ Use case        │ Shell commands, apps │ CPU-intensive JS    │
 * │ Crash isolation │ Full isolation       │ Can crash parent    │
 * └─────────────────┴──────────────────────┴─────────────────────┘
 */

import { spawn, exec, execFile, fork, ChildProcess } from 'child_process';
import { promisify } from 'util';
import * as path from 'path';
import * as fs from 'fs';

const execAsync = promisify(exec);

// ============================================================================
// EXAMPLE 1: exec() - Simple Command Execution
// ============================================================================

async function execExample(): Promise<void> {
  console.log('=' .repeat(60));
  console.log('EXAMPLE 1: exec() - Simple Command Execution');
  console.log('=' .repeat(60));
  console.log('exec() runs a shell command and buffers the output\n');

  try {
    // Simple command
    console.log('📤 Running: ls -la');
    const { stdout: lsOutput } = await execAsync('ls -la');
    console.log('📥 Result (first 500 chars):');
    console.log(lsOutput.substring(0, 500) + '...\n');

    // Command with piping
    console.log('📤 Running: echo "Hello World" | wc -c');
    const { stdout: wcOutput } = await execAsync('echo "Hello World" | wc -c');
    console.log(`📥 Character count: ${wcOutput.trim()}\n`);

    // Get system info
    console.log('📤 Getting CPU info...');
    const { stdout: cpuInfo } = await execAsync('cat /proc/cpuinfo | grep "model name" | head -1 || echo "CPU info not available"');
    console.log(`📥 ${cpuInfo.trim() || 'Could not get CPU info'}\n`);

  } catch (error: any) {
    console.error('❌ Error:', error.message);
  }
}

// ============================================================================
// EXAMPLE 2: spawn() - Streaming Long-Running Processes
// ============================================================================

async function spawnExample(): Promise<void> {
  console.log('=' .repeat(60));
  console.log('EXAMPLE 2: spawn() - Streaming Long-Running Processes');
  console.log('=' .repeat(60));
  console.log('spawn() streams stdout/stderr in real-time\n');

  return new Promise((resolve) => {
    // Spawn a process that outputs over time
    console.log('📤 Spawning: ping localhost -c 3');

    const ping = spawn('ping', ['localhost', '-c', '3']);

    ping.stdout.on('data', (data: Buffer) => {
      console.log(`   📥 stdout: ${data.toString().trim()}`);
    });

    ping.stderr.on('data', (data: Buffer) => {
      console.log(`   ⚠️  stderr: ${data.toString().trim()}`);
    });

    ping.on('close', (code) => {
      console.log(`\n✅ ping exited with code ${code}\n`);
      resolve();
    });

    ping.on('error', (error) => {
      console.log(`❌ Spawn error: ${error.message}\n`);
      resolve();
    });
  });
}

// ============================================================================
// EXAMPLE 3: spawn() with Environment and Options
// ============================================================================

async function spawnWithOptionsExample(): Promise<void> {
  console.log('=' .repeat(60));
  console.log('EXAMPLE 3: spawn() with Environment and Options');
  console.log('=' .repeat(60));

  return new Promise((resolve) => {
    console.log('📤 Running node with custom environment variables\n');

    // Create an inline script
    const script = `
      console.log('Custom env vars:');
      console.log('  MY_VAR:', process.env.MY_VAR);
      console.log('  APP_NAME:', process.env.APP_NAME);
      console.log('  Current directory:', process.cwd());
    `;

    const child = spawn('node', ['-e', script], {
      cwd: process.cwd(),
      env: {
        ...process.env,
        MY_VAR: 'Hello from parent process!',
        APP_NAME: 'TypeScript Multi-Process Demo'
      }
    });

    child.stdout.on('data', (data: Buffer) => {
      console.log(data.toString());
    });

    child.on('close', (code) => {
      console.log(`✅ Process exited with code ${code}\n`);
      resolve();
    });
  });
}

// ============================================================================
// EXAMPLE 4: fork() - Node.js Process with IPC
// ============================================================================

async function forkExample(): Promise<void> {
  console.log('=' .repeat(60));
  console.log('EXAMPLE 4: fork() - Node.js Process with IPC');
  console.log('=' .repeat(60));
  console.log('fork() creates a Node.js child process with built-in IPC channel\n');

  // First, create the child script
  const childScriptPath = path.join(__dirname, 'child-worker.js');
  const childScript = `
// Child process script
process.on('message', (msg) => {
  console.log('[Child] Received:', JSON.stringify(msg));

  if (msg.type === 'COMPUTE') {
    // Simulate heavy computation
    let result = 0;
    for (let i = 0; i < msg.iterations; i++) {
      result += Math.sqrt(i);
    }

    process.send({
      type: 'RESULT',
      input: msg.iterations,
      result: result,
      pid: process.pid
    });
  } else if (msg.type === 'PING') {
    process.send({ type: 'PONG', timestamp: Date.now(), pid: process.pid });
  } else if (msg.type === 'SHUTDOWN') {
    console.log('[Child] Shutting down...');
    process.exit(0);
  }
});

// Notify parent we're ready
process.send({ type: 'READY', pid: process.pid });
console.log('[Child] Process started, PID:', process.pid);
`;

  // Write child script to file
  fs.writeFileSync(childScriptPath, childScript);

  return new Promise((resolve) => {
    console.log(`📤 Forking child process from: ${childScriptPath}\n`);

    const child = fork(childScriptPath);

    child.on('message', (msg: any) => {
      console.log(`📥 [Parent] Received:`, msg);

      switch (msg.type) {
        case 'READY':
          console.log(`   Child process ${msg.pid} is ready`);
          console.log('\n📤 [Parent] Sending PING...');
          child.send({ type: 'PING' });
          break;

        case 'PONG':
          console.log(`   Received PONG from PID ${msg.pid}`);
          console.log('\n📤 [Parent] Sending COMPUTE task...');
          child.send({ type: 'COMPUTE', iterations: 10000000 });
          break;

        case 'RESULT':
          console.log(`   Computation result: ${msg.result.toFixed(2)}`);
          console.log('\n📤 [Parent] Sending SHUTDOWN...');
          child.send({ type: 'SHUTDOWN' });
          break;
      }
    });

    child.on('exit', (code) => {
      console.log(`\n✅ Child process exited with code ${code}`);
      // Clean up the temporary script
      fs.unlinkSync(childScriptPath);
      resolve();
    });

    child.on('error', (error) => {
      console.error('❌ Fork error:', error);
      resolve();
    });
  });
}

// ============================================================================
// EXAMPLE 5: Multiple Child Processes - Parallel Processing
// ============================================================================

async function multipleProcessesExample(): Promise<void> {
  console.log('\n' + '=' .repeat(60));
  console.log('EXAMPLE 5: Multiple Child Processes - Parallel Processing');
  console.log('=' .repeat(60));

  const numProcesses = 4;
  const tasks = [1000000, 2000000, 3000000, 4000000];

  console.log(`📤 Spawning ${numProcesses} processes for parallel computation\n`);

  const startTime = Date.now();

  const promises = tasks.map((iterations, index) => {
    return new Promise<{ index: number; result: number; duration: number }>((resolve) => {
      const script = `
        const start = Date.now();
        let result = 0;
        for (let i = 0; i < ${iterations}; i++) {
          result += Math.sqrt(i);
        }
        console.log(JSON.stringify({
          index: ${index},
          iterations: ${iterations},
          result: result,
          duration: Date.now() - start
        }));
      `;

      const child = spawn('node', ['-e', script]);
      let output = '';

      child.stdout.on('data', (data) => {
        output += data.toString();
      });

      child.on('close', () => {
        const result = JSON.parse(output.trim());
        console.log(`   📥 Process ${result.index}: ${result.iterations.toLocaleString()} iterations in ${result.duration}ms`);
        resolve(result);
      });
    });
  });

  const results = await Promise.all(promises);
  const totalTime = Date.now() - startTime;
  const sequentialTime = results.reduce((sum, r) => sum + r.duration, 0);

  console.log(`\n📊 All processes completed in ${totalTime}ms (wall clock)`);
  console.log(`   Sequential would take: ${sequentialTime}ms`);
  console.log(`   Speedup: ${(sequentialTime / totalTime).toFixed(2)}x\n`);
}

// ============================================================================
// MAIN EXECUTION
// ============================================================================

async function main() {
  console.log('🚀 Child Process Examples\n');

  await execExample();
  await spawnExample();
  await spawnWithOptionsExample();
  await forkExample();
  await multipleProcessesExample();

  console.log('=' .repeat(60));
  console.log('🎉 All Child Process examples completed!');
  console.log('=' .repeat(60));
  console.log('\nTIP: Run "npm run start:cluster" to see Cluster module examples');
}

main().catch(console.error);
