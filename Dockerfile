FROM node:22-alpine
RUN apk add --no-cache libc6-compat
WORKDIR /app
COPY package*.json ./
RUN npm install
EXPOSE 3000
CMD ["node_modules/.bin/vite", "dev", "--host", "0.0.0.0", "--port", "3000"]
