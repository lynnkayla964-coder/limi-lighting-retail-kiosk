FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY index.html ./
COPY public ./public
COPY scripts ./scripts
COPY src ./src
COPY shared ./shared
RUN npm run build

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
# The server reads the same catalogue served in dist. Avoid a second copy.
RUN ln -s dist public
COPY server ./server
COPY shared ./shared
USER node
CMD ["node", "server/index.mjs"]
