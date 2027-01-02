# DeSystem media processing worker.
#
# Build:  docker build -t desystem-media-processing ./workers/media-processing
# Run:    docker run --env-file .env desystem-media-processing
#
# Requires FFmpeg at runtime. This image installs ffmpeg via the distro package
# manager so the worker can encode H.264/AAC MP4 and HLS.
#
# The worker is NOT a Vercel function; deploy it as a long-running container
# (e.g. Railway, Fly, ECS, Docker VM, or a dedicated VPS) next to Supabase.

FROM node:20-alpine

# FFmpeg + ffprobe for video encoding.
RUN apk add --no-cache ffmpeg ffmpeg-libs && \
    ffmpeg -version >/dev/null 2>&1 && ffprobe -version >/dev/null 2>&1

WORKDIR /app

# Install production dependencies only.
COPY package.json package-lock.json* ./
RUN npm ci --omit=dev && npm cache clean --force

# Copy source.
COPY src ./src
COPY tsconfig.json ./

ENV NODE_ENV=production
ENV POLL_INTERVAL_MS=3000

# Required at runtime: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY.
# Optional: WORKER_ID, FFMPEG_PATH, FFPROBE_PATH.

CMD ["node", "src/index.ts"]
