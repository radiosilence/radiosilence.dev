#import "article.typ": *

I care more about how a system is architected, and that the language is appropriate, than having any specific preference. The conventions these projects share are written down in #link(gh("koan/blob/main/STANDARD.md"))[the kōan standard], each with its reason.

= Values, in order of precedence

+ Never lose, leak, or corrupt the user's data.
+ Work where it's used, against what it talks to. Real devices and real servers first, then make it fast, then tidy.
+ Fast and frugal, as measured. A claim about speed carries a number.
+ Simple, and one of each. An abstraction waits for its third use.
+ Owned end to end. No telemetry, and nothing contacted that you can't see and turn off.

= Structure

- A Rust core owns the logic, and front ends are thin. A UI that can link the core does.
- State crosses boundaries as whole snapshots, so a missed update can't leave a client wrong forever.
- Servers render HTML and patch it over SSE. Static sites ship no script.
- One GraphQL schema serves remotes, scripts, and agents. MCP exposes it.
- SQLite unless there's a reason. A static musl binary in a `scratch` image, shipped with the Pulumi package that runs it.

= Enforcement

A rule that matters has a check: a type, a lint, or a test named for the invariant it guards. Bad config stops startup. Tests run against real sockets and reference implementations, and a fix brings the test that fails without it.

This matters more with AI-assisted code. Without experience, these tools make it easy to stop learning; with it, you know which questions to ask, and can spot when an LLM has done something hideous or worked its way into an antipattern.

= Opinions

You should lead with your opinions, but let people customise and tweak them to match theirs. Do the basics properly before adding features, and use the shared standard so everyone plays nicely together.
