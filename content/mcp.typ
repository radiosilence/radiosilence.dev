#import "article.typ": *

Every tool an MCP server exposes costs context whether it's used or not. Most of these have two: one returns a GraphQL schema, the other runs a query. Everything below a list is batched, so a model gets what it needs in one request instead of looping. TfL's 84 REST endpoints become one graph.

Sending mail, deleting calendar events, and paying for a round are previewed, then confirmed with a single-use token bound to a hash of the exact arguments. Text from third parties is marked untrusted in the schema.

/ #link(gh("fastmail-cli"))[fastmail-cli]: Mail over JMAP, contacts, masked email. Also a CLI.
/ #link(gh("caldav-cli"))[caldav-cli]: CalDAV calendars, iCloud by default. Also a CLI.
/ #link(gh("tfl-mcp"))[tfl-mcp]: The TfL API, with its client generated from the OpenAPI spec.
/ #link(gh("spoons-mcp"))[spoons-mcp]: Wetherspoon's order and pay, so an assistant can send a pint to your table. It has a third tool, which draws the app in the chat.
/ #link(gh("mainlynorfolk-mcp"))[mainlynorfolk-mcp]: The Mainly Norfolk and Waterways Songs folk archives.

= The gateway

Claude's remote connectors need an OAuth endpoint, and these servers are single-tenant with one key each. #link(gh("mcp-gateway"))[mcp-gateway] signs you in once (Ory Hydra, GitHub as the identity), keeps each user's credentials encrypted in Postgres, and injects them per request as it proxies. The assistant's token only says who you are.

#shot("gateway.avif", "The gateway's dashboard, listing Fastmail, CalDAV, Folk, and TfL with their connection states", width: 796, height: 1512, phone: true)
