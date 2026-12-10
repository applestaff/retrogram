const express = require("express");
const https = require("https");
const path = require("path");

const app = express();

app.use("/api", (req, res) => {
  // Send clean mobile-only headers so WAF/Cloudflare doesn't flag browser+mobile header mismatches
  const headers = {
    "user-agent": "Instagram 5.0.0 Android (19/4.4.2; 480dpi; 1080x1920; Google; Nexus 5; hammerhead; hammerhead; en_US)",
    "accept": "*/*",
    "accept-language": "en-US,en;q=0.9"
  };

  if (req.headers["content-type"]) headers["content-type"] = req.headers["content-type"];
  if (req.headers["content-length"]) headers["content-length"] = req.headers["content-length"];
  if (req.headers["cookie"]) headers["cookie"] = req.headers["cookie"];

  const proxyReq = https.request(
    {
      hostname: "ig.sfproj.xyz",
      port: 443,
      path: req.originalUrl,
      method: req.method,
      headers: headers,
    },
    (proxyRes) => {
      console.log(req.method, req.originalUrl, "->", proxyRes.statusCode, proxyRes.headers["content-type"] || "");

      const resHeaders = { ...proxyRes.headers };
            if (resHeaders["set-cookie"]) {
        resHeaders["set-cookie"] = resHeaders["set-cookie"].map((c) =>
          c.replace(/Domain=[^;]+;?/i, "").replace(/;\s*Secure/i, "").replace(/;\s*HttpOnly/i, "")
        );
      }



      res.writeHead(proxyRes.statusCode, resHeaders);
      proxyRes.pipe(res);
    }
  );

  proxyReq.on("error", (err) => {
    console.error("Proxy error:", err);
    res.status(502).json({ error: err.message });
  });

  req.pipe(proxyReq);
});

app.use(express.static(__dirname));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "home.html"));
});

app.listen(3000, () => {
  console.log("Retrogram Web running at http://localhost:3000");
});
