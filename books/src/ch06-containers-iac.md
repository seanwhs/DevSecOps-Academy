# Chapter 6 — Containers and Infrastructure as Code

:::frame
What — packaging applications as container images and provisioning environments as reviewable, testable code (Docker, Terraform, Ansible), including the security and compliance checks that belong to both. | Why — "works on my machine" and "we clicked it by hand" are the two biggest sources of environment drift and audit pain. | When — as soon as more than one environment exists — which is always. | How — minimal reproducible images, IaC with reviews and plans, compliance-as-code checks, and the defect taxonomy that keeps declarative code honest.
:::

## 6.1 Containers: Packaging Promise and Practice

A container image bundles your application with its runtime dependencies into a single immutable artifact, so the bytes tested in CI are the bytes running in production. The packaging promise, however, is only as good as the packaging practice. The canonical beginner image is wrong in five ways at once:

```dockerfile
# The wrong way: giant, root, mutable, unversioned, secret-bearing
FROM node:latest
COPY . .
RUN npm install
ENV DB_PASSWORD=supersecret123
CMD ["npm", "start"]
```

```dockerfile
# The right way: pinned base, minimal layers, non-root, no secrets, healthcheck
FROM node:22.14.0-alpine3.21 AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

FROM node:22.14.0-alpine3.21
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --chown=node:node src/ ./src
USER node
HEALTHCHECK CMD wget -qO- http://localhost:3000/health || exit 1
CMD ["node", "src/main.js"]
```

Walk the differences. The base image is pinned to an exact version — `latest` is a contract that someone else's Tuesday can rewrite. Dependencies install from the lockfile with `npm ci`, so the image is reproducible. The multi-stage build keeps dev tools out of the final image; smaller images mean smaller attack surface and faster deploys. The process runs as a non-root user, because a container escape from a root process is a different class of incident than one from `node`. No secrets are baked into layers — they are injected at runtime from a secrets manager. Finally the image itself is scanned (Trivy and Grype are the open-source staples) in the pipeline: an image with a critical OS-library CVE is rejected before it can be tagged, exactly like a vulnerable dependency in Chapter 4.

## 6.2 Infrastructure as Code: Environments Become Code

Infrastructure as Code (IaC) manages servers, networks, databases, and cloud resources through declarative definition files — Terraform across providers, Ansible for configuration, CloudFormation and friends per platform — instead of console clicks. The declaration describes the desired end state; the tool computes the steps from current reality to that state. The payoff is the same as every other code practice in this book: environments are reviewable in pull requests, reproducible from scratch, versioned in Git, and auditable by anyone who can read a diff.

The workflow that makes IaC safe has four beats:

```bash
terraform init          # pin provider versions via a lockfile (yes, IaC has lockfiles)
terraform plan -out=tfplan    # preview every create/modify/destroy — the review artifact
terraform apply tfplan  # execute exactly what was reviewed
terraform destroy      # throw the whole environment away when done (cheap, disposable)
```

`terraform plan` output is the most important document in the whole operation, and it belongs in the pull request like a scanner report: reviewers read "this will replace the production database" as a comment on the change that would have caused it. Environments become disposable — an ephemeral staging environment provisioned per feature branch and destroyed on merge is a well-established pattern, and it dissolves the "staging is subtly broken" problem that DAST in Chapter 5 keeps tripping over.

The defect taxonomy research on IaC ("Gang of Eight") catalogued how declarative code goes wrong; the categories are worth memorizing because pipeline checks map to them: undocumented dependencies between modules, half-migrated attribute changes, incorrect parameter values, missing prerequisites, inconsistent ordering assumptions, unexplained magic values, silent attribute deprecations, and side effects that must run in a specific order. IaC linters (Checkov, tflint, ansible-lint) catch several classes mechanically; a review checklist catches the rest.

## 6.3 Compliance as Code

In regulated industries, the audit conversation traditionally begins with screenshots and ends with exhausted engineers exporting evidence by hand. Compliance-as-code replaces the scramble: the same policy checks you run in CI are the evidence. If your Terraform disallows public S3 buckets, encrypts volumes, and tags resources with owner and data-classification labels, then the check that verifies those rules is simultaneously a security control and an audit artifact. Open-source policy engines — Open Policy Agent with Rego policies, Checkov, or cloud-native config scanners — express rules like these:

```yaml
# checkov policy (excerpt): no public buckets, encryption required, tags required
policy:
  id: MERL-S3-002
  title: "S3 buckets must be private and encrypted"
  resource_types: [aws_s3_bucket]
  checks:
    - attribute: public_access_block.block_public_acls
      equals: true
    - attribute: server_side_encryption_configuration exists
  failure: ERROR   # gate: blocked merge, not a warning
```

The deep benefit is not the individual checks; it is the loop. A control is a policy; a policy is a file; a file is reviewed, versioned, and testable like all code in Chapter 2. When the auditor asks "show me that production data is encrypted at rest," the answer is the policy file, the CI run that enforced it on every change since last audit, and the plan diff from each apply — evidence produced as a side effect of shipping, not as a two-week archaeology project.

## 6.4 Drift: When Reality Stops Matching Code

IaC's quiet enemy is drift — the gap between declared state and running reality. Someone hot-patched a security group during an incident at 3 a.m. and never back-ported it; a cloud team member "just quickly" resized an instance in the console; a provider auto-upgraded a managed database. Each change is individually reasonable and collectively fatal to the model, because the next `terraform apply` will "fix" reality by reverting the hot-patch — mid-production, with confidence. Defenses, cheapest first: make the console read-only for routine changes (break-glass roles exist for emergencies and log loudly); run nightly `plan` jobs that alert on any drift; and treat emergency hot-patches as tech debt with a mandated follow-up PR back-porting the change to code. The workbook's architecture worksheet walks through a drift scenario in detail.

:::pitfall Pitfall Trap
The Snowflake Environment. A "temporary" staging environment was hand-built three years ago; everyone is afraid to touch it. Its configuration exists nowhere except the machine itself, its TLS certificate is renewed by a person who remembers to do it, and nobody knows whether it matches production — so DAST results from it prove nothing and rollbacks do not exist. Fix: treat the rebuild-from-code capability as the definition of a real environment; any environment that cannot be destroyed and recreated from a repository is not an environment, it is a pet, and pets get sick.
:::

## 6.5 What Good Looks Like

- Images: pinned, minimal, non-root, secret-free, scanned, and digested — one build promoted everywhere (Chapter 3's rule).
- IaC: every environment rebuildable from a repository; plans reviewed in PRs; drift alarms on nightly plans.
- Compliance: controls expressed as policy files with CI evidence attached automatically.
- Access: routine console changes disabled; break-glass paths logged and reviewed.

:::concept Key Concept
Containers make artifacts immutable; IaC makes environments reproducible; compliance-as-code makes audits evidence-producing side effects of normal work. Together they collapse the "special snowflake" failure surface — every environment and artifact becomes a reviewed, versioned, disposable thing the pipeline can rebuild and verify without faith.
:::
