//! What the site shows, in the order it shows it.

pub struct Project {
    /// Names the article in `content/` and its address.
    pub slug: &'static str,
    pub name: &'static str,
    pub about: &'static str,
    /// Label and address.
    pub links: &'static [(&'static str, &'static str)],
    pub shots: &'static [Shot],
    /// Shown by what it prints, in `templates/terminal/<slug>.html`, rather than by pictures.
    pub terminal: bool,
}

impl Project {
    pub fn path(&self) -> String {
        format!("/work/{}", self.slug)
    }
}

/// A picture in `public/shots`. A themed one exists twice, as `<file>-dark.avif` and `<file>-light.avif`.
pub struct Shot {
    pub file: &'static str,
    pub alt: &'static str,
    pub width: u32,
    pub height: u32,
    pub themed: bool,
}

/// The most finished thing in each of music, apps, and infrastructure, at full size.
pub const HEADLINES: &[Project] = &[
    Project {
        slug: "koan",
        name: "kōan",
        about: "A bit-perfect, gapless music player and OpenSubsonic server for your own library, on macOS, Linux, iOS, tvOS, Android, and in a terminal, all on one Rust core.",
        links: &[
            ("koan.rocks", "https://koan.rocks"),
            ("demo, as demo / demo", "https://demo.koan.rocks"),
            ("source", "https://github.com/radiosilence/koan"),
        ],
        shots: &[Shot {
            file: "koan-hero.webp",
            alt: "kōan on a Mac, showing the album Light Years, beside Now Playing on an iPhone",
            width: 3200,
            height: 2000,
            themed: false,
        }],
        terminal: false,
    },
    Project {
        slug: "groglog",
        name: "GrogLog",
        about: "A fast, local-first drink tracker built around cutting down. One tap to log, running totals against your usual, and a daily budget that tapers. Free on the App Store, with no account and no ads.",
        links: &[
            (
                "App Store",
                "https://apps.apple.com/gb/app/groglog-drink-tracker/id6817137190",
            ),
            ("groglog.io", "https://groglog.io"),
            ("source", "https://github.com/radiosilence/groglog"),
        ],
        shots: &[
            Shot {
                file: "groglog-log",
                alt: "The Log tab: a grid of drinks, each a tap to log",
                width: 660,
                height: 1434,
                themed: true,
            },
            Shot {
                file: "groglog-day",
                alt: "The Day tab: units through the evening as a running total",
                width: 660,
                height: 1434,
                themed: true,
            },
            Shot {
                file: "groglog-reports",
                alt: "The Reports tab: each day's units against the budget",
                width: 660,
                height: 1434,
                themed: true,
            },
            Shot {
                file: "groglog-calendar",
                alt: "The Calendar tab: a month of days coloured by what was drunk",
                width: 660,
                height: 1434,
                themed: true,
            },
        ],
        terminal: false,
    },
    Project {
        slug: "jaritanet",
        name: "jaritanet",
        about: "All the infrastructure as one Pulumi program: k3s across a VPS and a box at home, with deploys, monitoring, OIDC, and a censorship-resistant VPN sharing 443 with the websites.",
        links: &[("source", "https://github.com/radiosilence/jaritanet")],
        shots: &[],
        terminal: false,
    },
];

