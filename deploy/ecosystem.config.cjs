// One process owns every live party, fight and WebSocket.
module.exports = {
  apps: [{
    name: 'tower-ascension',
    cwd: '/var/www/tower-ascension/current/server',
    script: 'src/index.js',
    exec_mode: 'fork',
    instances: 1,
    env: { NODE_ENV: 'production' },
    kill_timeout: 12000,
    restart_delay: 2500,
    time: true,
  }],
};
