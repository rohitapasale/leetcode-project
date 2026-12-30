const { createClient } =  require("redis");

require("dotenv").config();
const pass = process.env.redis_pass;
const host = process.env.redis_host;
const port = process.env.redis_port;
const username = process.env.redis_username;
console.log("Username:", process.env.REDIS_USERNAME);
console.log("Password loaded:", Boolean(process.env.REDIS_PASSWORD));
console.log("Host:", process.env.REDIS_HOST);
console.log("Port:", process.env.REDIS_PORT);

const redisclient= createClient({
    username: username,
    password: pass,
    socket: {
        host: host,
        port: port
    }
});


module.exports=redisclient;