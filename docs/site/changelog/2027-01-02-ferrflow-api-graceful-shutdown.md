---
title: 'FerrFlow API: requests are no longer cut during deploys'
summary: 'The hosted API now drains in-flight requests when it receives SIGTERM, instead of being killed at the end of the grace period.'
date: 2027-01-02T10:00:00Z
product: ferrflow
type: fix
prLink: https://github.com/FerrLabs/FerrFlow/pull/1696
---

Kubernetes stops a pod with SIGTERM, but the API only listened for Ctrl-C. Every rollout waited out the termination grace period, then cut the requests still in flight, token exchanges included.

The API now shuts down on SIGTERM as well: it stops accepting connections, finishes the requests it already has, and exits.
