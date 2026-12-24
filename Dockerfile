# One app: the server gives the API and the website on one address.
FROM node:22-slim
WORKDIR /app
COPY package.json package-lock.json ./
COPY server/package.json server/
COPY web/package.json web/
RUN npm ci --include=dev
COPY server server
COPY web web
RUN npm run build
ENV NODE_ENV=production PORT=4000 DATA_DIR=/data TRUST_PROXY=1
VOLUME /data
EXPOSE 4000
# The seed fills an empty database only.
CMD ["sh", "-c", "npm run seed && exec node --disable-warning=ExperimentalWarning server/src/index.js"]
