using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
namespace CaseLane;

[Authorize]
public sealed class DeskHub : Hub
{
    public override async Task OnConnectedAsync() { var a = SessionAuth.Actor(Context.User!); await Groups.AddToGroupAsync(Context.ConnectionId, "session:" + a.SessionId); await base.OnConnectedAsync(); }
    // No browser-selectable groups or broadcast methods are exposed.
}
public sealed class Notifier(DeskDb db, IHubContext<DeskHub> hub, TimeProvider time, ILogger<Notifier> logger)
{
    public async Task Changed(SupportCase ticket, bool agentsOnly = false) { try { var now = time.GetUtcNow(); var audience = await (from s in db.Sessions join p in db.People on s.PersonId equals p.Id where s.Tenant == ticket.Tenant && !s.Revoked && s.ExpiresAt > now && (p.Role == "Agent" || (!agentsOnly && p.Id == ticket.CustomerId)) select s.Id).ToListAsync(); if (audience.Count > 0) await hub.Clients.Groups(audience.Select(id => "session:" + id)).SendAsync("DeskChanged", new { refresh = true }); } catch (Exception) { logger.LogWarning("A live refresh hint was not delivered. Database state remains available by reload."); } }
}
public static class SessionAuth
{
    public static Actor Actor(ClaimsPrincipal p) => new(Guid.Parse(p.FindFirstValue(ClaimTypes.NameIdentifier)!), p.FindFirstValue("tenant")!, p.FindFirstValue(ClaimTypes.Name)!, p.FindFirstValue(ClaimTypes.Role)!, Guid.Parse(p.FindFirstValue("session")!));
}
