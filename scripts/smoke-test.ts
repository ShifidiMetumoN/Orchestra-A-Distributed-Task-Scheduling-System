import { config } from '../src/core/config.js';

const API_URL = `http://localhost:${config.port}/api/v1`;
const HEALTH_URL = `http://localhost:${config.port}/health`;

async function smokeTest() {
    console.log('[INFO] Starting Smoke Test...');

    // 1. Health Check
    try {
        const healthRes = await fetch(HEALTH_URL);
        if (!healthRes.ok) throw new Error(`Health check failed: ${healthRes.status}`);
        console.log('[SUCCESS] Health check passed');
    } catch (error) {
        console.error('[ERROR] Health check failed', error);
        process.exit(1);
    }

    // 2. Submit Job
    let jobId: string;
    try {
        const jobRes = await fetch(`${API_URL}/jobs`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: 'smoke-test-job',
                type: 'email', // Handler exists
                payload: { to: 'test@example.com', template: 'welcome' },
                priority: 'high',
            }),
        });

        if (!jobRes.ok) throw new Error(`Job submission failed: ${jobRes.status}`);
        const jobResData = await jobRes.json();
        jobId = jobResData.data.id;
        console.log(`[SUCCESS] Job submitted: ${jobId}`);
    } catch (error) {
        console.error('[ERROR] Job submission failed', error);
        process.exit(1);
    }

    // 3. Wait for execution
    console.log('[INFO] Waiting for job execution...');
    await new Promise((resolve) => setTimeout(resolve, 3000));

    // 4. Verify Job Status
    try {
        const statusRes = await fetch(`${API_URL}/jobs/${jobId}`);
        if (!statusRes.ok) throw new Error(`Job status check failed: ${statusRes.status}`);
        const statusResData = await statusRes.json();
        const status = statusResData.data.status;

        console.log(`[INFO] Current job status: ${status}`);

        if (status === 'completed') {
            console.log('[SUCCESS] Job completed successfully');
        } else if (status === 'failed') {
            console.error('[ERROR] Job failed unexpectedly');
            process.exit(1);
        } else {
            console.warn(`[WARN] Job status is ${status} (expected completed)`);
        }
    } catch (error) {
        console.error('[ERROR] Job verification failed', error);
        process.exit(1);
    }

    // 5. Check Workers
    try {
        const workersRes = await fetch(`${API_URL}/workers`);
        if (!workersRes.ok) throw new Error(`Worker check failed: ${workersRes.status}`);
        const workersResData = await workersRes.json();
        console.log(`[SUCCESS] Active workers: ${workersResData.data.length}`);
    } catch (error) {
        console.error('[ERROR] Worker verification failed', error);
        process.exit(1);
    }

    console.log('[SUCCESS] Smoke Test Complete');
}

smokeTest();
