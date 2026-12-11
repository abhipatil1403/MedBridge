import http from "node:http";
import {readFile} from "node:fs/promises";
import {createHttpHandler} from "./http-handler.mjs";
import {configuration,log} from "./config.mjs";
const config=configuration();
const server=http.createServer(createHttpHandler(config,{
 readAsset:filename=>readFile(new URL("../public"+filename,import.meta.url)),
}));
server.requestTimeout=30000;
server.headersTimeout=15000;
server.listen(config.port,config.host,()=>log("dashboard_started",{port:config.port}));
for(const signal of ["SIGTERM","SIGINT"])process.on(signal,()=>server.close(()=>process.exit(0)));
