FROM node:22

WORKDIR /app

COPY package*.json ./

RUN npm install

COPY . .

RUN DIRECT_URL="postgresql://build:build@localhost:5432/build" npm run build


EXPOSE 5000

CMD ["npm", "start"]
