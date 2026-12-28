FROM node:22-bookworm-slim

# Cài đặt Python 3, Linux g++ (sinhtest.py) và Chromium + font Việt (xuất PDF vector chuẩn in)
RUN apt-get update \
  && apt-get install -y --no-install-recommends g++ python3 chromium fonts-liberation fonts-noto-core ca-certificates \
  && rm -rf /var/lib/apt/lists/*

ENV CHROME_PATH=/usr/bin/chromium

WORKDIR /app

# Cài dependencies Node.js
COPY package.json package-lock.json ./
RUN npm ci

# Copy mã nguồn & sinhtest.py
COPY tsconfig.json ./
COPY src ./src
COPY sinhtest.py ./
COPY index.html huong-dan.html sinhtest-loading.html sinh-test-trinh-duyet.html stress-test.html trinh-soan-van-ban.html Pokelabstudiothanks.html ./
COPY assets ./assets

# Build TypeScript backend
RUN npm run build

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

CMD ["npm", "start"]
