import React from "react";
import ReactDOM from "react-dom/client";
import App from "./app/App";
import "./styles/index.css";

function routeToAdminHost() {
  if (window.location.origin !== "https://gondolbom.co.kr") return false;
  const hash = window.location.hash;
  if (!/^#\/admin(?:[/?]|$)/.test(hash) &&
      !(hash.startsWith("#/login?") && new URLSearchParams(hash.slice(8)).get("admin") === "1")) return false;
  window.location.replace("https://api.gondolbom.co.kr/" + window.location.hash);
  return true;
}

window.addEventListener("hashchange", routeToAdminHost);
if (!routeToAdminHost()) ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
