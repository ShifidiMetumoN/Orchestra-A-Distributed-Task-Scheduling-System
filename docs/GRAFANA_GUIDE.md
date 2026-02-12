# Grafana Beginner's Guide for Orchestra

This guide will help you set up your first monitoring dashboard to visualize how your Job Scheduler is performing.

---

## 1. Login
1. Open your browser and go to: **[http://localhost:3001](http://localhost:3001)**
2. You will see a login screen. Enter these credentials:
   - **Email or username**: `admin`
   - **Password**: `orchestra`
3. Click **Log in**. You might be asked to change the password—you can "Skip" this for now.

---

## 2. Verify Connection (The Data Source)
Before we build anything, let's make sure Grafana can talk to Prometheus (where the data lives).
1. On the left sidebar, click the **Hamburger Menu** if the sidebar is collapsed.
2. Go to **Connections** > **Data sources**.
3. You should see    *   You should now see the satisfying green checkmark!.
   - *If you see it, great! Move to step 3.*

---

## 3. Create Your First Dashboard
Let's create a panel to see **how many workers are currently running**.

1. On the left sidebar, click **Dashboards**.
2. Click the blue **New** button on the top right, then select **New Dashboard**.
3. Click **+ Add visualization**.
4. A modal will appear asking "Select data source". Click on **Prometheus**.
5. You are now in the "Edit Panel" screen. Look for the **Query** section at the bottom.
6. In the text box labeled **Metrics browser** (or just the code editor field), type this key metric:
   ```
   orchestra_active_workers
   ```
7. Click the blue **Run queries** button (or press Shift + Enter).
   - *You should see a graph appear!*
8. **Make it look nice**:
   - On the right-hand side, looking for "Visualizations".
   - Click it and select **Stat** (it looks like a big number).
   - Now you just see the number (e.g., "2" or "3").
9. Click **Apply** (top right corner).

**You have just created your first monitoring panel!**

---

## 4. Add More metrics
To see more data, repeat Step 3 with these queries:

### A. Total Completed Jobs
- **Query**: `orchestra_jobs_completed_total`
- **Visualization**: Stat / Time Series

### B. Failed Jobs
- **Query**: `orchestra_jobs_failed_total`
- **Visualization**: Stat (Change color to Red in settings for dramatic effect!)

### C. Job Duration (How long tasks take)
- **Query**: 
  ```promql
  rate(orchestra_job_duration_seconds_sum[5m]) / rate(orchestra_job_duration_seconds_count[5m])
  ```
- **Visualization**: Time series

---

## 5. Save Your Dashboard
1. Click the **Save** icon (disk symbol) at the very top right of the page.
2. Give it a name: `Orchestra Health`.
3. Click **Save**.

Now you can always come back to this page to check on your system!

---

## Troubleshooting: No Green Checkmark for Prometheus?

If you see a red error instead of a green checkmark when testing the connection, try these steps:

### 1. Check if Prometheus is Running
1. Open a new terminal.
2. Run: `docker-compose ps`
3. Look for `orchestra-prometheus` in the list. It should say **Up**.
   - *If it's missing or exited*: Run `docker-compose up -d prometheus`.

### 2. Verify the Connection URL
Grafana is running inside a Docker container, so it cannot see "localhost". It must use the internal Docker network name.

1. Go to **Connections** > **Data sources** > **Prometheus**.
2. Scroll down to the **Connection** section.
3. Finds the **Prometheus server URL** field.
4. **Correct Value**: `http://prometheus:9090`
   - *If it says `http://localhost:9090`, that is WRONG for Docker.*
5. Scroll to the bottom and click **Save & test**.

### 3. Network Issues
If the URL `http://prometheus:9090` still fails:
1. Ensure both containers are on the same network (`orchestra-net`).
2. Restart everything to force network reconnection:
   ```bash
   docker-compose down
   docker-compose up -d
   ```