/// Two to a row.
pub const PROJECTS: &[Project] = &[
    Project {
        slug: "seanced",
        name: "séanced",
        about: "A Soulseek client and music library manager that runs as a service. Ask for an album and it picks the best lossless copy, checks it for transcodes, tags it, and files it.",
        links: &[("source", "https://github.com/radiosilence/seanced")],
        shots: &[Shot {
            file: "seanced-library",
            alt: "séanced's library in a browser",
            width: 2400,
            height: 1600,
            themed: true,
        }],
        terminal: false,
    },
    Project {
        slug: "dither",
        name: "dïther",
        about: "An image and video hosting service and app designed for minimalism, viewing experience, and image quality. No ads, no cruft.",
        links: &[
            (
                "TestFlight beta",
                "https://testflight.apple.com/join/TNwHpkrK",
            ),
            ("source", "https://github.com/radiosilence/dither"),
        ],
        shots: &[Shot {
            file: "dither",
            alt: "dïther’s app: an album, its page washed in the colours of the first picture",
            width: 2400,
            height: 1600,
            themed: true,
        }],
        terminal: false,
    },
    Project {
        slug: "sbr",
        name: "sbr",
        about: "A sing-box compatible proxy core in Rust, small enough for an iOS tunnel extension, with apps for iPhone, iPad, Apple TV, and Mac.",
        links: &[
            (
                "TestFlight beta",
                "https://testflight.apple.com/join/mubsuUwB",
            ),
            ("sbr.blit.cc", "https://sbr.blit.cc"),
            ("source", "https://github.com/radiosilence/sbr"),
        ],
        shots: &[Shot {
            file: "sbr-tunnel",
            alt: "sbr connected, with its traffic graphed and its servers listed",
            width: 1760,
            height: 1173,
            themed: true,
        }],
        terminal: false,
    },
    Project {
        slug: "koan-kit",
        name: "koan-kit",
        about: "The design system all of this is drawn with: GPUI components for native apps, askama components for the web.",
        links: &[
            ("storybook", "https://kit.koan.rocks"),
            (
                "source",
                "https://github.com/radiosilence/koan/tree/main/crates/koan-kit",
            ),
        ],
        shots: &[Shot {
            file: "kit",
            alt: "koan-kit-web's storybook: the buttons, each beside the call that draws it",
            width: 1560,
            height: 1040,
            themed: true,
        }],
        terminal: false,
    },
    Project {
        slug: "muzamana",
        name: "muzamana",
        about: "rsync-style copies over BitTorrent, negotiated over SSH, so a bad link doesn't kill the transfer.",
        links: &[("source", "https://github.com/radiosilence/muzamana")],
        shots: &[],
        terminal: true,
    },
    Project {
        slug: "watchwoman",
        name: "watchwoman",
        about: "A drop-in replacement for Facebook's watchman in Rust. Same protocol, one small binary, a lot less memory.",
        links: &[("source", "https://github.com/radiosilence/watchwoman")],
        shots: &[],
        terminal: true,
    },
];

pub const MCP: Project = Project {
    slug: "mcp",
    name: "MCP servers",
    about: "Self-hosted MCP servers, each one a GraphQL API, and an OAuth gateway that makes them work as Claude connectors.",
    links: &[("gateway", "https://github.com/radiosilence/mcp-gateway")],
    shots: &[],
    terminal: false,
};

pub const TOOLING: Project = Project {
    slug: "tooling",
    name: "tooling",
    about: "Types, live updates, i18n, and an LSP for building server-rendered sites with askama, axum, and Datastar.",
    links: &[],
    shots: &[],
    terminal: false,
};

pub const ARCHITECTURE: Project = Project {
    slug: "architecture",
    name: "architecture",
    about: "How I put these together, and which value wins when two of them conflict.",
    links: &[(
        "the standard",
        "https://github.com/radiosilence/koan/blob/main/STANDARD.md",
    )],
    shots: &[],
    terminal: false,
};

/// One line in a list.
pub struct Item {
    pub href: &'static str,
    pub title: &'static str,
    pub about: &'static str,
}

pub const EXPERIMENTS: &[Item] = &[
    Item {
        href: "https://bpp-sun.radiosilence.dev/",
        title: "Beckenham Place Park",
        about: "3D sun and shadow map of the park, from LIDAR",
    },
    Item {
        href: "https://rushey-sun.radiosilence.dev/",
        title: "Rushey Sun",
        about: "The same for Catford, Lewisham, and the pub gardens",
    },
    Item {
        href: "https://tubele.blit.cc/",
        title: "Tubele",
        about: "Server-rendered port of Mike Keefe's daily station game",
    },
    Item {
        href: "https://tubele-solver.radiosilence.dev/",
        title: "Solving Tubele",
        about: "A solver averaging 2.26 guesses, with a write-up",
    },
    Item {
        href: "https://rickyisms.radiosilence.dev/",
        title: "Rickyisms",
        about: "Searchable Ricky malapropisms, and a CLI",
    },
    Item {
        href: "https://silo.radiosilence.dev/",
        title: "Silo",
        about: "Job quiz and card game",
    },
    Item {
        href: "https://slowhorses.radiosilence.dev/",
        title: "Slow Horses",
        about: "Slough House quiz",
    },
    Item {
        href: "https://gentlemen.radiosilence.dev/",
        title: "The Gentlemen",
        about: "Two quizzes and a card game",
    },
    Item {
        href: "https://poi.radiosilence.dev/",
        title: "Person of Interest",
        about: "Three quizzes, four games, and an interview your chatbot takes with curl",
    },
];

