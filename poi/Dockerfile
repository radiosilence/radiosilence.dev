# poi.radiosilence.dev as a container. It packages a binary that is built outside it: CI builds one for each architecture
# (.github/workflows/poi.yml) and gives this a directory with <arch>/poi in it.
#
# No CA bundle: the site asks nothing of anybody.

FROM scratch

ARG TARGETARCH

# An artifact does not keep the executable bit.
COPY --chmod=755 ${TARGETARCH}/poi /poi

EXPOSE 3000
ENV BIND_ADDR=0.0.0.0:3000

USER 65532:65532

LABEL org.opencontainers.image.title="poi-site"
LABEL org.opencontainers.image.description="poi.radiosilence.dev"
LABEL org.opencontainers.image.source="https://github.com/radiosilence/radiosilence.dev"

ENTRYPOINT ["/poi"]
