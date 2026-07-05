FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install --omit=dev

COPY . .

# Đảm bảo thư mục lưu dữ liệu tồn tại và có thể ghi được khi mount volume.
RUN mkdir -p data

ENV NODE_ENV=production
ENV PORT=5000
EXPOSE 5000

CMD ["node", "src/server.js"]
