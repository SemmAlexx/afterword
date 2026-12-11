import { Component, signal, OnInit, OnDestroy } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import {
  HubConnection,
  HubConnectionBuilder,
  LogLevel,
} from "@microsoft/signalr";
type Person = { id: string; name: string; role: string; tenant: string };
type Ticket = {
  id: string;
  reference: string;
  subject: string;
  priority: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  firstResponseDue: string;
  firstResponseAt: string | null;
  version: number;
  customerName: string;
  agentId: string | null;
  agentName: string | null;
  sla: string;
};
type Detail = {
  ticket: Ticket;
  messages: {
    id: string;
    authorName: string;
    role: string;
    body: string;
    internal: boolean;
    createdAt: string;
  }[];
  events: {
    kind: string;
    detail: string;
    actorName: string;
    internal: boolean;
    createdAt: string;
  }[];
};
type Queue = {
  items: Ticket[];
  counts: { total: number; open: number; pending: number; overdue: number };
  agents: { id: string; name: string }[];
};
@Component({
  selector: "app-root",
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: "./app.component.html",
})
export class App implements OnInit, OnDestroy {
  ready = signal(false);
  user = signal<Person | null>(null);
  queue = signal<Queue | null>(null);
  detail = signal<Detail | null>(null);
  busy = signal(false);
  error = signal("");
  notice = signal("");
  incoming = signal(false);
  live = signal("Disconnected");
  view = signal("queue");
  showCreate = signal(false);
  email = "morgan@northstar.example.invalid";
  password = "";
  csrf = "";
  selected = "";
  filter = "all";
  search = "";
  statusFilter = "";
  draft = "";
  internalNote = false;
  triageStatus = "open";
  triageAgent = "";
  newSubject = "";
  newBody = "";
  newPriority = "normal";
  hub: HubConnection | null = null;
  searchTimer: ReturnType<typeof setTimeout> | null = null;
  queueRequest = 0;
  detailRequest = 0;
  async ngOnInit() {
    try {
      await this.session();
      if (this.user()) {
        await this.refreshQueue();
        await this.connect();
      }
    } catch (e) {
      this.fail(e);
    } finally {
      this.ready.set(true);
    }
  }
  ngOnDestroy() {
    this.hub?.stop();
    if (this.searchTimer) clearTimeout(this.searchTimer);
  }
  isAgent() {
    return this.user()?.role === "Agent";
  }
  workspaceName() {
    return this.user()?.tenant === "seabrook"
      ? "Seabrook Studio"
      : "Northstar Studio";
  }
  initials(s: string) {
    return s
      .split(" ")
      .slice(0, 2)
      .map((x) => x[0] ?? "")
      .join("");
  }
  date(v: string) {
    return new Date(v).toLocaleString("en-GB", {
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  }
  utc(v: string) {
    return new Date(v).toISOString().slice(0, 16).replace("T", " ") + " UTC";
  }
  label(s: string) {
    return (
      (
        {
          open: "Open",
          in_progress: "In progress",
          waiting_customer: "Waiting for customer",
          resolved: "Resolved",
        } as Record<string, string>
      )[s] ?? s
    );
  }
  slaLabel(s: string) {
    return (
      (
        {
          pending: "Response pending",
          overdue: "Past target",
          met: "Response target met",
          responded_late: "Responded after target",
        } as Record<string, string>
      )[s] ?? s
    );
  }
  async api(path: string, data?: unknown) {
    const r = await fetch(
      path,
      data === undefined
        ? {}
        : {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-CSRF-Token": this.csrf,
            },
            body: JSON.stringify(data),
          },
    );
    if (!r.ok) {
      let message = "Request refused.";
      try {
        message = (await r.json()).detail ?? message;
      } catch {}
      if (r.status === 401 && this.user()) {
        this.user.set(null);
        await this.hub?.stop();
        this.hub = null;
        await this.session();
      }
      throw Error(message);
    }
    return r.json();
  }
  async session() {
    const s = await this.api("/api/session");
    this.csrf = s.csrf;
    this.user.set(s.user);
  }
  fail(e: unknown) {
    this.error.set(
      e instanceof Error ? e.message : "The local operation was refused.",
    );
  }
  async login() {
    this.busy.set(true);
    this.error.set("");
    try {
      await this.api("/api/login", {
        email: this.email,
        password: this.password,
      });
      this.password = "";
      await this.session();
      this.selected = "";
      this.detail.set(null);
      this.queue.set(null);
      this.view.set("queue");
      this.search = "";
      this.statusFilter = "";
      this.filter = "all";
      await this.refreshQueue();
      await this.connect();
    } catch (e) {
      this.fail(e);
    } finally {
      this.busy.set(false);
    }
  }
  async logout() {
    this.busy.set(true);
    try {
      await this.api("/api/logout", {});
      await this.hub?.stop();
      this.hub = null;
      this.user.set(null);
      this.detail.set(null);
      this.queue.set(null);
      this.draft = "";
      this.notice.set("");
      this.error.set("");
      await this.session();
    } catch (e) {
      this.fail(e);
    } finally {
      this.busy.set(false);
    }
  }
  async connect() {
    if (this.hub) await this.hub.stop();
    const hub = new HubConnectionBuilder()
      .withUrl("/live")
      .withAutomaticReconnect([0, 1000, 3000, 10000])
      .configureLogging(LogLevel.None)
      .build();
    this.hub = hub;
    hub.on("DeskChanged", () => {
      if (this.user()) {
        this.refreshQueue().catch((e) => this.fail(e));
        if (this.selected) this.incoming.set(true);
      }
    });
    hub.onreconnecting(() => this.live.set("Reconnecting"));
    hub.onreconnected(() => {
      this.live.set("Connected");
      this.refreshQueue().catch((e) => this.fail(e));
      if (this.selected) this.incoming.set(true);
    });
    hub.onclose(() => this.live.set("Disconnected"));
    try {
      await hub.start();
      this.live.set("Connected");
    } catch {
      this.live.set("Offline · reload to reconnect");
    }
  }
  async refreshQueue() {
    const n = ++this.queueRequest;
    const p = new URLSearchParams();
    if (this.search.trim()) p.set("search", this.search.trim());
    if (this.statusFilter) p.set("status", this.statusFilter);
    p.set("filter", this.filter);
    const q = await this.api("/api/cases?" + p);
    if (n === this.queueRequest) this.queue.set(q);
  }
  searchChanged() {
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(
      () => this.refreshQueue().catch((e) => this.fail(e)),
      250,
    );
  }
  async navigate(filter: string) {
    this.filter = filter;
    this.view.set("queue");
    this.error.set("");
    try {
      await this.refreshQueue();
    } catch (e) {
      this.fail(e);
    }
  }
  async select(id: string) {
    const n = ++this.detailRequest;
    this.selected = id;
    this.detail.set(null);
    this.draft = "";
    this.error.set("");
    this.notice.set("");
    this.incoming.set(false);
    try {
      const d = await this.api("/api/cases/" + id);
      if (n === this.detailRequest) {
        this.setDetail(d);
        this.internalNote = false;
      }
    } catch (e) {
      this.fail(e);
    }
  }
  setDetail(d: Detail) {
    this.detail.set(d);
    this.triageStatus = d.ticket.status;
    this.triageAgent = d.ticket.agentId ?? "";
  }
  async reloadCase() {
    if (!this.selected) return;
    const id = this.selected,
      n = ++this.detailRequest;
    try {
      const d = await this.api("/api/cases/" + id);
      if (n === this.detailRequest && id === this.selected) {
        this.setDetail(d);
        this.incoming.set(false);
      }
      await this.refreshQueue();
    } catch (e) {
      this.fail(e);
    }
  }
  async send() {
    if (!this.detail()) return;
    this.busy.set(true);
    this.error.set("");
    try {
      const d = await this.api(
        "/api/cases/" + this.detail()!.ticket.id + "/reply",
        {
          version: this.detail()!.ticket.version,
          body: this.draft,
          internal: this.internalNote,
        },
      );
      this.setDetail(d);
      this.draft = "";
      this.incoming.set(false);
      this.notice.set(
        this.internalNote
          ? "Internal note saved for this workspace’s agents."
          : "Public reply saved.",
      );
      await this.refreshQueue();
    } catch (e) {
      this.fail(e);
    } finally {
      this.busy.set(false);
    }
  }
  async triage() {
    if (!this.detail()) return;
    this.busy.set(true);
    this.error.set("");
    try {
      const d = await this.api(
        "/api/cases/" + this.detail()!.ticket.id + "/triage",
        {
          version: this.detail()!.ticket.version,
          status: this.triageStatus,
          agentId: this.triageAgent || null,
        },
      );
      this.setDetail(d);
      this.incoming.set(false);
      this.notice.set("Case details saved with a new version.");
      await this.refreshQueue();
    } catch (e) {
      this.fail(e);
    } finally {
      this.busy.set(false);
    }
  }
  async create() {
    this.busy.set(true);
    this.error.set("");
    try {
      const d = await this.api("/api/cases", {
        subject: this.newSubject,
        body: this.newBody,
        priority: this.newPriority,
      });
      this.showCreate.set(false);
      this.selected = d.ticket.id;
      this.setDetail(d);
      this.newSubject = "";
      this.newBody = "";
      this.search = "";
      this.statusFilter = "";
      this.filter = "all";
      this.incoming.set(false);
      this.notice.set("Request opened. The support team can now see it.");
      await this.refreshQueue();
    } catch (e) {
      this.fail(e);
    } finally {
      this.busy.set(false);
    }
  }
}
