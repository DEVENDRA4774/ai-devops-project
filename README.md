# AI-Powered Self-Healing DevOps Pipeline

A CI/CD pipeline that doesn't just deploy code — it thinks. Every pull request gets scored for deployment risk by an LLM before merge, and when the app breaks in production, an AI agent diagnoses the problem from logs/metrics and fixes it automatically, without a human getting paged.

I built this to combine two things: solid DevOps fundamentals (CI/CD, custom networking, monitoring) and applied AI (using an LLM as a reasoning layer inside real infrastructure, not just a chatbot).

## Why This Exists

Most beginner DevOps projects stop at "push code, it deploys." This project adds two things most tutorials skip:

1. **A pre-deploy AI risk gate** — before code merges, an LLM reads the actual diff and rates how risky the change is, with a one-line reason. High-risk changes get flagged for human review; trivial ones pass through.
2. **A post-deploy AI self-healing agent** — when CloudWatch detects trouble (high CPU, failed health checks), a Lambda function pulls context, asks an LLM to diagnose the cause, and decides whether to restart, roll back, or just alert — then logs its reasoning.

Every diagnosis in the incident log is generated live by the LLM during a real Lambda run, not hardcoded.

## Architecture

```mermaid
flowchart TD
    Dev[Developer pushes PR] --> Gate{AI Risk Gate<br/>LLM scores diff}
    Gate -- Low Risk --> AutoMerge[Auto-merge + Deploy]
    Gate -- High Risk --> Manual[Flag for human review]
    Manual -->|Approved| AutoMerge

    AutoMerge --> Deploy[GitHub Actions deploys<br/>to EC2 via SSH/Docker]
    Deploy --> App[App running on EC2]

    App --> CW[CloudWatch Alarm<br/>CPU threshold]
    CW -->|Breached| SNS[SNS Topic]
    SNS --> Lambda[Lambda: AI Self-Healing Agent]

    Lambda --> LLM[Ask LLM to diagnose + recommend action]
    LLM --> Decision{AI Decision}

    Decision -- restart --> SSM[SSM restarts container]
    Decision -- alert_only --> Skip[No action, just log]

    SSM --> DB[Write incident to DynamoDB]
    Skip --> DB
```

## Tech Stack

| Layer | Tool | Why |
|---|---|---|
| Compute | AWS EC2 (t2.micro) | Free-tier server running the app |
| Networking | Custom VPC + IGW + route table | Built manually, not the default VPC |
| CI/CD | GitHub Actions | Auto-deploy on push, AI review on PR |
| AI reasoning | Groq API (Llama 3.3 70B) | Fast, free-tier LLM for risk scoring and diagnosis |
| Monitoring | CloudWatch Alarms + SNS | Detects trouble, triggers the agent |
| Agent runtime | AWS Lambda (Python) | Serverless, event-driven |
| Remote execution | AWS Systems Manager (SSM) | Lets Lambda run commands on EC2, no SSH keys needed |
| Incident log | DynamoDB | Stores every AI decision as an audit trail |

## What's Actually Running

- A small Node/Express app on EC2, dockerized, deployed automatically on every push to `main`.
- A GitHub Actions workflow that scores every PR's diff for deployment risk before merge.
- A CloudWatch alarm watching CPU usage, wired through SNS to a Lambda function.
- The Lambda function reads alarm context, asks an LLM to diagnose it, decides whether to restart via SSM, and logs the reasoning to DynamoDB.

## Proof It Works

Screenshots are in `docs/screenshots/`.

![EC2 instance running](docs/screenshots/ec2-running.png)
*EC2 instance in a custom VPC, running state.*

![App health check](docs/screenshots/health-check.png)
*Live `/health` endpoint responding OK.*

![CI/CD deploy success](docs/screenshots/deploy-success.png)
*GitHub Actions deploy workflow — green run.*

![AI Risk Gate verdict](docs/screenshots/ai-risk-gate-log.png)
*LLM-generated risk verdict on a real pull request.*

![CloudWatch alarm](docs/screenshots/cloudwatch-alarm.png)
*Alarm in "In alarm" state after a CPU stress test.*

![Lambda test success](docs/screenshots/lambda-test-success.png)
*Lambda execution succeeding end-to-end.*

![DynamoDB incidents](docs/screenshots/dynamodb-incidents.png)
*Real incidents logged by the AI agent — diagnosis, action, and reason generated live.*

## Setup

Full step-by-step build instructions (exact AWS console settings, IAM policies, code) are in `docs/Implementation_Part1_Infra_CICD.md` and `docs/Implementation_Part2_AIAgent_Monitoring.md`.

## What I'd Improve Next

- Add a small dashboard (S3 + API Gateway) to visualize incident history instead of reading it from the DynamoDB console.
- Move to Terraform for infrastructure instead of manual console setup.
- Tighten IAM policies to specific resource ARNs instead of `*`.
- Add retry/backoff logic around the Groq API call for reliability.

## The Pitch

I built a self-healing DevOps pipeline where an AI agent monitors production alarms, reads context, diagnoses the root cause using an LLM, and automatically restarts or rolls back the service — then logs its reasoning and notifies the team. On the CI side, an AI risk gate scores every pull request before merge, so risky changes get flagged for human review automatically.
