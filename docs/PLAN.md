# Implementation plan

The first use case is a checkout that depends on an email service. A developer should be able to switch off email, change its dependency type and compare the two outcomes.

| Stage | Acceptance check |
| --- | --- |
| Simulation | Trace required links, stop at optional links and terminate on a cycle. |
| API and storage | Save and reopen a diagram. Reject invalid links and stale updates. |
| Editor | Add, move, connect, rename and remove services. |
| Comparison | Save the same outage twice with different links. Preserve the first result. |
| Verification | Run the Node and browser suites. Check the interface at two viewport sizes. |

Keep the first version local. No live infrastructure access is needed.
