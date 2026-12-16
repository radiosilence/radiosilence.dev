#import "article.typ": *

One `pulumi up` creates the VPS, installs k3s on it, reads the kubeconfig back, and deploys everything into the cluster it just built. It's all TypeScript: DNS, TLS, OIDC clients, network policy, metrics, and every app. The box itself runs k3s, tailscaled, and sshd, and the rest is workloads.

The second node is a Dell OptiPlex at home behind NAT with nothing forwarded. It joins over Tailscale, and Cilium does the networking.

= Deploys

Apps live in their own repos and publish an image plus a typed Pulumi package describing how they run. jaritanet pins versions, a scheduled workflow bumps the pins, and CI applies them. A pull request gets a preview of what would change.

Secrets are in 1Password. CI holds one token, which can read one vault, and the repo is public.

= Port 443

Xray owns the port and decides per connection. A valid VPN client is proxied, and everything else (a visitor, or a censor's probe) is relayed to Traefik, so the cover site is the real site with its real certificate. Hysteria2 runs beside it over UDP. VPN clients resolve through unbound over DoT.

Roles are enforced at the gateway, so editing your profile doesn't get you anywhere.

= Patching

The VPS checks for security updates every two hours and reboots when one needs it. New kernels get one trial boot and are only kept if Cilium reports healthy within fifteen minutes, because one of them once booted fine and left Cilium unable to load.

= Monitoring

Each node scrapes itself and remote-writes to VictoriaMetrics, with a 512 MB buffer, so when my home connection drops the graphs fill in afterwards. Grafana opens on the things that have broken before: USB disks, memory ceilings, the uplink, certificates.

Media is btrfs RAID1 with a monthly scrub and nightly read-only snapshots. It's all in one house, so that isn't a backup.
