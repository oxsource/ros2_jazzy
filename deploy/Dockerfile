# 多阶段构建：Node 构建静态站点，Nginx 提供静态托管
# 构建：docker build -f deploy/Dockerfile -t ros2-jazzy-handbook .
# 运行：docker run --rm -p 8080:80 ros2-jazzy-handbook
# 访问：http://localhost:8080/

FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:1.27-alpine
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/docs/.vitepress/dist /usr/share/nginx/html

EXPOSE 80
