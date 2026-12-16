FROM ghcr.io/radiosilence/nano-web:latest

LABEL org.opencontainers.image.source="https://github.com/radiosilence/radiosilence.github.io" \
  org.opencontainers.image.url="https://radiosilence.dev" \
  org.opencontainers.image.title="radiosilence-site" \
  org.opencontainers.image.description="radiosilence.dev"

COPY dist /public
ENV PORT=3000
EXPOSE 3000
