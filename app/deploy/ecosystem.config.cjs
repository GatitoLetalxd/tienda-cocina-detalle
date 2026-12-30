module.exports = {
  apps: [
    {
      name: 'cocina-detalle-api',
      script: 'dist/index.js',
      cwd: '/var/www/cocina-detalle/app/server',
      instances: 1,
      exec_mode: 'fork',
      node_args: '--max-old-space-size=160',
      max_memory_restart: '200M',
      env: {
        NODE_ENV: 'production',
      },
      time: true,
      out_file: '/var/log/pm2/cocina-detalle-out.log',
      error_file: '/var/log/pm2/cocina-detalle-err.log',
    },
  ],
};
