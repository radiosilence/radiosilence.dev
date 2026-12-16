// What the articles are written with. `src/article.rs` compiles them to HTML, and the stylesheet's `.essay` sets them.

// A picture from `public/shots`. `themed` ones exist twice, as `<name>-dark.avif` and `<name>-light.avif`. The
// `asset:` addresses become hashed ones when the page is built.
#let shot(file, alt, width: none, height: none, themed: false, phone: false) = {
  let class = if phone { "shot phone" } else { "shot" }
  let size = (width: str(width), height: str(height), loading: "lazy", class: class, alt: alt)
  if themed {
    html.elem("picture", {
      html.elem("source", attrs: (srcset: "asset:shots/" + file + "-light.avif", media: "(prefers-color-scheme: light)"))
      html.elem("img", attrs: (src: "asset:shots/" + file + "-dark.avif", ..size))
    })
  } else {
    html.elem("img", attrs: (src: "asset:shots/" + file, ..size))
  }
}

#let gh(repo) = "https://github.com/radiosilence/" + repo
