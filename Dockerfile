FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY THREE-LICENSE.txt FFLATE-LICENSE.txt ./
COPY scripts ./scripts
COPY src ./src
COPY assets ./assets
RUN npm run build

FROM node:24-bookworm-slim AS game
ENV NODE_ENV=production PORT=8798
WORKDIR /app
COPY --from=build /app/node_modules/three ./node_modules/three
COPY --from=build /app/node_modules/ws ./node_modules/ws
COPY --from=build /app/index.html ./
COPY --from=build /app/assets ./assets
COPY --from=build /app/src ./src
COPY --from=build /app/dist ./dist
COPY net ./net
COPY package.json server.mjs THREE-LICENSE.txt FFLATE-LICENSE.txt ./
USER node
EXPOSE 8798
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:'+process.env.PORT+'/healthz',{signal:AbortSignal.timeout(3500)}).then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
CMD ["node", "--max-old-space-size=192", "--max-semi-space-size=8", "server.mjs"]
