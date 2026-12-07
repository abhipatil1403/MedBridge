# Put Agent Operations online

The portal stays on Vercel. One always-on Linux server runs the dashboard, background worker and Caddy HTTPS proxy. All existing jobs, settings and reviewed actions stay in the same Supabase project; no second database or data migration is needed for the move.

## 1. Create the server and hostname

A straightforward starting point is a **DigitalOcean Basic Droplet, 2 GB RAM, 1 vCPU**, using the **Docker 1-Click** image. The listed base price is **US$12/month**, checked 8 December 2026; taxes, domain registration, backups and optional model/email usage are separate. This is a starting size for the current bounded workload, not a capacity guarantee. Check the checkout price before creating it. The server needs routine OS updates and monitoring.

- [Current server pricing](https://www.digitalocean.com/pricing/droplets)
- [Docker image and first SSH connection](https://docs.digitalocean.com/products/marketplace/catalog/docker/)

Use a region near the existing Supabase project. Add your SSH key during creation. In the cloud firewall, allow SSH port 22 from your IP, and HTTP/HTTPS ports 80/443 publicly. Do not expose port 4100; the dashboard is reachable through Caddy only. The worker has no public port.

Use a hostname you control, for example `agents.your-domain.com`. At its DNS provider, add an **A record** named `agents` pointing to the server's public IPv4 address. Only add an AAAA record if the server's IPv6 is configured. A `vercel.app` hostname cannot be repointed to your Docker server. You can keep the website's current Vercel address while using a separate domain for agents.

Caddy obtains and renews the HTTPS certificate once the hostname resolves correctly and ports 80/443 are reachable. [Official HTTPS prerequisites](https://caddyserver.com/docs/quick-starts/https)

## 2. Select the published image

In GitHub → MedBridge → Actions → **Agent operations**, select a successful run of the revision you want. Both `verify` and `publish` must be green. Copy the full 40-character commit SHA. The image is:

```text
ghcr.io/abhipatil1403/medbridge/agent-ops:FULL_COMMIT_SHA
```

Dashboard and worker must use the same SHA. Production Compose requires an explicit tag. Do not deploy a failed or still-publishing revision.

## 3. Prepare the private production configuration on your laptop

In PowerShell, open the project's `agent-ops` directory. With Node 22 installed, run the following with your actual hostname and published SHA:

```powershell
node scripts/configure-production.mjs --domain=agents.your-domain.com --image=FULL_COMMIT_SHA
```

This reads the existing local `.env` and creates an ignored **`.env.production`**. It preserves the Supabase connection and optional model/reconciliation credentials, sets the public HTTPS URL, generates a new production session secret, and keeps email delivery disabled. It does not print secrets or overwrite an existing file. For a subsequent deployment, update only `AGENTOPS_IMAGE_TAG` in the server's existing private `.env`; preserve its session secret.

If the local `.env` has not been created, copy `.env.example` and fill the required Supabase credentials first. Do not put credentials in Git, screenshots or chat. SMTP credentials configured in Vercel are not automatically available to this separate system.

## 4. Upload and start the stack

Replace `SERVER_IP` below with the server's actual address. First create a private deployment directory:

```powershell
ssh root@SERVER_IP "install -d -m 700 /opt/medbridge-agents"
scp compose.production.yaml Caddyfile root@SERVER_IP:/opt/medbridge-agents/
scp .env.production root@SERVER_IP:/opt/medbridge-agents/.env
ssh root@SERVER_IP
```

Then, in the Linux SSH terminal:

```bash
cd /opt/medbridge-agents
chmod 600 .env
docker version
docker compose version
docker compose -f compose.production.yaml config --quiet
docker compose -f compose.production.yaml pull
docker compose -f compose.production.yaml up -d
docker compose -f compose.production.yaml ps
```

If pulling reports `denied`, sign in using a GitHub account allowed to read the package:

```bash
docker login ghcr.io -u YOUR_GITHUB_USERNAME
```

At the password prompt, use a GitHub token with `read:packages`, then retry `pull` and `up -d`. Do not use the account's normal password. Keep any registry credential on this host private.

The Docker 1-Click image should already provide Compose. If the version check fails, follow the [official Linux Compose plugin installation](https://docs.docker.com/compose/install/linux/) before continuing.

## 5. Verify the public system and connect the portal

Open `https://agents.your-domain.com` and sign in with an active **MedBridge administrator** account. Patient, doctor and partner accounts cannot enter this operations console. The website and agents have separate sign-in sessions.

Check these before switching off your laptop's worker:

1. `https://agents.your-domain.com/health` returns success over HTTPS.
2. `docker compose -f compose.production.yaml ps` shows dashboard and worker healthy.
3. The dashboard says **Worker connected**. Agent team shows the intended agents enabled; Settings is not globally paused.
4. Queue one Quality supervisor run. Run history should progress from queued to succeeded. Inspect errors if it fails.
5. Open a review and its portal destination. Editing/refreshing must leave it proposed. Only approve an actual message you intend to deliver.

In **Vercel → MedBridge → Settings → Environment Variables → Production**, set:

```text
AGENTOPS_DASHBOARD_URL=https://agents.your-domain.com
```

Redeploy the portal. Its **Admin → Agent operations** button will open the public dashboard.

After the production worker is healthy, in your laptop's `agent-ops` directory run:

```powershell
docker compose stop worker
```

The shared database and atomic claims support concurrent workers, but running only the server worker keeps local testing separate from everyday operations. Jobs continue online when your laptop is off. The dashboard can be closed without stopping the worker.

## 6. Give the agents useful work

- **Agent team:** schedules are automatic while agents are enabled and the global system is not paused. Use Run now for a manual run.
- **Review inbox:** read the recipient, destination and exact draft. Refresh outdated case drafts, edit if needed, then approve or reject. A case reply posts in the case conversation; it is not an email.
- **Source registry / Evidence library:** verify access terms and request limits; review collected evidence before accepting it for content drafting.
- **Outreach desk:** add real eligible contacts with a permission reference, create a relevant campaign and activate it. Drafts still need individual approval. Email remains disabled until the sender, SMTP credentials and campaign rules are configured on this server.
- **Content studio:** create a brief after accepting suitable evidence. Review the draft, citations and claims before publication.
- **Finance watch:** existing consultation data and recorded obligations are monitored. Gateway reconciliation needs the matching Razorpay credentials. Agents do not collect, capture, refund or transfer money.

## Updates, logs and recovery

For a new release, change `AGENTOPS_IMAGE_TAG` in the server's private `.env` to a successfully published full SHA, then run:

```bash
docker compose -f compose.production.yaml pull
docker compose -f compose.production.yaml up -d
docker compose -f compose.production.yaml ps
```

When changing environment values, use `up -d --force-recreate`; `restart` alone does not load changed environment values.

```bash
docker compose -f compose.production.yaml logs --tail 50 dashboard worker https
```

If HTTPS fails, verify DNS, firewall and Caddy logs. If a worker is offline, inspect its configuration and database connectivity. If a review is blocked, inspect its displayed reason; do not bypass the revision or current-context checks. A deleted case cannot receive a reply.

To roll back application code, restore the previous known-good image SHA and run `pull` / `up -d`. Keep the private environment file, Caddy volumes and existing Supabase backups. Do not run `down -v`: that removes the proxy's certificate storage. Database restores must keep action receipts and portal effects at the same restore point to preserve delivery history.
