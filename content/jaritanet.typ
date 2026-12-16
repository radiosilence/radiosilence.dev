#import "article.typ": *

One `pulumi up` creates the VPS, installs k3s, and deploys into the cluster it just built: DNS, TLS, OIDC clients, network policy, metrics, and every app, all in TypeScript. The host runs k3s, tailscaled, and sshd, and the rest is workloads.

The node at home is behind NAT with nothing forwarded, so node-to-node traffic rides the tailnet. Cilium is the CNI.

= Deploys

Apps live in their own repos and publish an image plus a typed Pulumi package describing how they run. jaritanet pins versions, a scheduled workflow bumps the pins, and CI applies them. A pull request gets a preview of what would change.

Secrets are in 1Password. CI holds one token, which can read one vault, and the repo is public.

= Port 443

Xray (VLESS-REALITY) owns the port. Anything that doesn't authenticate, active probes included, falls through to Traefik, so the cover site is the real site with its real certificate. Hysteria2 has the UDP side. VPN clients resolve through unbound over DoT.

Roles are enforced at the gateway, not in the client profile.

= Patching

The VPS checks for security updates every two hours and reboots when one needs it. New kernels get one trial boot and are only kept if Cilium reports healthy within fifteen minutes, because one of them once booted fine and left Cilium unable to load.

= Monitoring

Each node scrapes itself and remote-writes to VictoriaMetrics, with a 512 MB buffer for when my home connection drops. Grafana opens on the things that have broken before: USB disks, memory ceilings, the uplink, certificates.

Media is btrfs RAID1 with a monthly scrub and nightly read-only snapshots. It's all in one house, so that isn't a backup.
