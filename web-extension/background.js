// Simple list of domains to block (add as many as you want)
const BLOCKED = [
  "piratebay.org", "thepiratebay.org", "1337x.to", "1337x.st", "yts.mx", "yts.am",
  "rarbg.to", "pornhub.com", "xvideos.com", "xnxx.com", "onlyfans.com",
  "1xbet.com", "bet365.com", "fmovies.to", "123movies"
];

chrome.webRequest.onBeforeRequest.addListener(
  (details) => {
    if (details.type !== "main_frame") return;
    
    const url = new URL(details.url);
    let hostname = url.hostname.toLowerCase().replace(/^www\./, "");

    const blocked = BLOCKED.some(b => hostname === b || hostname.endsWith("." + b));
    
    if (blocked) {
      return {
        redirectUrl: chrome.runtime.getURL("guardian.html") + "?site=" + encodeURIComponent(url.hostname)
      };
    }
  },
  { urls: ["<all_urls>"] },
  ["blocking"]
);