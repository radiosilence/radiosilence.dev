#import "article.typ": *

rsync puts everything down one SSH connection, so on a bad link one stalled stream stalls the lot. `mza` cuts the data into hashed pieces and moves them over several connections. A stall costs a share of the rate, and a piece is either verified or fetched again.

= Losing the connection

Either end can sleep, drop off, or move to another network halfway through. On the host the transfer runs detached from SSH and waits up to a day for you to come back. A file is renamed into place once all its pieces check out, so you never get half of one.

= Nothing to install

The host needs SSH and nothing else. If it hasn't got a matching `mza` it's sent one, as in the run above, from a Mac to a Linux box on ARM. Data goes over TLS 1.3 with certificates pinned through SSH, or through SSH itself when the port can't be reached.

= Speed

On a good link rsync is slightly quicker: 106 MB/s to 104 between two Linux hosts over Tailscale.

The same engine shares and fetches public torrents, with magnet links and the DHT. مزامنة is Arabic for synchronisation.
