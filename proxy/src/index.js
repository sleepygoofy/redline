// REDLINE proxy server: Mercury Workshop's Scramjet-App (AGPL-3.0, see LICENSE) with a few
// additions for REDLINE:
//   /redline/go#<encoded url>  a page REDLINE can show in its viewer; it starts Scramjet and loads the url
//   /redline/health            JSON status with CORS, so REDLINE can check the proxy is really up
//   ALLOWED_ORIGINS            only these sites may embed /redline/go or use the Wisp relay
import { createServer } from "node:http";
import { fileURLToPath } from "url";
import { hostname } from "node:os";
import { server as wisp, logging } from "@mercuryworkshop/wisp-js/server";
import Fastify from "fastify";
import fastifyStatic from "@fastify/static";

import { scramjetPath } from "@mercuryworkshop/scramjet/path";
import { libcurlPath } from "@mercuryworkshop/libcurl-transport";
import { baremuxPath } from "@mercuryworkshop/bare-mux/node";

const publicPath = fileURLToPath(new URL("../public/", import.meta.url));
const pkg = JSON.parse(
	await import("node:fs").then((fs) =>
		fs.promises.readFile(new URL("../package.json", import.meta.url), "utf8")
	)
);

// Sites allowed to embed the proxy and open Wisp connections, space separated.
const ALLOWED_ORIGINS = (
	process.env.ALLOWED_ORIGINS ||
	"https://redline.lat https://www.redline.lat https://redline-lat.vercel.app http://localhost:5173"
)
	.split(/\s+/)
	.filter(Boolean);

// Wisp configuration: https://www.npmjs.com/package/@mercuryworkshop/wisp-js
logging.set_level(logging.NONE);
Object.assign(wisp.options, {
	allow_udp_streams: false,
	// Cloudflare's 1.1.1.3 resolvers block malware and adult sites.
	dns_servers: ["1.1.1.3", "1.0.0.3"],
});

const fastify = Fastify({
	serverFactory: (handler) => {
		return createServer()
			.on("request", (req, res) => {
				res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
				res.setHeader("Cross-Origin-Embedder-Policy", "require-corp");
				handler(req, res);
			})
			.on("upgrade", (req, socket, head) => {
				if (!req.url.endsWith("/wisp/")) return socket.end();
				// Only this proxy's own pages and the allowed sites may use the relay,
				// so other websites can't borrow it.
				const origin = req.headers.origin || "";
				const self = [`https://${req.headers.host}`, `http://${req.headers.host}`];
				if (!self.includes(origin) && !ALLOWED_ORIGINS.includes(origin)) {
					socket.write("HTTP/1.1 403 Forbidden\r\n\r\n");
					return socket.destroy();
				}
				wisp.routeRequest(req, socket, head);
			});
	},
});

fastify.get("/redline/health", (req, reply) => {
	reply
		.header("Access-Control-Allow-Origin", "*")
		.header("Cross-Origin-Resource-Policy", "cross-origin")
		.header("Cache-Control", "no-store")
		.send({
			ok: true,
			service: "scramjet",
			version: pkg.dependencies["@mercuryworkshop/scramjet"].match(/v([\d.]+)/)?.[1] ?? "unknown",
			wisp: "/wisp/",
		});
});

fastify.addHook("onSend", async (req, reply, payload) => {
	if (req.url.startsWith("/redline/go")) {
		reply.header(
			"Content-Security-Policy",
			`frame-ancestors 'self' ${ALLOWED_ORIGINS.join(" ")}`
		);
	}
	return payload;
});

fastify.register(fastifyStatic, {
	root: publicPath,
	decorateReply: true,
});

fastify.register(fastifyStatic, {
	root: scramjetPath,
	prefix: "/scram/",
	decorateReply: false,
});

fastify.register(fastifyStatic, {
	root: libcurlPath,
	prefix: "/libcurl/",
	decorateReply: false,
});

fastify.register(fastifyStatic, {
	root: baremuxPath,
	prefix: "/baremux/",
	decorateReply: false,
});

fastify.get("/redline/go", (req, reply) => reply.sendFile("redline/go.html"));

fastify.setNotFoundHandler((res, reply) => {
	return reply.code(404).type("text/html").sendFile("404.html");
});

fastify.server.on("listening", () => {
	const address = fastify.server.address();
	console.log("Listening on:");
	console.log(`\thttp://localhost:${address.port}`);
	console.log(`\thttp://${hostname()}:${address.port}`);
	console.log(`Allowed to embed: ${ALLOWED_ORIGINS.join(", ")}`);
});

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

function shutdown() {
	console.log("SIGTERM signal received: closing HTTP server");
	fastify.close();
	process.exit(0);
}

let port = parseInt(process.env.PORT || "");
if (isNaN(port)) port = 8080;

fastify.listen({ port, host: "0.0.0.0" });
