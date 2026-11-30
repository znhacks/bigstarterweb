const path = require("path");

const DEPLOY_PATH = process.env.DEPLOY_PATH || __dirname;
const fs = require("fs");
const requestedNodeBin = process.env.NODE_BIN || "/www/server/nvm/versions/node/v24.22.3/bin/node";
const NODE_BIN = fs.existsSync(requestedNodeBin) ? requestedNodeBin : process.execPath;
const APP_NAME = process.env.PM2_APP_NAME || "Panel-Jurnal-Mengajar";

module.exports = {
  apps: [
    {
      name: APP_NAME,
      cwd: DEPLOY_PATH,
      script: path.join(DEPLOY_PATH, "node_modules/next/dist/bin/next"),
      args: "start -p 3000",
      interpreter: NODE_BIN,
      instances: 2,
      exec_mode: "cluster",
      autorestart: true,
      watch: false,
      max_memory_restart: "1G",
      merge_logs: true,
      log_date_format: "YYYY-MM-DD HH:mm:ss Z",
      error_file: `/www/wwwlogs/${APP_NAME}-error.log`,
      out_file: `/www/wwwlogs/${APP_NAME}-out.log`,
      env: {
        NODE_ENV: "production",
        PORT: 3000
      }
    }
  ]
};
