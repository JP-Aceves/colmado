FROM node:26-slim
WORKDIR /app
COPY package.json ./
COPY servidor ./servidor
USER node
CMD ["node", "servidor/colmado.js"]
