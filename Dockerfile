FROM node:20-alpine

WORKDIR /app

# Install dependencies
COPY backend/package*.json ./
RUN npm ci --only=production

# Copy source
COPY backend/src ./src
COPY backend/migrations ./migrations

# Create storage directory for invoices
RUN mkdir -p storage/invoices

EXPOSE 4000

CMD ["node", "src/index.js"]