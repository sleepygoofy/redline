"use strict";
// Opens the address after "#" through Scramjet. REDLINE shows this page in its viewer.
// This page stays loaded and hosts the proxied site in a frame, which keeps the
// proxy's connection to the server alive.

const statusBox = document.getElementById("status");
const title = statusBox.querySelector("b");
const detail = document.getElementById("detail");
const code = document.getElementById("code");

// Tell REDLINE what is happening, so it never shows a page as loaded when it isn't.
const report = (state, message = "") => {
	if (window.parent !== window) window.parent.postMessage({ source: "redline-proxy", state, message }, "*");
};

const show = (text, sub = "", isError = false) => {
	statusBox.hidden = false;
	statusBox.className = isError ? "error" : "";
	title.textContent = text;
	detail.textContent = sub;
	code.textContent = "";
};

const fail = (text, err) => {
	show(text, "", true);
	if (err) code.textContent = String(err && err.stack ? err.message : err);
	report("error", text);
};

const { ScramjetController } = $scramjetLoadController();
const scramjet = new ScramjetController({
	files: {
		wasm: "/scram/scramjet.wasm.wasm",
		all: "/scram/scramjet.all.js",
		sync: "/scram/scramjet.sync.js",
	},
});
const ready = Promise.resolve(scramjet.init());
const connection = new BareMux.BareMuxConnection("/baremux/worker.js");
let frame = null;

async function start() {
	let target = "";
	try {
		target = decodeURIComponent(location.hash.slice(1));
	} catch {}
	if (!/^https?:\/\//i.test(target)) return fail("No web address was given to open.");

	show("Starting the proxy…", new URL(target).hostname);
	report("loading");

	if (!("serviceWorker" in navigator)) {
		return fail(
			location.protocol === "https:"
				? "This browser doesn't support service workers, which the proxy needs."
				: "The proxy must be served over HTTPS."
		);
	}
	try {
		await ready;
		await navigator.serviceWorker.register("/sw.js");
		await navigator.serviceWorker.ready;
	} catch (err) {
		return fail("Couldn't start the proxy's service worker. Private browsing or blocked site data can cause this.", err);
	}

	try {
		const wispUrl = (location.protocol === "https:" ? "wss" : "ws") + "://" + location.host + "/wisp/";
		if ((await connection.getTransport()) !== "/libcurl/index.mjs") {
			await connection.setTransport("/libcurl/index.mjs", [{ websocket: wispUrl }]);
		}
	} catch (err) {
		return fail("Couldn't connect to the proxy server.", err);
	}

	if (!frame) {
		frame = scramjet.createFrame();
		frame.frame.title = "Proxied page";
		frame.frame.addEventListener("load", () => {
			statusBox.hidden = true;
			report("ready");
		});
		document.body.appendChild(frame.frame);
	}
	show("Loading…", new URL(target).hostname);
	frame.go(target);
	// Heavy pages can take a while to fire "load" but are usable before then.
	clearTimeout(start.reveal);
	start.reveal = setTimeout(() => {
		statusBox.hidden = true;
		report("ready");
	}, 5000);
}

addEventListener("hashchange", start);
start().catch((err) => fail("The proxy hit an unexpected error.", err));
