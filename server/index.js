import { app } from "./api.js";
import express from "express";
if (process.argv.includes("--production")) app.use(express.static("dist"));
else {
  const { createServer } = await import("vite");
  const vite = await createServer({
    server: { middlewareMode: true, hmr: { host: "127.0.0.1" } },
    appType: "spa",
  });
  app.use(vite.middlewares);
}
app.listen(process.env.PORT || 3000, "127.0.0.1", function (error) {
  if (error) throw error;
  console.log("Dashboard at http://127.0.0.1:" + this.address().port);
});