/// Written before LLMs could help. The best known first, then newest to oldest.
pub const BY_HAND: &[Item] = &[
    Item {
        href: "https://github.com/pypa/pip/pull/789",
        title: "pip (contribution)",
        about: "2013. SSL certificate verification, which shipped in 1.3 as the fix for CVE-2013-1629",
    },
    Item {
        href: "https://github.com/radiosilence/xr",
        title: "xr",
        about: "2015. A tiny XMLHttpRequest wrapper from before fetch, with over 440 stars",
    },
    Item {
        href: "https://github.com/radiosilence/Ham",
        title: "Ham",
        about: "2012. A PHP microframework, from when that was a reasonable thing to write",
    },
    Item {
        href: "https://github.com/radiosilence/mst-task",
        title: "mst-task",
        about: "2021. Typed async tasks for MobX-state-tree",
    },
    Item {
        href: "https://github.com/radiosilence/HedgeSonic",
        title: "HedgeSonic",
        about: "2020. My first go at a Subsonic player. It got as far as listing artists",
    },
    Item {
        href: "https://github.com/radiosilence/redux-rx-http",
        title: "redux-rx-http",
        about: "2017. HTTP requests through redux-observable",
    },
    Item {
        href: "https://github.com/radiosilence/mort",
        title: "mort",
        about: "2014. An immutable state store with undo and redo, the year before Redux",
    },
    Item {
        href: "https://github.com/radiosilence/jquery-kojax",
        title: "jquery-kojax",
        about: "2012. Server-driven HTML swaps, years before htmx and Datastar",
    },
    Item {
        href: "https://github.com/radiosilence/python-nginx",
        title: "python-nginx",
        about: "2012. Reads and writes nginx configs, because string manipulation is so '90s",
    },
    Item {
        href: "https://github.com/radiosilence/subdown",
        title: "subdown",
        about: "2011. Downloads the images from a subreddit",
    },
    Item {
        href: "https://github.com/radiosilence/wire",
        title: "wire",
        about: "2011. Secure messaging with UX for non-technical people. Client-side AES-256 five years before WhatsApp finished rolling out E2EE. Long defunct, so don't use it",
    },
    Item {
        href: "https://github.com/radiosilence/trouble",
        title: "trouble",
        about: "2009. Runs a game of Assassins, with a killboard",
    },
];

pub const SERVERS: &[Item] = &[
    Item {
        href: "https://github.com/radiosilence/fastmail-cli",
        title: "fastmail-cli",
        about: "Mail over JMAP, and contacts",
    },
    Item {
        href: "https://github.com/radiosilence/caldav-cli",
        title: "caldav-cli",
        about: "CalDAV, iCloud by default",
    },
    Item {
        href: "https://github.com/radiosilence/tfl-mcp",
        title: "tfl-mcp",
        about: "TfL's API as one graph",
    },
    Item {
        href: "https://github.com/radiosilence/spoons-mcp",
        title: "spoons-mcp",
        about: "Wetherspoon's order and pay",
    },
    Item {
        href: "https://github.com/radiosilence/mainlynorfolk-mcp",
        title: "mainlynorfolk-mcp",
        about: "English folk song archives",
    },
];

pub const TOOLS: &[Item] = &[
    Item {
        href: "https://github.com/radiosilence/askama-analyzer",
        title: "askama-analyzer",
        about: "Language server for askama templates",
    },
    Item {
        href: "https://github.com/radiosilence/zed-askama",
        title: "zed-askama",
        about: "Zed extension for it",
    },
    Item {
        href: "https://github.com/radiosilence/askama-datastar",
        title: "askama-datastar",
        about: "Askama templates as Datastar patches",
    },
    Item {
        href: "https://github.com/radiosilence/askama-gettext",
        title: "askama-gettext",
        about: "i18n with standard gettext catalogues",
    },
    Item {
        href: "https://github.com/radiosilence/sando",
        title: "sandō",
        about: "Dev server, asset hashing, and prerendering",
    },
    Item {
        href: "https://github.com/radiosilence/nano-web",
        title: "nano-web",
        about: "In-memory static file server",
    },
];
