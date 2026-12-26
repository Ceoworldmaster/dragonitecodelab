FROM node:22-bookworm-slim

# Cài đặt Python 3 và Linux g++ cho tính năng sinh test (sinhtest.py)
RUN apt-get update \
  && apt-get install -y --no-install-recommends g++ python3 ca-certificates \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Cài dependencies Node.js
COPY package.json package-lock.json ./
RUN npm ci

# Copy mã nguồn & sinhtest.py
COPY tsconfig.json ./
COPY src ./src
COPY sinhtest.py ./
COPY index.html huong-dan.html sinhtest-loading.html sinh-test-trinh-duyet.html trinh-soan-van-ban.html ./
COPY assets ./assets
COPY backround.jpg Ceoworldmaster.png daumoc.png draco.webp drain.png dranote.png draout.png logo.png ./

# Build TypeScript backend
RUN npm run build

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

CMD ["npm", "start"]
