# KubeLab

[![Checks](https://github.com/vinpuj/kubelab/actions/workflows/checks.yml/badge.svg?branch=main)](https://github.com/vinpuj/kubelab/actions/workflows/checks.yml)
[![License](https://img.shields.io/github/license/vinpuj/kubelab)](LICENSE)
[![Good first issues](https://img.shields.io/github/issues/vinpuj/kubelab/good%20first%20issue)](https://github.com/vinpuj/kubelab/contribute)

**Learn Kubernetes by breaking a cluster and watching it recover.** Delete a pod, take a worker offline or deploy a new version. Follow the requests on the map and read the event log to see what happened.

**[Launch KubeLab](https://vinpuj.github.io/kubelab/)** · [Download offline HTML](https://github.com/vinpuj/kubelab/raw/refs/heads/main/docs/index.html) · [Ask a question](https://github.com/vinpuj/kubelab/issues/1) · [Find a first issue](https://github.com/vinpuj/kubelab/contribute)

KubeLab runs entirely in your browser. No account, cloud bill, credentials or Kubernetes installation required. To work offline, open the downloaded HTML file in a browser.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="media/playground.png">
  <img src="media/recovery.gif" alt="Deleting a frontend pod removes its service endpoint. A replacement starts and becomes ready on the cluster map.">
</picture>

## Choose a learning path

| Try this | What to watch |
| --- | --- |
| Follow a request | Trace traffic from Ingress through a Service to a pod and its container. |
| Self-healing | Compare the deleted pod’s ID with the replacement in the log. |
| Scale with demand | Raise traffic and compare the two apps in Metrics. |
| Survive an outage | Predict where the scheduler will place replacements. |

Ready to experiment? Switch to **Advanced** for manual replica counts, version labels and CPU targets. Try the three **Challenges** to ship an app, handle peak traffic and recover on one worker.

## Join the project

You can improve KubeLab without running a real cluster. [Write a glossary](https://github.com/vinpuj/kubelab/issues/2), [test an autoscaling limit](https://github.com/vinpuj/kubelab/issues/4) or [improve an empty state](https://github.com/vinpuj/kubelab/issues/5). Check each issue for work in progress.

[Contribution guide](CONTRIBUTING.md) · [Roadmap](ROADMAP.md) · [Open tasks](https://github.com/vinpuj/kubelab/labels/help%20wanted) · [Report a bug or propose a lesson](https://github.com/vinpuj/kubelab/issues/new/choose)

## Run locally

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Run `npm test` to check the simulation and `npm run build` to generate a static site in `dist/`. For offline use, open `dist/KubeLab.html` directly in a browser.

Run `npm run build:pages` to rebuild the standalone GitHub Pages file in `docs/index.html`. The [contribution guide](CONTRIBUTING.md) covers automated browser checks.

## First experiment

New to Kubernetes? Keep the [pocket glossary](GLOSSARY.md) handy as you explore the map.

1. Click a purple cube to inspect a frontend pod. Click its white box to inspect the container.
2. Choose **Kill pod** and delete that replica. Watch the endpoint disappear and look for the scheduler entry in **Event log**.
3. Open **Metrics**. Enable **Autoscale** for frontend and raise traffic to 900 req/s. Compare CPU and replica counts for the two services.
4. Switch to **Advanced** to see pod versions, change the autoscaler target or edit the replica count from a service while autoscaling is off.

The **Tutorials** and **Challenges** menus offer guided and independent exercises. Starting an exercise or reloading resets the cluster.

## Simulation model

- The lab has three workers, up to four apps and one container per pod. Each app gets a Deployment, Service and Ingress path. Requests split equally among paths, then among ready endpoints.
- Each ready pod serves up to 100 requests per second with a 100m CPU request. CPU is a linear estimate capped at 100%, and is unavailable when no pods are ready. Overflow requests are dropped. Animated dots indicate routing, not packet counts.
- Every simulated second each Deployment can add or remove one pod. The scheduler favors spreading replicas across healthy nodes. Startup takes three ticks. A rolling update allows one extra pod and waits for readiness before retiring an old replica.
- Node failure immediately evicts affected pods. Real clusters have detection and eviction delays. Workers here have unlimited placement capacity. Restoring a worker does not move existing pods back.
- Every four ticks the simplified HPA divides offered requests per second by target throughput per pod, rounds up and clamps to 1–9. It pauses during rollouts. Real Kubernetes uses sampled metrics, tolerance and stabilization policies. The lab omits a real API server, networking and container runtime.

### Why 900 req/s gives seven frontend replicas

Start with the two original apps, enable **Autoscale** for frontend and leave
its CPU target at 65%. Set traffic to 900 req/s. Half the traffic goes to each
app, so frontend receives 450 req/s.

In this model, a pod serving 65 req/s uses 65% CPU. The autoscaler divides
450 by 65, which gives about 6.92, then rounds up to seven replicas. It checks
every four ticks. New pods still need time to start, so wait for **Metrics** to
show seven ready frontend replicas and about 64% CPU per pod.

Backend also receives 450 req/s, but its autoscaler is off. It stays at three
replicas. Metrics shows 100% CPU and 300 req/s served for backend. The remaining
150 req/s are dropped.

This is a throughput shortcut for the lesson. Real Kubernetes HPA compares
measured CPU usage with the pods' CPU requests and the target utilization;
it does not divide incoming requests per second by the CPU percentage.
See the [Kubernetes HPA documentation](https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/).

## Community and license

Follow our [code of conduct](CODE_OF_CONDUCT.md). Report vulnerabilities [privately](SECURITY.md).

Project code and documentation use the [MIT License](LICENSE). Bundled dependencies retain their [own licenses](public/THIRD-PARTY-NOTICES.txt). KubeLab is an independent educational project. Kubernetes is a trademark of The Linux Foundation. No endorsement is implied.
