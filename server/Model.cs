using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Npgsql;
namespace CaseLane;

public sealed class Person
{
    public Guid Id { get; set; } = Guid.NewGuid(); public string Tenant { get; set; } = ""; public string Email { get; set; } = ""; public string Name { get; set; } = ""; public string Role { get; set; } = "Customer"; public string PasswordHash { get; set; } = "";
}
public sealed class LoginSession { public Guid Id { get; set; } = Guid.NewGuid(); public Guid PersonId { get; set; } public string Tenant { get; set; } = ""; public DateTimeOffset ExpiresAt { get; set; } public bool Revoked { get; set; } }
public sealed class SupportCase
{
    public Guid Id { get; set; } = Guid.NewGuid(); public string Reference { get; set; } = ""; public string Tenant { get; set; } = ""; public Guid CustomerId { get; set; }
    public Guid? AgentId { get; set; }
    public string Subject { get; set; } = ""; public string Priority { get; set; } = "normal"; public string Status { get; set; } = "open";
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }
    public DateTimeOffset StaffUpdatedAt { get; set; }
    public DateTimeOffset FirstResponseDue { get; set; }
    public DateTimeOffset? FirstResponseAt { get; set; }
    public int Version { get; set; } = 1; public int PublicVersion { get; set; } = 1;
}
public sealed class CaseMessage { public Guid Id { get; set; } = Guid.NewGuid(); public Guid CaseId { get; set; } public Guid AuthorId { get; set; } public string AuthorName { get; set; } = ""; public string Role { get; set; } = ""; public string Body { get; set; } = ""; public bool Internal { get; set; } public DateTimeOffset CreatedAt { get; set; } }
public sealed class CaseEvent { public Guid Id { get; set; } = Guid.NewGuid(); public Guid CaseId { get; set; } public Guid ActorId { get; set; } public string ActorName { get; set; } = ""; public string Kind { get; set; } = ""; public string Detail { get; set; } = ""; public bool Internal { get; set; } public DateTimeOffset CreatedAt { get; set; } }
public sealed class DeskDb(DbContextOptions<DeskDb> options, string schema) : DbContext(options)
{
    public string Schema { get; } = System.Text.RegularExpressions.Regex.IsMatch(schema, "^cl_[a-z0-9_]{3,60}$") ? schema : throw new ArgumentException("Invalid private reference schema.");
    public DbSet<Person> People => Set<Person>(); public DbSet<LoginSession> Sessions => Set<LoginSession>(); public DbSet<SupportCase> Cases => Set<SupportCase>(); public DbSet<CaseMessage> Messages => Set<CaseMessage>(); public DbSet<CaseEvent> Events => Set<CaseEvent>();
    protected override void OnModelCreating(ModelBuilder b) { b.HasDefaultSchema(Schema); b.Entity<Person>().HasIndex(x => x.Email).IsUnique(); b.Entity<SupportCase>().HasIndex(x => new { x.Tenant, x.Reference }).IsUnique(); b.Entity<SupportCase>().Property(x => x.Version).IsConcurrencyToken(); b.Entity<SupportCase>().HasIndex(x => new { x.Tenant, x.CustomerId, x.CreatedAt }); b.Entity<CaseMessage>().HasOne<SupportCase>().WithMany().HasForeignKey(x => x.CaseId).OnDelete(DeleteBehavior.Cascade); b.Entity<CaseEvent>().HasOne<SupportCase>().WithMany().HasForeignKey(x => x.CaseId).OnDelete(DeleteBehavior.Cascade); b.Entity<LoginSession>().HasOne<Person>().WithMany().HasForeignKey(x => x.PersonId); }
    public static DbContextOptions<DeskDb> Options() => new DbContextOptionsBuilder<DeskDb>().UseNpgsql(ConnectionString()).ReplaceService<IModelCacheKeyFactory, SchemaModelKey>().Options;
    public static string ConnectionString() => new NpgsqlConnectionStringBuilder { Host = "127.0.0.1", Port = int.Parse(Environment.GetEnvironmentVariable("CASELANE_DB_PORT") ?? "8823"), Username = Environment.GetEnvironmentVariable("CASELANE_DB_USER") ?? "caselane", Password = Environment.GetEnvironmentVariable("CASELANE_DB_PASSWORD") ?? "", Database = Environment.GetEnvironmentVariable("CASELANE_DB_NAME") ?? "caselane", MaxPoolSize = 12, ApplicationName = "caselane_reference" }.ConnectionString;
}
public sealed class SchemaModelKey : IModelCacheKeyFactory { public object Create(DbContext c, bool designTime) => c is DeskDb d ? (c.GetType(), d.Schema, designTime) : (object)(c.GetType(), designTime); }
public sealed record Actor(Guid Id, string Tenant, string Name, string Role, Guid SessionId) { public bool IsAgent => Role == "Agent"; }
public sealed class Refusal(string message, int status = 422) : Exception(message) { public int Status { get; } = status; }
public static class CasePolicy
{
    public static readonly string[] Statuses = ["open", "in_progress", "waiting_customer", "resolved"];
    public static string Text(string? input, int min, int max, string field) { var v = input?.Trim().Normalize() ?? ""; if (v.Length < min || v.Length > max || v.Any(c => char.IsControl(c) && c != '\n' && c != '\t' && c != '\r')) throw new Refusal($"{field} must contain {min}–{max} readable characters."); return v; }
    public static TimeSpan Target(string priority) => priority switch { "urgent" => TimeSpan.FromHours(1), "high" => TimeSpan.FromHours(4), "normal" => TimeSpan.FromHours(24), _ => throw new Refusal("Choose normal, high or urgent priority.") };
    public static string Sla(SupportCase c, DateTimeOffset now) => c.FirstResponseAt is not null ? (c.FirstResponseAt <= c.FirstResponseDue ? "met" : "responded_late") : now > c.FirstResponseDue ? "overdue" : "pending";
    public static void Transition(SupportCase c, string target) { if (!Statuses.Contains(target)) throw new Refusal("Choose a supported status."); if (target is "resolved" or "waiting_customer" && c.FirstResponseAt is null) throw new Refusal("Send a public response before waiting for the customer or resolving this case."); c.Status = target; }
}
