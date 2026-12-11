# Oracle Always Free: MedBridge agent deployment

This keeps the existing Node/Docker architecture. The website stays on Vercel and the database stays in the existing Supabase project. The Oracle server runs the dashboard, worker and Caddy. No Cloudflare port is required.

## Cost boundaries

Keep the Oracle account on **Free Tier**; do not upgrade to Pay As You Go. Oracle states that the verification card is not charged unless you elect to upgrade. Verification can create a temporary authorization hold. Use only resources marked Always Free, not merely covered by promotional trial credits. Always Free is subject to capacity availability and idle reclamation; it is not an uptime guarantee.

As checked against Oracle's current documentation, Free Tier A1 allocations total at most **2 OCPUs and 12 GB RAM** across the tenancy; boot and block storage total **200 GB** across the tenancy in the home region. Existing resources count. This guide uses one **1 OCPU / 6 GB** A1 VM and a **50 GB** boot volume, leaving headroom. Do not follow older guides recommending 4 OCPUs / 24 GB for a Free Tier account.

Hosting within those allowances can cost zero. Supabase, Vercel, model APIs, email and other third-party services have their own plans and quotas. This guide does not make paid third-party usage free. Keep email disabled initially and configure a low model budget. Budget alerts are notifications, not hard billing caps.

