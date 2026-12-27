# KubeLab pocket glossary

[Open KubeLab](https://vinpuj.github.io/kubelab/) and use these six terms
as a guide to the map. You are exploring a browser simulation, not a running
Kubernetes cluster.

| Term | What it means | Try it in KubeLab |
| --- | --- | --- |
| [Cluster](https://kubernetes.io/docs/concepts/architecture/) | A cluster combines a control plane with worker machines that run applications; the control plane manages those machines and their pods. | Click **demo-cluster** above the map to see counts of ready workers and running pods. |
| [Node](https://kubernetes.io/docs/concepts/architecture/nodes/) | A node is a physical or virtual machine where Kubernetes can run pods; the scheduler chooses a suitable node for each new pod. | Click **node-01** on the map to see the pods on that worker. |
| [Pod](https://kubernetes.io/docs/concepts/workloads/pods/) | A pod is Kubernetes' smallest unit of deployment, containing one or more containers that share a network and can share storage. | Click a purple cube, such as **Pod frontend-1**, or choose a ready pod from a Service. |
| [Container](https://kubernetes.io/docs/concepts/containers/) | A container runs an application process from an image in an isolated environment; KubeLab simplifies this to one container per pod. | In the Pod inspector, click **Inspect container** to see the image, port and CPU usage. |
| [Service](https://kubernetes.io/docs/concepts/services-networking/service/) | A Service gives clients a consistent way to reach an application even as its pods change; in the lab it sends requests only to ready pods. | Click **frontend-svc** (labeled **frontend service** for assistive technology) on the map, or choose **/frontend** from the Ingress inspector. |
| [Ingress](https://kubernetes.io/docs/concepts/services-networking/ingress/) | An Ingress describes how HTTP or HTTPS traffic should reach Services, such as by path or hostname; an Ingress controller makes those rules work. | Click **Ingress** at the top of the map to see application paths. |

## Follow a request

1. Open **Tutorials** and choose **Follow a request** to start with a fresh simulated cluster.
2. Click **Ingress**, then the **/frontend** route to open its Service.
3. Choose a ready frontend pod, click **Inspect container**, then **Close** the inspector. The lesson should show **Completed!**.

The simulated controller divides traffic equally across application paths,
then across ready endpoints. Animated dots illustrate routing, not individual
packets. Real Kubernetes uses an actual control plane, networking and
container runtime; these are omitted by the lab.

[Back to the first experiment](README.md#first-experiment)
