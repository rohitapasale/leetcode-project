const { createClient } =  require("redis");

require("dotenv").config();
const pass = process.env.redis_pass;
const host = process.env.redis_host;
const port = process.env.port;
const username = process.env.username

const redisclient= createClient({
    username: username,
    password: pass,
    socket: {
        host: host,
        port: port
    }
});


module.exports=redisclient;