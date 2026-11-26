# Etapa 1: Build
FROM node:20-alpine AS build
WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .
RUN npm run build

# Etapa 2: Servidor Web (Nginx)
FROM nginx:alpine

# ATENÇÃO AQUI:
# Se criou o React com Vite, a pasta gerada é /app/dist
# Se criou com Create React App (CRA), troque /app/dist por /app/build
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]