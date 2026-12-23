FROM node:20-bookworm-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY *.js ./
COPY board-rules-native/dist/adjudicator.wasm ./board-rules-native/dist/adjudicator.wasm
COPY board-rules-native/licenses ./board-rules-native/licenses
ARG BOARD_NATIVE_ENGINES=1
COPY scripts/setup-board-engines.sh ./scripts/setup-board-engines.sh
RUN if [ "$BOARD_NATIVE_ENGINES" = "1" ]; then \
      apt-get update && apt-get install -y --no-install-recommends ca-certificates curl unzip p7zip-full libatomic1 && \
      sh scripts/setup-board-engines.sh && \
      rm -f .board-engines/katago/katago.zip .board-engines/rapfi/Rapfi-engine.7z && \
      rm -rf /var/lib/apt/lists/*; \
    fi
COPY public ./public
RUN mkdir -p data
ENV PORT=3000
EXPOSE 3000
CMD ["node", "server.js"]