References: [Always Free resources](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm), [account/payment conditions](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier.htm), [verification](https://www.oracle.com/cloud/free/faq/).

## 1. Publish the ARM image

The GitHub workflow now publishes both `linux/amd64` and `linux/arm64`. Push the hosting additions from PowerShell in the repository root:

```powershell
git add .github/workflows/agent-operations.yml agent-ops/ORACLE-HOSTING.md
git commit -m "deploy: support Oracle ARM hosting and document Always Free setup"
git push origin main
git rev-parse HEAD
```

Wait for that revision's Agent operations `verify` and `publish` jobs to succeed. Save its full 40-character SHA. An earlier x86-only image will not run on A1. Both services must use the same newly published SHA. Publishing the ARM image is the compatibility check; no ARM build is claimed until CI succeeds.

## 2. Create the Oracle account

Use [Oracle Cloud Free](https://www.oracle.com/cloud/free/). Enter your own details, verify email/phone and complete card verification. Select a home region with a practical location for your existing Supabase project. Always Free compute must be created there; home-region choice matters. Keep the account on Free Tier after the promotional trial ends.

## 3. Create one free VM

In Oracle Console, open **Compute → Instances → Create instance**. UI labels can vary; use these settings:

| Setting | Value |
|---|---|
| Name | `medbridge-agents` |
| Placement | Home region; an availability domain with A1 capacity |
| Image | Canonical Ubuntu 24.04 LTS, ARM-compatible platform image |
| Shape | `VM.Standard.A1.Flex`, marked Always Free eligible |
| OCPUs | `1` |
| Memory | `6 GB` |
| Capacity type | On-demand Always Free eligible; not a paid/reserved capacity option |
| Boot volume | `50 GB`; default eligible performance settings |
| Networking | New VCN and public subnet, with internet gateway and internet route |
| Public IPv4 | Assign an ephemeral public IPv4 address |
| SSH | Generate a key pair and download the private/public keys, or supply your own public key |

Save the private key locally; never upload it to Git or paste it into chat. Check the tenancy-wide totals and Always Free eligibility before creating. Avoid extra volumes, Marketplace subscriptions, NAT gateways, load balancers and paid backup policies. If a price or resource classification is unclear, verify it before creation rather than assuming trial credit means permanently free.

If A1 is out of capacity, try another availability domain in the same home region or wait. Do not select a paid shape or upgrade the account as a workaround. Once Running, copy the public IPv4 address and SSH username; Ubuntu platform images use `ubuntu`.

## 4. Open the web ports

From the VM, open its VNIC/subnet and the attached **security list** (or an attached NSG). Retain SSH TCP 22 from your own public IP `/32`. Add **stateful ingress** from `0.0.0.0/0` for TCP destination ports `80` and `443`; source ports remain All. Preserve the default outbound internet rules. Do not expose 4100 or database ports.

On OCI Ubuntu, also permit the host firewall without enabling UFW or flushing existing rules. After SSH connection, run:

```bash
sudo iptables -I INPUT 1 -p tcp -m multiport --dports 80,443 -m conntrack --ctstate NEW -j ACCEPT
sudo netfilter-persistent save
```

If `netfilter-persistent` is missing, install its persistence package, then save:

```bash
sudo apt-get update
sudo DEBIAN_FRONTEND=noninteractive apt-get install -y iptables-persistent
sudo netfilter-persistent save
```

Do not disable the firewall. Oracle documents issues with enabling UFW on platform Ubuntu images: [Compute known issues](https://docs.oracle.com/en-us/iaas/Content/Compute/known-issues.htm).

## 5. Obtain a free DNS name

Use an existing domain if you have one. For a zero domain-purchase cost, [DuckDNS](https://www.duckdns.org/) provides free subdomains. Sign in, select an available name such as `your-unique-medbridge`, set its IPv4 to the Oracle public IP and save. The result is `your-unique-medbridge.duckdns.org`. Do not share the DuckDNS account token.

Check from laptop PowerShell:

```powershell
Resolve-DnsName your-unique-medbridge.duckdns.org -Type A
```

Continue when it resolves to the VM. Keep IPv6 empty unless you configured IPv6. Update DNS if Oracle later changes your public IP. Caddy obtains HTTPS automatically; DuckDNS availability and certificate issuance are external dependencies.

## 6. SSH and install Docker

On the laptop, replace the key path and IP. `IdentitiesOnly` selects that key explicitly:

```powershell
ssh -o IdentitiesOnly=yes -i "C:\Users\Lenovo\Downloads\YOUR_ORACLE_PRIVATE_KEY.key" ubuntu@SERVER_IP
```

Verify the first-connect host fingerprint against Oracle console information where available. If OpenSSH rejects local key permissions, restrict that key file's Windows permissions to your user rather than making it readable to everyone.

On the Ubuntu server:

```bash
uname -m
sudo apt-get update
sudo apt-get install -y ca-certificates curl
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
```

`uname -m` should print `aarch64`. Add Docker's official Ubuntu repository:

```bash
sudo tee /etc/apt/sources.list.d/docker.sources > /dev/null <<EOF
Types: deb
URIs: https://download.docker.com/linux/ubuntu
Suites: $(. /etc/os-release && echo "$VERSION_CODENAME")
Components: stable
Architectures: $(dpkg --print-architecture)
Signed-By: /etc/apt/keyrings/docker.asc
EOF

sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo systemctl enable --now docker
sudo docker version
sudo docker compose version
install -d -m 700 ~/medbridge-agents
```

These steps follow [Docker's Ubuntu installation instructions](https://docs.docker.com/engine/install/ubuntu/). A fresh Ubuntu platform image is assumed; do not remove unrelated packages on an existing server. Apply the host firewall step above as well.

## 7. Prepare private configuration on the laptop

Open a separate laptop PowerShell window. Keep the SSH terminal open.

```powershell
Set-Location "F:\ALL\ABHI\VIT\INDUSTRY PROJECT\MedBridge\Project 2.0\agent-ops"
if (-not (Test-Path ".env")) { Copy-Item ".env.example" ".env" }
notepad .env
```

Privately fill/check `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` for the existing migrated project, and `MEDBRIDGE_PORTAL_URL` for the actual website. Add `GROQ_API_KEY` only for your intended model account; its usage is separate from Oracle hosting. The server needs its own credentials; Vercel environment variables are not automatically transferred.

Generate the production environment using the free DNS name and the new ARM-compatible published SHA:

```powershell
node scripts/configure-production.mjs --domain=your-unique-medbridge.duckdns.org --image=FULL_COMMIT_SHA --output=.env.oracle
```

The helper writes a private file, sets HTTPS and creates a production session secret. It preserves model configuration and leaves email disabled. If `.env.oracle` already exists, review/update its hostname, URLs and image tag privately instead of deleting it or regenerating its session secret. Environment files are ignored by Git.

## 8. Upload three files

From the same laptop directory:

```powershell
scp -o IdentitiesOnly=yes -i "C:\Users\Lenovo\Downloads\YOUR_ORACLE_PRIVATE_KEY.key" compose.production.yaml Caddyfile ubuntu@SERVER_IP:medbridge-agents/
scp -o IdentitiesOnly=yes -i "C:\Users\Lenovo\Downloads\YOUR_ORACLE_PRIVATE_KEY.key" .env.oracle ubuntu@SERVER_IP:medbridge-agents/.env
```

The destination is the private directory created in the Ubuntu user's home. No source checkout or local database is required on the server.

## 9. Start dashboard, worker and HTTPS

In the SSH terminal:

```bash
cd ~/medbridge-agents
chmod 600 .env
sudo docker compose -f compose.production.yaml config --quiet
sudo docker compose -f compose.production.yaml pull
sudo docker compose -f compose.production.yaml up -d
sudo docker compose -f compose.production.yaml ps
```

For GHCR `denied`, run `sudo docker login ghcr.io -u YOUR_GITHUB_USERNAME` and enter a token with package read access at the password prompt; then retry pull/up. Do not put the token in a command argument. `no matching manifest for linux/arm64` means the selected SHA lacks the ARM image: return to step 1 and use a successful multi-platform publication.

Dashboard/worker should become healthy. Caddy must be running; it has no Compose health check. Diagnose with:

```bash
sudo docker compose -f compose.production.yaml logs --tail=100 dashboard worker https
```

The Supabase renewal migration is already applied if `select public.mb_agent_review_health();` returns version 1. Do not rerun it. A new server connects to the same database; it does not replace it.

## 10. Verify public access and connect the portal

Visit `https://your-unique-medbridge.duckdns.org/health`, then the dashboard at that origin. Sign in with an active MedBridge admin account. Confirm Worker connected, Review renewal guard Configured, and no global pause. Run Quality supervisor manually and confirm its run succeeds. First verify with read-only work; do not approve a real patient reply solely as a deployment test.

In Vercel Production environment variables set `AGENTOPS_DASHBOARD_URL=https://your-unique-medbridge.duckdns.org`, then redeploy the portal. The admin Agent operations link opens the hosted console.

## 11. Enable the agents with real inputs

Enable desired agents and set conservative budgets in Settings. Scheduling follows each agent's configured interval; closing the browser does not stop it.

| Agent | Required input/configuration |
|---|---|
| Quality supervisor | Existing operational data; no model key needed |
| Care enquiries | Current patient case messages; administrative drafts use the local routing path |
| Finance watch | Existing consultation dues or recorded obligations; optional matching Razorpay credentials for read-only reconciliation |
| Partner success | Partner enquiries and business records |
| Source research | Reviewed, permitted source registry entries and allowed hosts |
| Content studio | Accepted evidence, a queued brief and configured drafting model/budget |
| Outreach | Eligible contacts with permission references, an active campaign and configured model/budget |

Only intended messages/publications should be approved. For email, separately configure the existing SMTP settings in the server `.env` and set `AGENTOPS_EMAIL_ENABLED=true` only when ready; recreate services with `sudo docker compose -f compose.production.yaml up -d`. SMTP credentials are not copied by the production helper. Until then, outreach can draft but email delivery stays disabled. An unconfigured agent is not a hosting failure.

After the production worker is verified, stop any laptop worker: `docker compose stop worker` for the local Compose stack, or Ctrl+C for a terminal running `npm run worker`. Leave the Oracle containers running. Keep normal OS updates and Supabase backups in place. Do not generate artificial load to evade Oracle idle-reclamation rules.

For future releases, use a successful multi-platform SHA, update only `AGENTOPS_IMAGE_TAG` in the server's private `.env`, and run pull/up again. Preserve the session secret and Caddy volumes.
