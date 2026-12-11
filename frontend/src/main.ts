import { bootstrapApplication } from "@angular/platform-browser";
import { App } from "./app.component";
bootstrapApplication(App).catch(() => {
  document.body.textContent =
    "The local interface could not start. See the setup instructions.";
});
