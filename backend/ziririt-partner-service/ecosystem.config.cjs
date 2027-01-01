// For backend/Dockerfile.prod, which starts every service with PM2.
module.exports = {
  apps: [
    {
      name: 'ziririt-partner-service',
      script: './dist/index.js',
      // No `env`, unlike in ../ecosystem.config.cjs: its NODE_ENV "development" would take the
      // place of the "production" that the image sets.
      max_memory_restart: '1G',
      // PM2 prints the log in any case. Files of it would only fill the container.
      out_file: '/dev/null',
      error_file: '/dev/null',
    },
  ],
};
