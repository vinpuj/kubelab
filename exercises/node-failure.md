# Five-minute exercise: node failure

**Goal:** see how the control plane reacts when a worker node stops reporting, and how the scheduler places replacement Pods.

## Setup (1 minute)

Open KubeLab and start from a healthy cluster: at least two worker nodes in the Ready state and a Deployment with at least two replicas spread across them. Note which node each Pod is running on in the Pods view.

## Predict (1 minute)

Before changing anything, write down your answers:

1. What state will the failed node show?
2. Will the Pods on that node keep running, move, or disappear?
3. How many replicas will be Ready while the node is down?

## Break it (1 minute)

Select a worker node that is running at least one Pod and use the node's kill/fail control to simulate the node going down. Do not delete the Deployment or scale it.

## Observe (1 minute)

Watch the Nodes and Pods views and compare with your predictions:

- The node should stop reporting Ready (NotReady/unknown) once its heartbeats stop.
- Pods on the failed node are eventually evicted and the Deployment controller creates replacements.
- Replacement Pods are scheduled only onto nodes that are still Ready, subject to their remaining capacity.

If replacements stay Pending, check whether the surviving nodes have enough free CPU/memory — that is a capacity limit, not a scheduler failure.

## Discuss (1 minute)

- Why does Kubernetes wait before evicting Pods instead of reacting instantly? (Brief network blips should not cause mass rescheduling.)
- What would change with only one worker node?
- Which of your predictions was wrong, and what does that say about the control loop: desired state vs. actual state?

## Reset

Bring the node back (or reset the scenario) and confirm the cluster returns to all nodes Ready with the full replica count running.
