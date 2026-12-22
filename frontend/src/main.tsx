import { App } from "./App";
import { createRoot } from "react-dom/client";
import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/500.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/be-vietnam-pro/700.css";
import "./style.css";
import "./library.css";
import { AccountProvider } from "./features/account/Account";
createRoot(document.getElementById("root")!).render(
  <AccountProvider>
    <App />
  </AccountProvider>,
);
