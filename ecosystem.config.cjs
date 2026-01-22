module.exports = {
  apps: [
    {
      name: 'backend',
      cwd: '/home/user/webapp',
      script: 'npx',
      args: 'wrangler pages dev . --port 8788 --ip 127.0.0.1 --compatibility-date=2024-01-01',
      env: {
        // Load secrets from .dev.vars automatically by Wrangler, 
        // but we can ensure env vars here if needed.
      }
    },
    {
      name: 'frontend',
      cwd: '/home/user/webapp',
      script: 'npm',
      args: 'run dev -- --host',
      env: {
        NODE_ENV: 'development'
      }
    }
  ]
}
